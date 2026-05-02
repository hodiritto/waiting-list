const logger = require('../lib/logger');
const { sendError, ErrorCodes } = require('../lib/errorUtils');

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
    return sendError(res, 401, ErrorCodes.GATEWAY_TRUST_FAILED, 'Accesso negato: fiducia gateway fallita');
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
      return sendError(res, 401, ErrorCodes.UNAUTHORIZED, 'Autenticazione richiesta');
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
      return sendError(res, 403, ErrorCodes.FORBIDDEN, 'Permessi insufficienti');
    }

    next();
  };
};

module.exports = {
  authenticate,
  authorizeRole
};
