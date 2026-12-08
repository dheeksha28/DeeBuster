const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const LeetcodeProgress = require('../models/LeetcodeProgress');
const User = require('../models/User');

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

// Curated problem list — id, title, difficulty, topic, coin reward, link
const PROBLEMS = [
  { id: 'two-sum', title: 'Two Sum', difficulty: 'Easy', topic: 'Arrays', coins: 3, url: 'https://leetcode.com/problems/two-sum/' },
  { id: 'valid-parentheses', title: 'Valid Parentheses', difficulty: 'Easy', topic: 'Stack', coins: 3, url: 'https://leetcode.com/problems/valid-parentheses/' },
  { id: 'reverse-linked-list', title: 'Reverse Linked List', difficulty: 'Easy', topic: 'Linked List', coins: 4, url: 'https://leetcode.com/problems/reverse-linked-list/' },
  { id: 'merge-two-sorted-lists', title: 'Merge Two Sorted Lists', difficulty: 'Easy', topic: 'Linked List', coins: 4, url: 'https://leetcode.com/problems/merge-two-sorted-lists/' },
  { id: 'best-time-to-buy-sell-stock', title: 'Best Time to Buy and Sell Stock', difficulty: 'Easy', topic: 'Arrays', coins: 4, url: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/' },
  { id: 'binary-search', title: 'Binary Search', difficulty: 'Easy', topic: 'Binary Search', coins: 3, url: 'https://leetcode.com/problems/binary-search/' },
  { id: 'longest-substring-without-repeating', title: 'Longest Substring Without Repeating Characters', difficulty: 'Medium', topic: 'Strings', coins: 7, url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/' },
  { id: 'group-anagrams', title: 'Group Anagrams', difficulty: 'Medium', topic: 'Arrays', coins: 6, url: 'https://leetcode.com/problems/group-anagrams/' },
  { id: '3sum', title: '3Sum', difficulty: 'Medium', topic: 'Arrays', coins: 8, url: 'https://leetcode.com/problems/3sum/' },
  { id: 'binary-tree-level-order', title: 'Binary Tree Level Order Traversal', difficulty: 'Medium', topic: 'Trees', coins: 7, url: 'https://leetcode.com/problems/binary-tree-level-order-traversal/' },
  { id: 'number-of-islands', title: 'Number of Islands', difficulty: 'Medium', topic: 'Graphs', coins: 8, url: 'https://leetcode.com/problems/number-of-islands/' },
  { id: 'coin-change', title: 'Coin Change', difficulty: 'Medium', topic: 'Dynamic Programming', coins: 9, url: 'https://leetcode.com/problems/coin-change/' },
  { id: 'course-schedule', title: 'Course Schedule', difficulty: 'Medium', topic: 'Graphs', coins: 9, url: 'https://leetcode.com/problems/course-schedule/' },
  { id: 'trapping-rain-water', title: 'Trapping Rain Water', difficulty: 'Hard', topic: 'Arrays', coins: 14, url: 'https://leetcode.com/problems/trapping-rain-water/' },
  { id: 'median-of-two-sorted-arrays', title: 'Median of Two Sorted Arrays', difficulty: 'Hard', topic: 'Binary Search', coins: 15, url: 'https://leetcode.com/problems/median-of-two-sorted-arrays/' },
  { id: 'word-ladder', title: 'Word Ladder', difficulty: 'Hard', topic: 'Graphs', coins: 14, url: 'https://leetcode.com/problems/word-ladder/' },
];

// GET all problems + which ones this student has solved
router.get('/problems', authMiddleware, async (req, res) => {
  try {
    const solved = await LeetcodeProgress.find({ student: req.user.id }).select('problemId');
    const solvedIds = solved.map((s) => s.problemId);

    const withStatus = PROBLEMS.map((p) => ({
      ...p,
      solved: solvedIds.includes(p.id),
    }));

    res.json({ problems: withStatus, solvedCount: solvedIds.length, totalCount: PROBLEMS.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST mark a problem as solved (honor system) — awards coins
router.post('/complete', authMiddleware, async (req, res) => {
  try {
    const { problemId } = req.body;
    const problem = PROBLEMS.find((p) => p.id === problemId);
    if (!problem) return res.status(400).json({ message: 'Invalid problem' });

    const progress = new LeetcodeProgress({ student: req.user.id, problemId });
    await progress.save();

    await User.findByIdAndUpdate(req.user.id, { $inc: { coins: problem.coins } });

    res.status(201).json({ message: 'Marked as solved', coinsAwarded: problem.coins });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Already marked as solved' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;