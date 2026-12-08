const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['teacher', 'student'],
    required: true,
  },
  gender: {
    type: String,
    enum: ['male', 'female'],
    default: 'female',
  },
  coins: {
    type: Number,
    default: 0,
  },
  avatarSeed: {
    type: String,
    default: 'default',
  },
  unlockedAvatars: {
    type: [String],
    default: ['default'],
  },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);