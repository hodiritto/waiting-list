const mongoose = require('mongoose');

const waitingListSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Per favore inserisci un\'email'],
    unique: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Per favore inserisci un\'email valida'
    ]
  },
  name: {
    type: String,
    trim: true,
    maxlength: [50, 'Il nome non può superare i 50 caratteri']
  },
  type: {
    type: String,
    enum: ['worker', 'company'],
    default: 'worker'
  },
  message: {
    type: String,
    trim: true,
    maxlength: [500, 'Il messaggio non può superare i 500 caratteri']
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('WaitingList', waitingListSchema);
