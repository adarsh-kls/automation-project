import crypto from 'node:crypto';
import { CSRF_COOKIE } from '../utils/tokenUtils.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Double-submit cookie CSRF protection for state-changing authenticated requests.
 * Compares the pc_csrf_token cookie with the X-CSRF-Token request header.
 */
export const verifyCsrf = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const csrfCookie = req.cookies?.[CSRF_COOKIE];
  const csrfHeader = req.get('x-csrf-token');

  if (!csrfCookie || !csrfHeader) {
    return res.status(403).json({
      status: 'error',
      message: 'CSRF token missing.',
    });
  }

  const cookieBuf = Buffer.from(csrfCookie);
  const headerBuf = Buffer.from(csrfHeader);

  if (
    cookieBuf.length !== headerBuf.length ||
    !crypto.timingSafeEqual(cookieBuf, headerBuf)
  ) {
    return res.status(403).json({
      status: 'error',
      message: 'Invalid CSRF token.',
    });
  }

  return next();
};
