const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Class = require('../models/Class');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function teacherOnly(req, res, next) {
  if (req.user.role !== 'teacher') {
    return res.status(403).json({ message: 'Only teachers can do this' });
  }
  next();
}

// CREATE a class (teacher only)
router.post('/create', authMiddleware, teacherOnly, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'Class name is required' });

    const newClass = new Class({ name, teacher: req.user.id });
    await newClass.save();

    res.status(201).json({ message: 'Class created', class: newClass });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET teacher's own classes
router.get('/my', authMiddleware, teacherOnly, async (req, res) => {
  try {
    const classes = await Class.find({ teacher: req.user.id }).select('name joinCode students createdAt');
    const withCounts = classes.map((c) => ({
      _id: c._id,
      name: c.name,
      joinCode: c.joinCode,
      studentCount: c.students.length,
      createdAt: c.createdAt,
    }));
    res.json(withCounts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET classes the student has joined
router.get('/joined', authMiddleware, async (req, res) => {
  try {
    const classes = await Class.find({ students: req.user.id })
      .select('name joinCode teacher')
      .populate('teacher', 'name');
    res.json(classes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// JOIN a class via code (student only)
router.post('/join', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can join classes' });
    }

    const { joinCode } = req.body;
    if (!joinCode) return res.status(400).json({ message: 'Join code is required' });

    const classDoc = await Class.findOne({ joinCode: joinCode.toUpperCase() });
    if (!classDoc) return res.status(404).json({ message: 'Invalid join code' });

    if (classDoc.students.includes(req.user.id)) {
      return res.status(400).json({ message: 'You already joined this class' });
    }

    classDoc.students.push(req.user.id);
    await classDoc.save();

    res.json({ message: 'Joined class', className: classDoc.name });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;