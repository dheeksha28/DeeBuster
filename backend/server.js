require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
const authRoutes = require('./routes/auth');
const quizRoutes = require('./routes/quiz');
const violationRoutes = require('./routes/violation');
const submissionRoutes = require('./routes/submission');
const attendanceRoutes = require('./routes/attendance');
const avatarRoutes = require('./routes/avatar');
const classRoutes = require('./routes/class');
const leetcodeRoutes = require('./routes/leetcode');
app.use('/api/auth', authRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/violations', violationRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/avatar', avatarRoutes);
app.use('/api/class', classRoutes);
app.use('/api/leetcode', leetcodeRoutes);
app.use('/api/live', require('./routes/live'));
// Test route — confirms server is running
app.get('/', (req, res) => {
  res.send('DeeBuster backend is running');
});

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});