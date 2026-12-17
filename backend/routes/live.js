const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { AccessToken, RoomServiceClient, WebhookReceiver, TrackSource } = require('livekit-server-sdk');
const Class = require('../models/Class');
const User = require('../models/User');
const { LiveSession, JoinRequest, LiveAttendance } = require('../models/Live');

const env = () => process.env;
const rooms = () => new RoomServiceClient(
  env().LIVEKIT_URL.replace(/^ws/, 'http'), env().LIVEKIT_API_KEY, env().LIVEKIT_API_SECRET);

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ message: 'No token provided' });
  try {
    req.user = jwt.verify(header.split(' ')[1], env().JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}

const wrap = (fn) => (req, res) => fn(req, res).catch((err) => {
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

// Loads the class only if this user owns it (teacher) or has joined it (student)
const member = (role) => async (req, res, next) => {
  try {
    const { classId } = req.params;
    const filter = role === 'teacher' ? { teacher: req.user.id } : { students: req.user.id };
    const found = req.user.role === role && mongoose.isValidObjectId(classId)
      && await Class.findOne({ _id: classId, ...filter });
    if (!found) return res.status(403).json({ message: 'You do not have access to this class' });
    req.classDoc = found;
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
const teacher = [auth, member('teacher')];
const student = [auth, member('student')];

const activeSession = (classId) => LiveSession.findOne({ classId, active: true });

async function connection(userId, role, sessionId) {
  const user = await User.findById(userId).select('name');
  const at = new AccessToken(env().LIVEKIT_API_KEY, env().LIVEKIT_API_SECRET,
    { identity: String(userId), name: user.name, ttl: '4h' });
  at.addGrant({
    roomJoin: true,
    room: String(sessionId),
    canPublish: true,
    canSubscribe: true,
    canPublishData: true, // chat
    // students: camera and mic only. teacher: everything, including screen share
    ...(role === 'student' && { canPublishSources: [TrackSource.CAMERA, TrackSource.MICROPHONE] }),
  });
  return { url: env().LIVEKIT_URL, token: await at.toJwt() };
}

async function endSession(session) {
  const now = new Date();
  session.active = false;
  session.endedAt = now;
  await session.save();
  await LiveAttendance.updateMany({ session: session._id, leftAt: null }, { leftAt: now });
  await rooms().deleteRoom(String(session._id)).catch(() => {}); // room may already be gone
}

// STUDENT: join with the class code, even if already joined before
router.post('/join-by-code', auth, wrap(async (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ message: 'Only students can join classes' });
  const joinCode = String(req.body.joinCode || '').trim().toUpperCase();
  const found = await Class.findOneAndUpdate({ joinCode }, { $addToSet: { students: req.user.id } });
  if (!found) return res.status(404).json({ message: 'Invalid join code' });
  res.json({ classId: found._id });
}));

// TEACHER: start (or rejoin) the live class
router.post('/:classId/start', teacher, wrap(async (req, res) => {
  let session = await activeSession(req.classDoc._id);
  // A class left open for over 4 hours is treated as finished
  if (session && Date.now() - session.startedAt > 4 * 3600 * 1000) {
    await endSession(session);
    session = null;
  }
  session = session || await LiveSession.create({ classId: req.classDoc._id });
  res.json(await connection(req.user.id, 'teacher', session._id));
}));

router.post('/:classId/end', teacher, wrap(async (req, res) => {
  const session = await activeSession(req.classDoc._id);
  if (session) await endSession(session);
  res.json({ message: 'Class ended' });
}));

// STUDENT: ask to join. Call this every 3 seconds until the status is "admitted"
router.post('/:classId/request', student, wrap(async (req, res) => {
  const session = await activeSession(req.classDoc._id);
  if (!session) return res.json({ status: 'not_started' });

  const present = await rooms().listParticipants(String(session._id))
    .then((list) => list.some((p) => p.identity === String(req.classDoc.teacher)))
    .catch((err) => { console.error('LiveKit:', err.message); return false; });
  if (!present) return res.json({ status: 'not_started' });

  const key = { session: session._id, student: req.user.id };
  const request = await JoinRequest.findOneAndUpdate(
    key, { $setOnInsert: key }, { upsert: true, new: true, setDefaultsOnInsert: true });
  if (request.status !== 'admitted') return res.json({ status: request.status });
  res.json({ status: 'admitted', ...await connection(req.user.id, 'student', session._id) });
}));

// TEACHER: waiting room
router.get('/:classId/requests', teacher, wrap(async (req, res) => {
  const session = await activeSession(req.classDoc._id);
  if (!session) return res.json([]);
  res.json(await JoinRequest.find({ session: session._id, status: 'waiting' })
    .populate('student', 'name'));
}));

// Body for admit: { studentId } or { all: true }. Body for reject: { studentId }
const decide = (status) => wrap(async (req, res) => {
  const session = await activeSession(req.classDoc._id);
  const { studentId, all } = req.body;
  const everyone = status === 'admitted' && all === true;
  if (!session || (!everyone && !mongoose.isValidObjectId(studentId))) {
    return res.status(400).json({ message: 'No live class or student selected' });
  }
  await JoinRequest.updateMany(
    { session: session._id, status: 'waiting', ...(!everyone && { student: studentId }) },
    { status });
  res.json({ message: 'Done' });
});
router.post('/:classId/admit', teacher, decide('admitted'));
router.post('/:classId/reject', teacher, decide('rejected'));

const minutes = (r) => (r.leftAt ? Math.round((r.leftAt - r.joinedAt) / 60000) : null);

// TEACHER: who joined and left
router.get('/:classId/attendance', teacher, wrap(async (req, res) => {
  const records = await LiveAttendance.find({ classId: req.classDoc._id, user: { $ne: req.user.id } })
    .populate('user', 'name').sort('-joinedAt');
  res.json(records.map((r) => ({
    session: r.session, name: r.user?.name, joinedAt: r.joinedAt, leftAt: r.leftAt, minutes: minutes(r),
  })));
}));

// STUDENT: classes attended and hours
router.get('/my-attendance', auth, wrap(async (req, res) => {
  const records = await LiveAttendance.find({ user: req.user.id }).populate('classId', 'name');
  const totals = {};
  for (const r of records) {
    if (!r.classId) continue;
    const t = totals[r.classId._id] ||= { className: r.classId.name, ms: 0, sessions: new Set() };
    t.sessions.add(String(r.session));
    if (r.leftAt) t.ms += r.leftAt - r.joinedAt;
  }
  res.json(Object.values(totals).map((t) => ({
    className: t.className,
    sessionsAttended: t.sessions.size,
    hours: Number((t.ms / 3600000).toFixed(2)),
  })));
}));

// LIVEKIT: join and leave events (signature is verified)
router.post('/webhook', express.raw({ type: 'application/webhook+json' }), async (req, res) => {
  let event;
  try {
    const receiver = new WebhookReceiver(env().LIVEKIT_API_KEY, env().LIVEKIT_API_SECRET);
    event = await receiver.receive(req.body.toString(), req.get('Authorization'));
  } catch {
    return res.sendStatus(401);
  }
  try {
    const { event: type, room, participant } = event;
    const session = mongoose.isValidObjectId(room?.name) && await LiveSession.findById(room.name);
    if (session) {
      if (type === 'participant_joined' && session.active) {
        await LiveAttendance.updateOne(
          { participantSid: participant.sid },
          { $setOnInsert: { session: session._id, classId: session.classId, user: participant.identity } },
          { upsert: true });
      } else if (type === 'participant_left' || type === 'participant_connection_aborted') {
        await LiveAttendance.updateOne(
          { participantSid: participant.sid, leftAt: null }, { leftAt: new Date() });
      } else if (type === 'room_finished') {
        await LiveAttendance.updateMany({ session: session._id, leftAt: null }, { leftAt: new Date() });
      }
    }
    res.sendStatus(200);
  } catch (err) {
    console.error(err);
    res.sendStatus(500); // LiveKit will retry
  }
});

module.exports = router;