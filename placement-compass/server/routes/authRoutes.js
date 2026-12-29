import { Router } from 'express';
import {
  forgotPassword,
  getCsrfToken,
  getMe,
  login,
  logout,
  refreshAccessToken,
  registerRecruiter,
  registerStudent,
  resetPassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { verifyCsrf } from '../middleware/csrfMiddleware.js';
import { loginRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

router.get('/csrf-token', getCsrfToken);

router.post('/register', loginRateLimiter, registerStudent);
router.post('/register/recruiter', loginRateLimiter, registerRecruiter);
router.post('/login', loginRateLimiter, login);
router.post('/forgot-password', loginRateLimiter, forgotPassword);
router.post('/reset-password', loginRateLimiter, resetPassword);

router.post('/refresh', verifyCsrf, refreshAccessToken);
router.post('/logout', verifyCsrf, logout);
router.get('/me', protect, getMe);

export default router;
