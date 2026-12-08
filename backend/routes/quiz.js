const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Quiz = require('../models/Quiz');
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

// CREATE a quiz for a specific class (teacher only, must own the class)
router.post('/create', authMiddleware, teacherOnly, async (req, res) => {
  try {
    const { title, questions, durationMinutes, classId } = req.body;

    if (!title || !questions || questions.length === 0 || !classId) {
      return res.status(400).json({ message: 'Title, classId, and at least one question are required' });
    }

    const classDoc = await Class.findById(classId);
    if (!classDoc) return res.status(404).json({ message: 'Class not found' });
    if (classDoc.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not your class' });
    }

    const quiz = new Quiz({
      title,
      createdBy: req.user.id,
      classId,
      questions,
      durationMinutes: durationMinutes || 10,
    });

    await quiz.save();
    res.status(201).json({ message: 'Quiz created', quizId: quiz._id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET quizzes for classes the student has joined
router.get('/all', authMiddleware, async (req, res) => {
  try {
    if (req.user.role === 'student') {
      const joinedClasses = await Class.find({ students: req.user.id }).select('_id');
      const classIds = joinedClasses.map((c) => c._id);
      const quizzes = await Quiz.find({ classId: { $in: classIds } })
        .select('title durationMinutes createdAt classId')
        .populate('classId', 'name');
      return res.json(quizzes);
    }
    res.json([]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET only the logged-in teacher's own quizzes
router.get('/my', authMiddleware, teacherOnly, async (req, res) => {
  try {
    const quizzes = await Quiz.find({ createdBy: req.user.id })
      .select('title durationMinutes createdAt classId')
      .populate('classId', 'name');
    res.json(quizzes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET quizzes for a specific class (teacher checking their own class)
router.get('/class/:classId', authMiddleware, teacherOnly, async (req, res) => {
  try {
    const classDoc = await Class.findById(req.params.classId);
    if (!classDoc) return res.status(404).json({ message: 'Class not found' });
    if (classDoc.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not your class' });
    }
    const quizzes = await Quiz.find({ classId: req.params.classId }).select('title durationMinutes createdAt');
    res.json(quizzes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET full quiz details INCLUDING correct answers (teacher only, must own the quiz)
router.get('/teacher/:id', authMiddleware, teacherOnly, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).populate('classId', 'name');
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    if (quiz.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not your quiz' });
    }
    res.json(quiz);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// UPDATE a quiz's duration (teacher only, must own the quiz)
router.patch('/:id/duration', authMiddleware, teacherOnly, async (req, res) => {
  try {
    const { durationMinutes } = req.body;
    if (!durationMinutes || durationMinutes < 1) {
      return res.status(400).json({ message: 'Valid durationMinutes is required' });
    }

    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    if (quiz.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not your quiz' });
    }

    quiz.durationMinutes = durationMinutes;
    await quiz.save();

    res.json({ message: 'Duration updated', durationMinutes: quiz.durationMinutes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET a single quiz by ID (student taking it — hide correct answers!)
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const safeQuiz = {
      _id: quiz._id,
      title: quiz.title,
      durationMinutes: quiz.durationMinutes,
      classId: quiz.classId,
      questions: quiz.questions.map(q => ({
        _id: q._id,
        questionText: q.questionText,
        options: q.options,
      })),
    };

    res.json(safeQuiz);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;