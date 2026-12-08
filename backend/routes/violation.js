const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Violation = require('../models/Violation');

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

// LOG a violation (student only, during a quiz)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { quizId, type } = req.body;

    if (!quizId || !type) {
      return res.status(400).json({ message: 'quizId and type are required' });
    }

    const violation = new Violation({
      student: req.user.id,
      quiz: quizId,
      type,
    });

    await violation.save();
    res.status(201).json({ message: 'Violation logged' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET all violations for a specific quiz (teacher dashboard)
router.get('/quiz/:quizId', authMiddleware, async (req, res) => {
  try {
    const violations = await Violation.find({ quiz: req.params.quizId })
      .populate('student', 'name email')
      .sort({ timestamp: -1 });

    res.json(violations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET violation count for a specific student on a specific quiz
router.get('/quiz/:quizId/student/:studentId', authMiddleware, async (req, res) => {
  try {
    const violations = await Violation.find({
      quiz: req.params.quizId,
      student: req.params.studentId,
    }).sort({ timestamp: -1 });

    res.json(violations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;