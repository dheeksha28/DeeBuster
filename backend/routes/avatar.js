const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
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

const SHOP_ITEMS = [
  { seed: 'default', name: 'Rookie', cost: 0 },
  { seed: 'Scholar', name: 'Scholar', cost: 20 },
  { seed: 'Ninja', name: 'Ninja', cost: 35 },
  { seed: 'Astronaut', name: 'Astronaut', cost: 50 },
  { seed: 'Wizard', name: 'Wizard', cost: 75 },
  { seed: 'Champion', name: 'Champion', cost: 100 },
];

// GET shop items + user's unlock status
router.get('/shop', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const items = SHOP_ITEMS.map((item) => ({
      ...item,
      unlocked: user.unlockedAvatars.includes(item.seed),
      equipped: user.avatarSeed === item.seed,
    }));
    res.json({ coins: user.coins, items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST unlock an avatar
router.post('/unlock', authMiddleware, async (req, res) => {
  try {
    const { seed } = req.body;
    const item = SHOP_ITEMS.find((i) => i.seed === seed);
    if (!item) return res.status(400).json({ message: 'Invalid avatar' });

    const user = await User.findById(req.user.id);
    if (user.unlockedAvatars.includes(seed)) {
      return res.status(400).json({ message: 'Already unlocked' });
    }
    if (user.coins < item.cost) {
      return res.status(400).json({ message: 'Not enough coins' });
    }

    user.coins -= item.cost;
    user.unlockedAvatars.push(seed);
    user.avatarSeed = seed;
    await user.save();

    res.json({ message: 'Unlocked', coins: user.coins, avatarSeed: user.avatarSeed });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST equip an already-unlocked avatar
router.post('/equip', authMiddleware, async (req, res) => {
  try {
    const { seed } = req.body;
    const user = await User.findById(req.user.id);
    if (!user.unlockedAvatars.includes(seed)) {
      return res.status(400).json({ message: 'Avatar not unlocked' });
    }
    user.avatarSeed = seed;
    await user.save();
    res.json({ message: 'Equipped', avatarSeed: user.avatarSeed });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;