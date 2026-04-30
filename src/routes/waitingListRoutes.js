const express = require('express');
const router = express.Router();
const WaitingList = require('../models/WaitingList');
const { sendEmailTask } = require('../services/emailProducer');
const logger = require('../lib/logger');
const { verifyTurnstileToken } = require('../lib/turnstile');

const { authenticate, authorizeRole } = require('../middleware/authMiddleware');

const allowedTypes = new Set(['worker', 'company']);

const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

// @desc    Ping email test
// @route   POST /ping-email
// @access  Public
router.post('/ping-email', async (req, res) => {
  try {
    const { to, from, message } = req.body;
    const normalizedTo = normalizeEmail(to);

    if (!normalizedTo) {
      return res.status(400).json({ success: false, error: 'L\'email del destinatario è obbligatoria' });
    }

    logger.info(
      {
        to: normalizedTo,
        from,
        hasMessage: Boolean(message)
      },
      'Ping email request received'
    );

    await sendEmailTask({
      to: normalizedTo,
      from: from || 'noreply@hodiritto.com',
      subject: 'Test Email from Waiting List',
      template: 'basic',
      context: {
        name: 'Davide',
        message: message || 'ping!',
        ctaText: 'Visita il sito',
        ctaLink: 'https://hodiritto.it'
      }
    });

    res.status(200).json({ success: true, message: 'Ping sent to queue' });
  } catch (err) {
    logger.error({ err }, 'Error in /ping-email');
    res.status(500).json({ success: false, error: 'Failed to queue email' });
  }
});

// @desc    Add entry to waiting list
// @route   POST /write
// @access  Public
router.post('/write', async (req, res) => {
  try {
    const { email, name, type, profile, message, cfTurnstileResponse } = req.body;

    // Verify Turnstile Token
    const isHuman = await verifyTurnstileToken(cfTurnstileResponse);
    if (!isHuman) {
      return res.status(400).json({ 
        success: false, 
        error: 'Verifica umana fallita. Per favore riprova.' 
      });
    }

    const normalizedEmail = normalizeEmail(email);
    
    // Map profile or type to a valid enum value
    let targetType = type || profile;
    if (targetType === 'lavoratore') targetType = 'worker';
    if (targetType === 'azienda' || targetType === 'company') targetType = 'company';
    
    const normalizedType = allowedTypes.has(targetType) ? targetType : 'worker';

    logger.info(
      { email: normalizedEmail, type: normalizedType, hasName: Boolean(name) },
      'Waiting-list write request received'
    );

    if (!normalizedEmail) {
      return res.status(400).json({ success: false, error: 'L\'email è obbligatoria' });
    }

    // Check if user is already in the list
    const existing = await WaitingList.findOne({ email: normalizedEmail });
    if (existing) {
      logger.info({ email: normalizedEmail }, 'Duplicate waiting-list entry attempt');

      // More user-friendly message for duplicate email
      return res.status(409).json({ 
        success: false, 
        error: 'Risulti già iscritto alla nostra lista d\'attesa. Ti avviseremo non appena saremo pronti! Se credi ci sia un problema, contattaci all\'indirizzo sandra@hodiritto.com' 
      });
    }

    const entry = await WaitingList.create({ 
      email: normalizedEmail,
      name, 
      type: normalizedType,
      message 
    });

    logger.info({ email: normalizedEmail, entryId: entry._id }, 'New waiting-list entry created');

    // send confirmation email to user
    await sendEmailTask({
      to: normalizedEmail,
      from: 'noreply@hodiritto.com',
      subject: 'Grazie per esserti iscritto alla waiting list!',
      template: 'waitinglist-user',
      context: {
        name: name || 'Utente',
        message: `Grazie per esserti iscritto alla nostra waiting list! Ti terremo aggiornato sui nostri progressi e ti contatteremo non appena avremo novità. Nel frattempo, se vuoi saperne di più su di noi, visita il nostro sito.`,
        ctaText: 'Visita il sito',
        ctaLink: 'https://hodiritto.com'
      }
    });


    // send notification email to admin
    await sendEmailTask({
      to: 'hodiritto@gmail.com',
      from: 'noreply@hodiritto.com',
      subject: 'Nuovo iscritto alla waiting list',
      template: 'waitinglist-admin',
      context: {
        name: 'Team HoDiritto',
        email: normalizedEmail,
        type: normalizedType,
        message: `E stato aggiunto un nuovo utente alla waiting list: ${name} (${normalizedEmail})`,
        ctaText: 'Visualizza la lista',
        ctaLink: 'https://hodiritto.com/dashboard/users'
      }
    });

    res.status(201).json({
      success: true,
      data: entry
    });
  } catch (err) {
    
    // Handle Mongoose Validation Errors
    if (err.name === 'ValidationError') {
      logger.warn({ message: err.message }, 'Validation error in /write');
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        error: messages.join('. ')
      });
    }

    logger.error({ err }, 'Unexpected error in /write');

    // Error message for unexpected server error
    res.status(500).json({
      success: false,
      error: 'Errore interno del server. Riprova più tardi.'
    });
  }
});

// @desc    Get all waiting list entries
// @route   GET /
// @access  Admin only
router.get('/', authenticate, authorizeRole('admin'), async (req, res) => {
  try {
    logger.info({ userId: req.user?.sub }, 'Admin fetching all waiting-list entries');
    const entries = await WaitingList.find().sort({ createdAt: -1 });
    res.status(200).json(entries);
  } catch (err) {
    logger.error({ err }, 'Error listing waiting-list entries');
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
});

// @desc    Delete entry from waiting list
// @route   DELETE /:id
// @access  Admin only
router.delete('/:id', authenticate, authorizeRole('admin'), async (req, res) => {
  try {
    const entry = await WaitingList.findById(req.params.id);

    if (!entry) {
      return res.status(404).json({
        success: false,
        error: 'Voce non trovata'
      });
    }

    await entry.deleteOne();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (err) {
    logger.error({ err, id: req.params.id }, 'Error deleting waiting-list entry');
    res.status(500).json({
      success: false,
      error: 'Errore interno del server'
    });
  }
});

module.exports = router;
