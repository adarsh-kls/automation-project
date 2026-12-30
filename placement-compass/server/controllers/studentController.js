import mongoose from 'mongoose';
import Student from '../models/Student.js';
import AcademicRecord from '../models/AcademicRecord.js';

const STUDENT_ALLOWED_FIELDS = [
  'usn',
  'phone',
  'dateOfBirth',
  'address',
  'branch',
  'graduationYear',
  'tenthPercentage',
  'twelfthPercentage',
  'diplomaPercentage',
  'currentCGPA',
  'activeBacklogs',
  'historyBacklogs',
];

const ACADEMIC_ALLOWED_FIELDS = [
  'semester',
  'academicYear',
  'sgpa',
  'cgpa',
  'backlogs',
];

const pickAllowedFields = (source, allowedFields) => {
  const result = {};
  for (const field of allowedFields) {
    if (source[field] !== undefined) {
      result[field] = source[field];
    }
  }
  return result;
};

const handleControllerError = (error, res, next) => {
  if (error?.code === 11000) {
    const duplicateKey = Object.keys(error.keyPattern || {})[0];
    if (duplicateKey === 'usn') {
      return res.status(409).json({
        status: 'error',
        message: 'A student profile with this USN already exists.',
      });
    }
    if (duplicateKey === 'userId') {
      return res.status(409).json({
        status: 'error',
        message: 'Student profile already exists for this account.',
      });
    }
    if (error.keyPattern?.studentId && error.keyPattern?.semester) {
      return res.status(409).json({
        status: 'error',
        message: 'An academic record for this semester already exists.',
      });
    }
    return res.status(409).json({
      status: 'error',
      message: 'Duplicate record detected.',
    });
  }

  if (error?.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({
      status: 'error',
      message: messages[0] || 'Validation failed.',
      errors: messages,
    });
  }

  if (error?.name === 'CastError') {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid identifier or field format.',
    });
  }

  return next(error);
};

/**
 * POST /api/student/profile
 * Creates a placement profile for the logged-in student.
 */
export const createStudentProfile = async (req, res, next) => {
  try {
    const existing = await Student.findOne({ userId: req.user._id });
    if (existing) {
      return res.status(409).json({
        status: 'error',
        message: 'Student profile already exists. Use PUT to update it.',
      });
    }

    const profileData = pickAllowedFields(req.body, STUDENT_ALLOWED_FIELDS);
    profileData.userId = req.user._id;

    const student = await Student.create(profileData);
    await student.populate('userId', 'name email department isActive isVerified');

    return res.status(201).json({
      status: 'ok',
      message: 'Student placement profile created successfully.',
      profile: student,
    });
  } catch (error) {
    return handleControllerError(error, res, next);
  }
};

/**
 * GET /api/student/profile
 * Retrieves the logged-in student's placement profile.
 */
export const getStudentProfile = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id }).populate(
      'userId',
      'name email department isActive isVerified'
    );

    if (!student) {
      return res.status(404).json({
        status: 'error',
        message: 'Student placement profile not found. Please create your profile.',
      });
    }

    return res.status(200).json({
      status: 'ok',
      profile: student,
    });
  } catch (error) {
    return handleControllerError(error, res, next);
  }
};

/**
 * PUT /api/student/profile
 * Updates the logged-in student's placement profile.
 */
export const updateStudentProfile = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({
        status: 'error',
        message: 'Student placement profile not found. Please create it first.',
      });
    }

    const updates = pickAllowedFields(req.body, STUDENT_ALLOWED_FIELDS);
    Object.assign(student, updates);
    await student.save();
    await student.populate('userId', 'name email department isActive isVerified');

    return res.status(200).json({
      status: 'ok',
      message: 'Student placement profile updated successfully.',
      profile: student,
    });
  } catch (error) {
    return handleControllerError(error, res, next);
  }
};

/**
 * GET /api/student/academic-records
 * Retrieves semester-wise academic records for the logged-in student.
 */
export const getAcademicRecords = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({
        status: 'error',
        message: 'Create your student placement profile before viewing academic records.',
      });
    }

    const records = await AcademicRecord.find({ studentId: student._id }).sort({
      semester: 1,
    });

    return res.status(200).json({
      status: 'ok',
      records,
    });
  } catch (error) {
    return handleControllerError(error, res, next);
  }
};

/**
 * POST /api/student/academic-records
 * Adds a semester academic record for the logged-in student.
 */
export const createAcademicRecord = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({
        status: 'error',
        message: 'Create your student placement profile before adding academic records.',
      });
    }

    const recordData = pickAllowedFields(req.body, ACADEMIC_ALLOWED_FIELDS);
    recordData.studentId = student._id;

    const record = await AcademicRecord.create(recordData);

    return res.status(201).json({
      status: 'ok',
      message: 'Academic record added successfully.',
      record,
    });
  } catch (error) {
    return handleControllerError(error, res, next);
  }
};

/**
 * PUT /api/student/academic-records/:id
 * Updates an academic record owned by the logged-in student.
 */
export const updateAcademicRecord = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid academic record ID.',
      });
    }

    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({
        status: 'error',
        message: 'Student placement profile not found.',
      });
    }

    const record = await AcademicRecord.findById(id);
    if (!record) {
      return res.status(404).json({
        status: 'error',
        message: 'Academic record not found.',
      });
    }

    if (record.studentId.toString() !== student._id.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied. You can only update your own academic records.',
      });
    }

    const updates = pickAllowedFields(req.body, ACADEMIC_ALLOWED_FIELDS);
    Object.assign(record, updates);
    await record.save();

    return res.status(200).json({
      status: 'ok',
      message: 'Academic record updated successfully.',
      record,
    });
  } catch (error) {
    return handleControllerError(error, res, next);
  }
};

/**
 * DELETE /api/student/academic-records/:id
 * Deletes an academic record owned by the logged-in student.
 */
export const deleteAcademicRecord = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid academic record ID.',
      });
    }

    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({
        status: 'error',
        message: 'Student placement profile not found.',
      });
    }

    const record = await AcademicRecord.findById(id);
    if (!record) {
      return res.status(404).json({
        status: 'error',
        message: 'Academic record not found.',
      });
    }

    if (record.studentId.toString() !== student._id.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied. You can only delete your own academic records.',
      });
    }

    await record.deleteOne();

    return res.status(200).json({
      status: 'ok',
      message: 'Academic record deleted successfully.',
    });
  } catch (error) {
    return handleControllerError(error, res, next);
  }
};
