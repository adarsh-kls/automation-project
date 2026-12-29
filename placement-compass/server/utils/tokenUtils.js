import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

export const ACCESS_TOKEN_COOKIE = 'pc_access_token';
export const REFRESH_TOKEN_COOKIE = 'pc_refresh_token';
export const CSRF_COOKIE = 'pc_csrf_token';

export const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const generateAccessToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );

export const generateRefreshToken = (user, familyId = crypto.randomUUID()) => {
  const token = jwt.sign(
    {
      sub: user._id.toString(),
      familyId,
      jti: crypto.randomUUID(),
    },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );

  return { token, familyId };
};

export const verifyAccessToken = (token) =>
  jwt.verify(token, process.env.JWT_ACCESS_SECRET);

export const verifyRefreshToken = (token) =>
  jwt.verify(token, process.env.JWT_REFRESH_SECRET);

export const generatePasswordResetToken = () => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  return { rawToken, tokenHash, expiresAt };
};

export const generateCsrfToken = () => crypto.randomBytes(32).toString('hex');

export const getAuthCookieOptions = (maxAge) => ({
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === 'true',
  sameSite: 'lax',
  path: '/',
  maxAge,
});

export const getCsrfCookieOptions = () => ({
  httpOnly: false,
  secure: process.env.COOKIE_SECURE === 'true',
  sameSite: 'lax',
  path: '/',
  maxAge: REFRESH_TOKEN_TTL_MS,
});
