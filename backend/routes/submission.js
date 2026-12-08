const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Quiz = require('../models/Quiz');
const Submission = require('../models/Submission');
const Violation = require('../models/Violation');
const User = require('../models/User');
const Attendance = require('../models/Attendance');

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

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { quizId, answers } = req.body;
    if (!quizId || !answers) {
      return res.status(400).json({ message: 'quizId and answers are required' });
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    let score = 0;
    quiz.questions.forEach((q) => {
      const studentAnswer = answers.find((a) => a.questionId === q._id.toString());
      if (studentAnswer && studentAnswer.selectedOption === q.correctAnswerIndex) {
        score += 1;
      }
    });

    const violationCount = await Violation.countDocuments({ student: req.user.id, quiz: quizId });
    const wasFlagged = violationCount >= 3;

    let coinsAwarded = 0;
    if (!wasFlagged) {
      const percentage = score / quiz.questions.length;
      coinsAwarded = Math.round(percentage * 50);
      await User.findByIdAndUpdate(req.user.id, { $inc: { coins: coinsAwarded } });
    }

    const submission = new Submission({
      student: req.user.id,
      quiz: quizId,
      answers,
      score,
      totalQuestions: quiz.questions.length,
      wasFlagged,
      coinsAwarded,
    });

    await submission.save();

    res.status(201).json({
      message: 'Quiz submitted',
      score,
      totalQuestions: quiz.questions.length,
      wasFlagged,
      coinsAwarded,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'You have already submitted this quiz' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/mine', authMiddleware, async (req, res) => {
  try {
    const submissions = await Submission.find({ student: req.user.id }).select('quiz score totalQuestions wasFlagged');
    res.json(submissions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/review/:quizId', authMiddleware, async (req, res) => {
  try {
    const submission = await Submission.findOne({ student: req.user.id, quiz: req.params.quizId });
    if (!submission) {
      return res.status(403).json({ message: 'You have not submitted this quiz yet' });
    }

    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const review = quiz.questions.map((q) => {
      const studentAnswer = submission.answers.find((a) => a.questionId.toString() === q._id.toString());
      return {
        questionText: q.questionText,
        options: q.options,
        correctAnswerIndex: q.correctAnswerIndex,
        selectedOption: studentAnswer ? studentAnswer.selectedOption : null,
        isCorrect: studentAnswer ? studentAnswer.selectedOption === q.correctAnswerIndex : false,
      };
    });

    res.json({
      title: quiz.title,
      score: submission.score,
      totalQuestions: submission.totalQuestions,
      wasFlagged: submission.wasFlagged,
      questions: review,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET last 30 days of RANK-BASED performance (for the activity chart)
// Each day with a submission shows a 0-100 score based on rank in that quiz
// (1st place = 100%, last place ≈ 0%). Days with no activity = null (gap in the chart).
router.get('/activity', authMiddleware, async (req, res) => {
  try {
    const DAYS_BACK = 30;
    const days = [];

    for (let i = DAYS_BACK - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const label = `${d.getMonth() + 1}/${d.getDate()}`;
      days.push({ dateStr, label });
    }

    // Fetch all of this student's submissions once, with quiz score data
    const mySubmissions = await Submission.find({ student: req.user.id }).select('quiz score createdAt wasFlagged');

    const results = [];
    for (const day of days) {
      const startOfDay = new Date(`${day.dateStr}T00:00:00.000Z`);
      const endOfDay = new Date(`${day.dateStr}T23:59:59.999Z`);

      const daySubs = mySubmissions.filter(
        (s) => s.createdAt >= startOfDay && s.createdAt <= endOfDay && !s.wasFlagged
      );

      if (daySubs.length === 0) {
        results.push({ day: day.label, performance: null });
        continue;
      }

      // For each submission that day, compute rank within that quiz's scoreboard
      let totalPercentScore = 0;
      for (const sub of daySubs) {
        const allSubsForQuiz = await Submission.find({ quiz: sub.quiz }).sort({ score: -1, createdAt: 1 });
        const totalParticipants = allSubsForQuiz.length;
        const rankIndex = allSubsForQuiz.findIndex((s) => s._id.toString() === sub._id.toString());
        const rank = rankIndex + 1;

        const percentScore =
          totalParticipants <= 1 ? 100 : Math.round(100 * (1 - (rank - 1) / (totalParticipants - 1)));

        totalPercentScore += percentScore;
      }

      const avgPerformance = Math.round(totalPercentScore / daySubs.length);
      results.push({ day: day.label, performance: avgPerformance });
    }

    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/today', authMiddleware, async (req, res) => {
  try {
    const today = getTodayString();
    const startOfDay = new Date(`${today}T00:00:00.000Z`);
    const endOfDay = new Date(`${today}T23:59:59.999Z`);

    const todaySubmissions = await Submission.find({
      student: req.user.id,
      createdAt: { $gte: startOfDay, $lte: endOfDay },
    });

    const quizCoinsToday = todaySubmissions.reduce((sum, s) => sum + (s.coinsAwarded || 0), 0);

    const attendanceToday = await Attendance.countDocuments({
      student: req.user.id,
      date: today,
    });
    const attendanceCoinsToday = attendanceToday * 2;

    const totalTodayCoins = quizCoinsToday + attendanceCoinsToday;
    const flaggedToday = todaySubmissions.some((s) => s.wasFlagged);

    res.json({
      todayCoins: totalTodayCoins,
      quizzesTakenToday: todaySubmissions.length,
      flaggedToday,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/quiz/:quizId/scoreboard', authMiddleware, async (req, res) => {
  try {
    const submissions = await Submission.find({ quiz: req.params.quizId })
      .populate('student', 'name')
      .sort({ score: -1, createdAt: 1 });

    const scoreboard = submissions.map((s, index) => ({
      rank: index + 1,
      name: s.student?.name || 'Unknown',
      score: s.score,
      totalQuestions: s.totalQuestions,
      wasFlagged: s.wasFlagged,
    }));

    res.json(scoreboard);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;