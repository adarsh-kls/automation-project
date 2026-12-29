/**
 * Restricts route access to users whose role is in allowedRoles.
 */
export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      status: 'error',
      message: 'Authentication required.',
    });
  }

  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      status: 'error',
      message: 'Access denied. You do not have permission to perform this action.',
    });
  }

  return next();
};

/**
 * Ensures the authenticated user owns the target resource (unless admin).
 */
export const requireOwnership = (paramName = 'id') => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      status: 'error',
      message: 'Authentication required.',
    });
  }

  if (req.user.role === 'admin') {
    return next();
  }

  const targetOwnerId = req.params[paramName];
  if (!targetOwnerId || targetOwnerId !== req.user.id) {
    return res.status(403).json({
      status: 'error',
      message: 'Access denied. You cannot access another user or company resource.',
    });
  }

  return next();
};
