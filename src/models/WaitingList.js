const mongoose = require('mongoose');

const waitingListSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email'
    ]
  },
  name: {
    type: String,
    trim: true,
    maxlength: [50, 'Name can not be more than 50 characters']
  },
  type: {
    type: String,
    enum: ['worker', 'company'],
    default: 'worker'
  },
  message: {
    type: String,
    trim: true,
    maxlength: [500, 'Message can not be more than 500 characters']
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('WaitingList', waitingListSchema);
