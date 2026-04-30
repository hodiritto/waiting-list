const logger = require('../lib/logger');

/**
 * Authentication middleware - uses headers injected by the hodiritto-auth gateway.
 */
const authenticate = (req, res, next) => {
  // If authentication is disabled (for local development only)
  // Safety: NEVER skip authentication in production mode
  if (process.env.AUTHENTICATION === 'false' && process.env.NODE_ENV !== 'production') {
    req.user = {
      id: 'mock-user-id',
      sub: 'mock-user-id',
      email: 'admin@hodiritto.local',
      role: 'admin'
    };
    return next();
  }

  // Extract user info from headers set by the gateway
  const userId = req.headers['x-user-id'];
  const email = req.headers['x-user-email'];
  const role = req.headers['x-user-role'];

  // Populate req.user for downstream use
  req.user = {
    id: userId,
    sub: userId, // for compatibility
    email: email,
    role: role
  };

  next();
};

/**
 * Authorization middleware - checks if the user has the required role.
 */
const authorizeRole = (requiredRole) => {
  return (req, res, next) => {
    // If authenticate was called, req.user is populated.
    // If not, we might need to call it or handle it here.
    if (!req.user || !req.user.id) {
      logger.error({ path: req.originalUrl, method: req.method }, 'Unauthorized access attempt: Authentication required');
      return res.status(401).json({ success: false, error: 'Unauthorized: Authentication required' });
    }

    if (req.user.role !== requiredRole) {
      logger.error({ 
        path: req.originalUrl, 
        method: req.method, 
        userId: req.user.id, 
        userRole: req.user.role, 
        requiredRole 
      }, 'Forbidden access attempt: Insufficient permissions');
      return res.status(403).json({ success: false, error: 'Forbidden: Insufficient permissions' });
    }

    next();
  };
};

module.exports = {
  authenticate,
  authorizeRole
};
