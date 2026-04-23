/**
 * Authentication middleware - uses headers injected by the hodiritto-auth gateway.
 */
const authenticate = (req, res, next) => {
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
      return res.status(401).json({ success: false, error: 'Unauthorized: Authentication required' });
    }

    if (req.user.role !== requiredRole) {
      return res.status(403).json({ success: false, error: 'Forbidden: Insufficient permissions' });
    }

    next();
  };
};

module.exports = {
  authenticate,
  authorizeRole
};
