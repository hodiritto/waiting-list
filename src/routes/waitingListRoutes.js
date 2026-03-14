const express = require('express');
const router = express.Router();
const WaitingList = require('../models/WaitingList');

// @desc    Add entry to waiting list
// @route   POST /write
// @access  Public
router.post('/write', async (req, res) => {
  try {
    const { email, name, type, message } = req.body;

    console.log(`[waiting-list] Request received: ${email} (${type || 'worker'})`);

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    // Check if user is already in the list
    const existing = await WaitingList.findOne({ email });
    if (existing) {
      console.log(`[waiting-list] Duplicate entry attempt: ${email}`);

      // Error message for duplicate email
      return res.status(400).json({ 
        success: false, 
        error: 'Questa email è già registrata nella nostra waiting list.' 
      });
    
    }

    const entry = await WaitingList.create({ 
      email, 
      name, 
      type: type || 'worker', 
      message 
    });

    console.log(`[waiting-list] New entry created: ${email}`);

    res.status(201).json({
      success: true,
      data: entry
    });
  } catch (err) {
    
    // Handle Mongoose Validation Errors
    if (err.name === 'ValidationError') {
      console.log(`[waiting-list] Validation error: ${err.message}`);
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        error: messages.join('. ')
      });
    }

    console.error('[waiting-list] Unexpected error in /write:', err);

    // Error message for unexpected server error
    res.status(500).json({
      success: false,
      error: 'Errore interno del server. Riprova più tardi.'
    });
  }
});

// @desc    Get all waiting list entries
// @route   GET /
// @access  Public (or admin)
router.get('/', async (req, res) => {
  try {
    console.log('[waiting-list] Fetching all entries');
    const entries = await WaitingList.find().sort({ createdAt: -1 });
    res.status(200).json(entries);
  } catch (err) {
    console.error('[waiting-list] Error in /:', err);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
});

// @desc    Delete entry from waiting list
// @route   DELETE /:id
// @access  Public (or admin)
router.delete('/:id', async (req, res) => {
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
    console.error(`[waiting-list] Error deleting entry ${req.params.id}:`, err);
    res.status(500).json({
      success: false,
      error: 'Errore interno del server'
    });
  }
});

module.exports = router;
