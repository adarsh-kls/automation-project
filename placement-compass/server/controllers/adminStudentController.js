import mongoose from 'mongoose';
import User from '../models/User.js';
import Student from '../models/Student.js';
import AcademicRecord from '../models/AcademicRecord.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/admin/students/stats
 * Returns aggregated statistics across student accounts and placement profiles.
 */
export const getStudentStats = async (req, res, next) => {
  try {
    const [
      totalStudentUsers,
      activeStudentUsers,
      totalProfiles,
      completedProfiles,
      avgCgpaResult,
      backlogCount,
      branchBreakdown,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'student', isActive: true }),
      Student.countDocuments(),
      Student.countDocuments({ profileCompleted: true }),
      Student.aggregate([
        { $group: { _id: null, averageCGPA: { $avg: '$currentCGPA' } } },
      ]),
      Student.countDocuments({ activeBacklogs: { $gt: 0 } }),
      Student.aggregate([
        { $group: { _id: '$branch', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    const averageCGPA =
      avgCgpaResult.length > 0 && avgCgpaResult[0].averageCGPA !== null
        ? Number(avgCgpaResult[0].averageCGPA.toFixed(2))
        : 0;

    return res.status(200).json({
      status: 'ok',
      stats: {
        totalStudentUsers,
        activeStudentUsers,
        inactiveStudentUsers: totalStudentUsers - activeStudentUsers,
        totalProfiles,
        completedProfiles,
        averageCGPA,
        studentsWithActiveBacklogs: backlogCount,
        branchBreakdown: branchBreakdown.map((item) => ({
          branch: item._id,
          count: item.count,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/admin/students
 * Supports search (name, usn), filters (department, branch, graduationYear, minCgpa, maxCgpa),
 * sorting, and pagination.
 */
export const getAllStudents = async (req, res, next) => {
  try {
    const {
      search = '',
      department = '',
      branch = '',
      graduationYear = '',
      minCgpa = '',
      maxCgpa = '',
      page = '1',
      limit = '10',
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const studentFilter = {};

    if (branch.trim()) {
      studentFilter.branch = { $regex: new RegExp(`^${escapeRegex(branch.trim())}$`, 'i') };
    }

    if (graduationYear !== '') {
      const parsedYear = Number(graduationYear);
      if (Number.isNaN(parsedYear)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid graduation year filter.',
        });
      }
      studentFilter.graduationYear = parsedYear;
    }

    if (minCgpa !== '' || maxCgpa !== '') {
      studentFilter.currentCGPA = {};
      if (minCgpa !== '') {
        const minVal = Number(minCgpa);
        if (Number.isNaN(minVal) || minVal < 0 || minVal > 10) {
          return res.status(400).json({
            status: 'error',
            message: 'minCgpa must be between 0 and 10.',
          });
        }
        studentFilter.currentCGPA.$gte = minVal;
      }
      if (maxCgpa !== '') {
        const maxVal = Number(maxCgpa);
        if (Number.isNaN(maxVal) || maxVal < 0 || maxVal > 10) {
          return res.status(400).json({
            status: 'error',
            message: 'maxCgpa must be between 0 and 10.',
          });
        }
        studentFilter.currentCGPA.$lte = maxVal;
      }
    }

    // Filter by User fields (department and/or name search)
    const userFilter = { role: 'student' };
    if (department.trim()) {
      userFilter.department = {
        $regex: new RegExp(escapeRegex(department.trim()), 'i'),
      };
    }

    if (search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      const matchingUsers = await User.find({
        ...userFilter,
        name: searchRegex,
      }).select('_id');

      const matchingUserIds = matchingUsers.map((u) => u._id);

      studentFilter.$or = [
        { usn: searchRegex },
        { userId: { $in: matchingUserIds } },
      ];
    } else if (department.trim()) {
      const deptUsers = await User.find(userFilter).select('_id');
      studentFilter.userId = { $in: deptUsers.map((u) => u._id) };
    }

    const allowedSortFields = ['createdAt', 'currentCGPA', 'graduationYear', 'usn'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const safeSortOrder = sortOrder === 'asc' ? 1 : -1;

    const [students, total] = await Promise.all([
      Student.find(studentFilter)
        .populate('userId', 'name email department isActive isVerified')
        .sort({ [safeSortBy]: safeSortOrder })
        .skip(skip)
        .limit(limitNum),
      Student.countDocuments(studentFilter),
    ]);

    return res.status(200).json({
      status: 'ok',
      students,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/admin/students/:id
 * Retrieves an individual student profile and their semester academic records.
 */
export const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid student ID.',
      });
    }

    const student = await Student.findById(id).populate(
      'userId',
      'name email department isActive isVerified createdAt'
    );

    if (!student) {
      return res.status(404).json({
        status: 'error',
        message: 'Student profile not found.',
      });
    }

    const academicRecords = await AcademicRecord.find({
      studentId: student._id,
    }).sort({ semester: 1 });

    return res.status(200).json({
      status: 'ok',
      student,
      academicRecords,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/admin/students/:id/status
 * Activates or deactivates a student's User account.
 */
export const updateStudentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid student ID.',
      });
    }

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        status: 'error',
        message: 'isActive must be a boolean value.',
      });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({
        status: 'error',
        message: 'Student profile not found.',
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      student.userId,
      { $set: { isActive } },
      { returnDocument: 'after' }
    ).select('name email department isActive isVerified');

    if (!updatedUser) {
      return res.status(404).json({
        status: 'error',
        message: 'Associated user account not found.',
      });
    }

    return res.status(200).json({
      status: 'ok',
      message: `Student account ${isActive ? 'activated' : 'deactivated'} successfully.`,
      user: updatedUser,
    });
  } catch (error) {
    return next(error);
  }
};
