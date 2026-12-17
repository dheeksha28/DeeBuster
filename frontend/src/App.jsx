import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import TakeQuiz from './pages/TakeQuiz';
import QuizViolations from './pages/QuizViolations';
import Scoreboard from './pages/Scoreboard';
import AttendanceView from './pages/AttendanceView';
import AvatarShop from './pages/AvatarShop';
import MyClasses from './pages/MyClasses';
import CreateQuiz from './pages/CreateQuiz';
import JoinClass from './pages/JoinClass';
import QuizDetails from './pages/QuizDetails';
import QuizReview from './pages/QuizReview';
import LeetcodeHub from './pages/LeetcodeHub';
import LiveHome from './pages/LiveHome';
import LiveClass from './pages/LiveClass';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/teacher-dashboard" element={<TeacherDashboard />} />
        <Route path="/student-dashboard" element={<StudentDashboard />} />
        <Route path="/quiz/:quizId" element={<TakeQuiz />} />
        <Route path="/teacher/quiz/:quizId/violations" element={<QuizViolations />} />
        <Route path="/quiz/:quizId/scoreboard" element={<Scoreboard />} />
        <Route path="/teacher/attendance" element={<AttendanceView />} />
        <Route path="/avatar-shop" element={<AvatarShop />} />
        <Route path="/teacher/classes" element={<MyClasses />} />
        <Route path="/teacher/create-quiz" element={<CreateQuiz />} />
        <Route path="/student/join-class" element={<JoinClass />} />
        <Route path="/teacher/quiz/:quizId" element={<QuizDetails />} />
        <Route path="/quiz/:quizId/review" element={<QuizReview />} />
        <Route path="/practice-hub" element={<LeetcodeHub />} />
        <Route path="/teacher/live" element={<LiveHome role="teacher" />} />
<Route path="/student/live" element={<LiveHome role="student" />} />
<Route path="/teacher/live/:classId" element={<LiveClass role="teacher" />} />
<Route path="/student/live/:classId" element={<LiveClass role="student" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;