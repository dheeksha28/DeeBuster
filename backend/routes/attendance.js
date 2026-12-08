const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Class = require('../models/Class');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function getTodayString() {
  return new Date().toISOString().split('T')[0];
}

// MARK today's attendance for a specific class (student only)
router.post('/mark', authMiddleware, async (req, res) => {
  try {
    const { classId } = req.body;
    if (!classId) return res.status(400).json({ message: 'classId is required' });

    const today = getTodayString();

    const attendance = new Attendance({
      student: req.user.id,
      classId,
      date: today,
    });

    await attendance.save();

    await User.findByIdAndUpdate(req.user.id, { $inc: { coins: 2 } });

    res.status(201).json({ message: 'Attendance marked', date: today, coinsAwarded: 2 });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Attendance already marked for this class today' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// CHECK today's status for the logged-in student, for a specific class
router.get('/today/:classId', authMiddleware, async (req, res) => {
  try {
    const today = getTodayString();
    const record = await Attendance.findOne({
      student: req.user.id,
      classId: req.params.classId,
      date: today,
    });
    res.json({ marked: !!record, date: today });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET a student's full attendance history for a specific class
router.get('/history/:classId/:studentId', authMiddleware, async (req, res) => {
  try {
    const records = await Attendance.find({
      classId: req.params.classId,
      student: req.params.studentId,
    }).sort({ date: -1 });
    res.json(records);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET all students' attendance for a given class + date (teacher view)
// Verifies the requesting teacher actually owns this class
router.get('/class/:classId/date/:date', authMiddleware, async (req, res) => {
  try {
    const classDoc = await Class.findById(req.params.classId);
    if (!classDoc) return res.status(404).json({ message: 'Class not found' });
    if (classDoc.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not your class' });
    }

    const records = await Attendance.find({
      classId: req.params.classId,
      date: req.params.date,
    }).populate('student', 'name email');

    res.json(records);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;