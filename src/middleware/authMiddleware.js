const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');
const logger = require('../lib/logger');

// Configure the JWKS client to fetch public keys from Supabase
// This is robust because it handles key rotation automatically.
const client = jwksClient({
  jwksUri: `${process.env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`,
  cache: true,
  rateLimit: true,
  jwksRequestsPerMinute: 10
});

/**
 * Helper to get the signing key based on the 'kid' (Key ID) in the JWT header.
 */
function getKey(header, callback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) {
      logger.error({ err, kid: header.kid }, 'Error fetching signing key from JWKS');
      return callback(err);
    }
    const signingKey = key.getPublicKey();
    callback(null, signingKey);
  });
}

/**
 * Middleware for Supabase JWT verification using dynamic JWKS (Asymmetric).
 * Professional approach: fetches the correct public key based on the token's 'kid'.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Missing or malformed token.'
    });
  }

  const token = authHeader.split(' ')[1];

  if (!process.env.SUPABASE_URL) {
    logger.error('CRITICAL: SUPABASE_URL not configured');
    return res.status(500).json({ success: false, error: 'Internal configuration error' });
  }

  // Verify the token using the dynamic key fetcher
  jwt.verify(token, getKey, { algorithms: ['ES256'] }, (err, decoded) => {
    if (err) {
      logger.warn({ error: err.message, ip: req.ip }, 'JWT verification failed');
      
      const errorMessage = err.name === 'TokenExpiredError' 
        ? 'Token expired. Please login again.' 
        : 'Invalid token. Unauthorized access.';
        
      return res.status(401).json({ success: false, error: errorMessage });
    }

    req.user = decoded;
    next();
  });
};

/**
 * Middleware for role-based authorization.
 */
const authorizeRole = (requiredRole) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(500).json({ success: false, error: 'Authorization error' });
    }

    const userRole = req.user?.app_metadata?.role || req.user?.role;

    if (userRole !== requiredRole) {
      logger.warn({ 
        userId: req.user?.sub, 
        requiredRole, 
        actualRole: userRole 
      }, 'Access denied: Insufficient role');

      return res.status(403).json({
        success: false,
        error: `Access denied. Role '${requiredRole}' is required.`
      });
    }

    next();
  };
};

module.exports = {
  authenticate,
  authorizeRole
};
