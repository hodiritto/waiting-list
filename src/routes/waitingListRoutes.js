const express = require('express');
const router = express.Router();
const WaitingList = require('../models/WaitingList');

// @desc    Add entry to waiting list
// @route   POST /write
// @access  Public
router.post('/write', async (req, res) => {
  try {
    const { email, name } = req.body;

    console.log("hit!")

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    // Check if user is already in the list
    const existing = await WaitingList.findOne({ email });
    if (existing) {
      return res.status(400).json({ success: false, error: 'Email already in waiting list' });
    }

    const entry = await WaitingList.create({ email, name });

    res.status(201).json({
      success: true,
      data: entry
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
});

// @desc    Get all waiting list entries
// @route   GET /api/v1/waiting-list
// @access  Public (o admin)
router.get('/', async (req, res) => {
  try {
    const entries = await WaitingList.find().sort({ createdAt: -1 })
    res.status(200).json(entries)
  } catch (err) {
    console.error(err)
    res.status(500).json({ success: false, error: 'Server Error' })
  }
})

module.exports = router;
