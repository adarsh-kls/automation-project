import { Router } from 'express';
import User from '../models/User.js';
import Student from '../models/Student.js';
import AcademicRecord from '../models/AcademicRecord.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { verifyCsrf } from '../middleware/csrfMiddleware.js';
import {
  createAcademicRecord,
  createStudentProfile,
  deleteAcademicRecord,
  getAcademicRecords,
  getStudentProfile,
  updateAcademicRecord,
  updateStudentProfile,
} from '../controllers/studentController.js';

const router = Router();

router.use(protect, authorizeRoles('student'));

/**
 * GET /api/student/dashboard
 */
router.get('/dashboard', async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    const recordCount = student
      ? await AcademicRecord.countDocuments({ studentId: student._id })
      : 0;

    return res.status(200).json({
      status: 'ok',
      message: 'Student dashboard data retrieved.',
      student: req.user,
      profileCompleted: student?.profileCompleted || false,
      hasProfile: Boolean(student),
      academicRecordCount: recordCount,
      summary: {
        eligibleDrives: 0,
        applicationsSubmitted: 0,
        upcomingInterviews: 0,
      },
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * PATCH /api/student/profile
 * Preserved from Phase 2 for updating basic User fields (name, department).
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
      { returnDocument: 'after', runValidators: true }
    );

    return res.status(200).json({
      status: 'ok',
      message: 'Student account updated.',
      user: updated,
    });
  } catch (error) {
    return next(error);
  }
});

// Phase 3 Student Placement Profile APIs
router
  .route('/profile')
  .post(verifyCsrf, createStudentProfile)
  .get(getStudentProfile)
  .put(verifyCsrf, updateStudentProfile);

// Phase 3 Academic Records APIs
router
  .route('/academic-records')
  .get(getAcademicRecords)
  .post(verifyCsrf, createAcademicRecord);

router
  .route('/academic-records/:id')
  .put(verifyCsrf, updateAcademicRecord)
  .delete(verifyCsrf, deleteAcademicRecord);

export default router;
