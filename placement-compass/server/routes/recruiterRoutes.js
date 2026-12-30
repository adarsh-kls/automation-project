import { Router } from 'express';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles, requireOwnership } from '../middleware/roleMiddleware.js';
import { verifyCsrf } from '../middleware/csrfMiddleware.js';

const router = Router();

router.use(protect);

/**
 * GET /api/recruiter/dashboard
 */
router.get('/dashboard', authorizeRoles('recruiter'), (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Recruiter dashboard data retrieved.',
    recruiter: req.user,
    companyProfile: {
      ownerId: req.user.id,
      companyName: req.user.companyName,
      contactEmail: req.user.email,
    },
  });
});

/**
 * GET /api/recruiter/company/:ownerId
 * Enforces ownership so a recruiter cannot read another company's private data.
 */
router.get(
  '/company/:ownerId',
  authorizeRoles('recruiter', 'admin'),
  requireOwnership('ownerId'),
  async (req, res, next) => {
    try {
      const owner = await User.findOne({
        _id: req.params.ownerId,
        role: 'recruiter',
      }).select('name email companyName isVerified createdAt');

      if (!owner) {
        return res.status(404).json({
          status: 'error',
          message: 'Company recruiter record not found.',
        });
      }

      return res.status(200).json({
        status: 'ok',
        company: owner,
      });
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * PATCH /api/recruiter/company/:ownerId
 * Enforces ownership and CSRF protection for updating company profile.
 */
router.patch(
  '/company/:ownerId',
  authorizeRoles('recruiter', 'admin'),
  requireOwnership('ownerId'),
  verifyCsrf,
  async (req, res, next) => {
    try {
      const { companyName, name } = req.body;
      const updates = {};
      if (typeof companyName === 'string' && companyName.trim().length > 0) {
        updates.companyName = companyName.trim();
      }
      if (typeof name === 'string' && name.trim().length >= 2) {
        updates.name = name.trim();
      }

      const updated = await User.findOneAndUpdate(
        { _id: req.params.ownerId, role: 'recruiter' },
        { $set: updates },
        { returnDocument: 'after', runValidators: true }
      );

      if (!updated) {
        return res.status(404).json({
          status: 'error',
          message: 'Company recruiter record not found.',
        });
      }

      return res.status(200).json({
        status: 'ok',
        message: 'Company profile updated.',
        company: updated,
      });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;
