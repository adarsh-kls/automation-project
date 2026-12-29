import { Router } from 'express';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('admin'));

/**
 * GET /api/admin/dashboard
 */
router.get('/dashboard', async (req, res, next) => {
  try {
    const [studentCount, recruiterCount, recentStudents] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'recruiter' }),
      User.find({ role: 'student' })
        .select('name email department isActive createdAt')
        .sort({ createdAt: -1 })
        .limit(10),
    ]);

    return res.status(200).json({
      status: 'ok',
      message: 'Admin dashboard data retrieved.',
      admin: req.user,
      stats: {
        totalStudents: studentCount,
        totalRecruiters: recruiterCount,
      },
      recentStudents,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
