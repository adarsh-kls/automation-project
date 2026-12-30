import { Router } from 'express';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { verifyCsrf } from '../middleware/csrfMiddleware.js';
import {
  getAllStudents,
  getStudentById,
  getStudentStats,
  updateStudentStatus,
} from '../controllers/adminStudentController.js';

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

// Phase 3 Admin Student Management APIs
// Note: /students/stats MUST come before /students/:id
router.get('/students/stats', getStudentStats);
router.get('/students', getAllStudents);
router.get('/students/:id', getStudentById);
router.put('/students/:id/status', verifyCsrf, updateStudentStatus);

export default router;
