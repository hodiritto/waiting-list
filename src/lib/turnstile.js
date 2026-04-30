const axios = require('axios');
const logger = require('./logger');

/**
 * Verifies the Cloudflare Turnstile token
 * @param {string} token - The turnstile token from the client
 * @returns {Promise<boolean>} - True if verification is successful
 */
async function verifyTurnstileToken(token) {
  if (!token) {
    logger.warn('Turnstile verification failed: No token provided');
    return false;
  }

  const secretKey = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY;
  if (!secretKey) {
    logger.error('CLOUDFLARE_TURNSTILE_SECRET_KEY is not set');
    // In development or if not set, we might want to allow it, but for security we should fail
    // However, if it's the testing key, it's fine.
    return false;
  }

  try {
    const response = await axios.post(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        secret: secretKey,
        response: token
      }
    );

    const { success, 'error-codes': errorCodes } = response.data;

    if (!success) {
      logger.warn({ errorCodes }, 'Turnstile verification failed');
      return false;
    }

    return true;
  } catch (error) {
    logger.error({ error }, 'Error during Turnstile verification');
    return false;
  }
}

module.exports = { verifyTurnstileToken };
