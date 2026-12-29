import User from '../models/User.js';
import { ACCESS_TOKEN_COOKIE, verifyAccessToken } from '../utils/tokenUtils.js';

/**
 * Verifies the HttpOnly access token cookie and attaches a safe user object to req.user.
 */
export const protect = async (req, res, next) => {
  try {
    const token = req.cookies?.[ACCESS_TOKEN_COOKIE];

    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication required. Please log in.',
      });
    }

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub);

    if (!user || !user.isActive) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid or inactive user session.',
      });
    }

    req.user = {
      _id: user._id,
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      companyName: user.companyName,
      department: user.department,
      isVerified: user.isVerified,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };

    return next();
  } catch (error) {
    return res.status(401).json({
      status: 'error',
      message: 'Session expired or invalid token. Please log in again.',
    });
  }
};
