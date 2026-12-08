const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  answers: [{
    questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    selectedOption: { type: Number, required: true },
  }],
  score: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
  wasFlagged: { type: Boolean, default: false }, // true if quiz was locked due to violations
}, { timestamps: true });

// Prevent the same student from submitting the same quiz twice
submissionSchema.index({ student: 1, quiz: 1 }, { unique: true });

module.exports = mongoose.model('Submission', submissionSchema);