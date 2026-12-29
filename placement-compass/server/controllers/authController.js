import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_TTL_MS,
  CSRF_COOKIE,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_TTL_MS,
  generateAccessToken,
  generateCsrfToken,
  generatePasswordResetToken,
  generateRefreshToken,
  getAuthCookieOptions,
  getCsrfCookieOptions,
  hashToken,
  verifyRefreshToken,
} from '../utils/tokenUtils.js';

const sanitizeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  companyName: user.companyName || null,
  department: user.department || null,
  isVerified: user.isVerified,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

const issueSessionCookies = async (res, user, existingFamilyId) => {
  const accessToken = generateAccessToken(user);
  const { token: refreshToken, familyId } = generateRefreshToken(user, existingFamilyId);
  const refreshHash = hashToken(refreshToken);
  const csrfToken = generateCsrfToken();

  await RefreshToken.create({
    user: user._id,
    tokenHash: refreshHash,
    familyId,
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  });

  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, getAuthCookieOptions(ACCESS_TOKEN_TTL_MS));
  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, getAuthCookieOptions(REFRESH_TOKEN_TTL_MS));
  res.cookie(CSRF_COOKIE, csrfToken, getCsrfCookieOptions());

  return { refreshHash, familyId };
};

const clearSessionCookies = (res) => {
  const baseClearOptions = {
    path: '/',
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
  };
  res.clearCookie(ACCESS_TOKEN_COOKIE, { ...baseClearOptions, httpOnly: true });
  res.clearCookie(REFRESH_TOKEN_COOKIE, { ...baseClearOptions, httpOnly: true });
  res.clearCookie(CSRF_COOKIE, { ...baseClearOptions, httpOnly: false });
};

/**
 * GET /api/auth/csrf-token
 */
export const getCsrfToken = (req, res) => {
  const csrfToken = req.cookies?.[CSRF_COOKIE] || generateCsrfToken();
  res.cookie(CSRF_COOKIE, csrfToken, getCsrfCookieOptions());
  res.status(200).json({ status: 'ok' });
};

/**
 * POST /api/auth/register
 * Registers a student account only (prevents role mass assignment).
 */
export const registerStudent = async (req, res, next) => {
  try {
    const { name, email, password, department } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Name, email, and password are required.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 8 characters long.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        status: 'error',
        message: 'An account with this email already exists.',
      });
    }

    const student = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      department: department ? department.trim() : undefined,
      role: 'student',
      isVerified: true,
    });

    await issueSessionCookies(res, student);

    return res.status(201).json({
      status: 'ok',
      message: 'Student account registered successfully.',
      user: sanitizeUser(student),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/register/recruiter
 * Registers a company recruiter account only.
 */
export const registerRecruiter = async (req, res, next) => {
  try {
    const { name, email, password, companyName } = req.body;

    if (!name || !email || !password || !companyName) {
      return res.status(400).json({
        status: 'error',
        message: 'Name, email, password, and company name are required.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 8 characters long.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        status: 'error',
        message: 'An account with this email already exists.',
      });
    }

    const recruiter = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      companyName: companyName.trim(),
      role: 'recruiter',
      isVerified: true,
    });

    await issueSessionCookies(res, recruiter);

    return res.status(201).json({
      status: 'ok',
      message: 'Recruiter account registered successfully.',
      user: sanitizeUser(recruiter),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/login
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email and password are required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        status: 'error',
        message: 'This account has been deactivated. Contact placement administration.',
      });
    }

    await issueSessionCookies(res, user);

    return res.status(200).json({
      status: 'ok',
      message: 'Logged in successfully.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/logout
 */
export const logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);
      const storedToken = await RefreshToken.findOne({ tokenHash });
      if (storedToken) {
        await RefreshToken.updateMany(
          { familyId: storedToken.familyId },
          { isRevoked: true }
        );
      }
    }

    clearSessionCookies(res);
    return res.status(200).json({
      status: 'ok',
      message: 'Logged out successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
  res.status(200).json({
    status: 'ok',
    user: req.user,
  });
};

/**
 * POST /api/auth/refresh
 * Rotates refresh token and detects reuse of revoked tokens.
 */
export const refreshAccessToken = async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_TOKEN_COOKIE];

  if (!incomingToken) {
    clearSessionCookies(res);
    return res.status(401).json({
      status: 'error',
      message: 'Refresh token missing. Please log in.',
    });
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(incomingToken);
  } catch {
    clearSessionCookies(res);
    return res.status(401).json({
      status: 'error',
      message: 'Invalid or expired refresh token. Please log in again.',
    });
  }

  const incomingHash = hashToken(incomingToken);
  const storedToken = await RefreshToken.findOne({ tokenHash: incomingHash });

  // Reuse or unknown token detection: revoke the entire token family
  if (!storedToken || storedToken.isRevoked) {
    if (decoded?.familyId) {
      await RefreshToken.updateMany(
        { familyId: decoded.familyId },
        { isRevoked: true }
      );
    }
    clearSessionCookies(res);
    return res.status(401).json({
      status: 'error',
      message: 'Refresh token reuse detected or token revoked. Please log in again.',
    });
  }

  const user = await User.findById(storedToken.user);
  if (!user || !user.isActive) {
    await RefreshToken.updateMany(
      { familyId: storedToken.familyId },
      { isRevoked: true }
    );
    clearSessionCookies(res);
    return res.status(401).json({
      status: 'error',
      message: 'User account is unavailable.',
    });
  }

  // Rotate: issue new token pair in the same family and revoke the old token
  const { refreshHash } = await issueSessionCookies(res, user, storedToken.familyId);
  storedToken.isRevoked = true;
  storedToken.replacedByHash = refreshHash;
  await storedToken.save();

  return res.status(200).json({
    status: 'ok',
    message: 'Access token refreshed.',
    user: sanitizeUser(user),
  });
};

/**
 * POST /api/auth/forgot-password
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        status: 'error',
        message: 'Email is required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (user && user.isActive) {
      const { rawToken, tokenHash, expiresAt } = generatePasswordResetToken();
      user.passwordResetTokenHash = tokenHash;
      user.passwordResetExpires = expiresAt;
      await user.save({ validateBeforeSave: false });

      if (process.env.NODE_ENV !== 'production') {
        const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
        console.info(
          `[DEV Password Reset] ${user.email}: ${clientUrl}/reset-password?token=${rawToken}`
        );
      }
    }

    return res.status(200).json({
      status: 'ok',
      message:
        'If an account with that email exists, a password reset link has been generated.',
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/reset-password
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Reset token and new password are required.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 8 characters long.',
      });
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpires');

    if (!user) {
      return res.status(400).json({
        status: 'error',
        message: 'Password reset token is invalid or has expired.',
      });
    }

    user.password = password;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // Revoke all active refresh tokens for security after password change
    await RefreshToken.updateMany({ user: user._id }, { isRevoked: true });
    clearSessionCookies(res);

    return res.status(200).json({
      status: 'ok',
      message: 'Password has been reset successfully. Please log in.',
    });
  } catch (error) {
    return next(error);
  }
};
