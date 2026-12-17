const mongoose = require('mongoose');
const { Schema } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });

// One document for each live meeting of a class
const sessionSchema = new Schema({
  classId: ref('Class'),
  active: { type: Boolean, default: true },
  startedAt: { type: Date, default: Date.now },
  endedAt: Date,
});
sessionSchema.index({ classId: 1 }, { unique: true, partialFilterExpression: { active: true } });

// Waiting room
const requestSchema = new Schema({
  session: ref('LiveSession'),
  student: ref('User'),
  status: { type: String, enum: ['waiting', 'admitted', 'rejected'], default: 'waiting' },
});
requestSchema.index({ session: 1, student: 1 }, { unique: true });

// One document for each time someone is connected
const attendanceSchema = new Schema({
  session: ref('LiveSession'),
  classId: ref('Class'),
  user: ref('User'),
  participantSid: { type: String, required: true, unique: true },
  joinedAt: { type: Date, default: Date.now },
  leftAt: { type: Date, default: null },
});

module.exports = {
  LiveSession: mongoose.model('LiveSession', sessionSchema),
  JoinRequest: mongoose.model('LiveJoinRequest', requestSchema),
  LiveAttendance: mongoose.model('LiveAttendance', attendanceSchema),
};
