import { Router } from 'express';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { verifyCsrf } from '../middleware/csrfMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('student'));

/**
 * GET /api/student/dashboard
 */
router.get('/dashboard', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Student dashboard data retrieved.',
    student: req.user,
    summary: {
      eligibleDrives: 0,
      applicationsSubmitted: 0,
      upcomingInterviews: 0,
    },
  });
});

/**
 * PATCH /api/student/profile
 * Allows a student to update only safe profile fields (prevents mass assignment).
 */
router.patch('/profile', verifyCsrf, async (req, res, next) => {
  try {
    const { name, department } = req.body;
    const updates = {};

    if (typeof name === 'string' && name.trim().length >= 2) {
      updates.name = name.trim();
    }
    if (typeof department === 'string') {
      updates.department = department.trim();
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      status: 'ok',
      message: 'Student profile updated.',
      user: updated,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
