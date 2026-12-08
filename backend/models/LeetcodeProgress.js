const mongoose = require('mongoose');

const leetcodeProgressSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  problemId: { type: String, required: true }, // matches an id from the curated list
}, { timestamps: true });

// A student can only mark each problem solved once
leetcodeProgressSchema.index({ student: 1, problemId: 1 }, { unique: true });

module.exports = mongoose.model('LeetcodeProgress', leetcodeProgressSchema);