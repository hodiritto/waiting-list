const logger = require('../lib/logger');

/**
 * Authentication middleware - uses headers injected by the hodiritto-auth gateway.
 */
const authenticate = (req, res, next) => {
  // 1. Internal Secret Validation (Trust layer)
  const internalToken = req.headers['x-internal-token'];
  const isLocalDev = process.env.NODE_ENV !== 'production' && process.env.AUTHENTICATION === 'false';

  if (!isLocalDev && internalToken !== process.env.INTERNAL_SECRET) {
    logger.error({ 
      path: req.originalUrl, 
      method: req.method,
      hasToken: !!internalToken
    }, 'Unauthorized access attempt: Invalid or missing internal secret');
    return res.status(401).json({ success: false, error: 'Unauthorized: Gateway trust failed' });
  }

  // 2. Local development mock
  if (isLocalDev) {
    req.user = {
      id: 'mock-user-id',
      sub: 'mock-user-id',
      email: 'admin@hodiritto.local',
      role: 'admin'
    };
    return next();
  }

  // 3. Extract user info from headers set by the gateway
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
    if (!req.user || !req.user.id) {
      logger.error({ path: req.originalUrl, method: req.method }, 'Unauthorized access attempt: Authentication required');
      return res.status(401).json({ success: false, error: 'Unauthorized: Authentication required' });
    }

    // Admin can access everything, otherwise check specific role
    if (req.user.role !== 'admin' && req.user.role !== requiredRole) {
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
