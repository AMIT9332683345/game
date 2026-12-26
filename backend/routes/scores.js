const express = require('express');
const Score = require('../models/Score');
const router = express.Router();

router.get('/:slug', async (req, res) => {
  try {
    const scores = await Score.find({ gameSlug: req.params.slug })
      .sort({ score: -1 })
      .limit(20)
      .lean();
    res.json({ scores });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch scores' });
  }
});

router.post('/:slug', async (req, res) => {
  try {
    const scoreVal = Number(req.body.score);
    const playerName = String(req.body.playerName || 'Guest').trim().slice(0, 24);
    const hardwareTier = ['low', 'medium', 'high', 'ultra'].includes(req.body.hardwareTier)
      ? req.body.hardwareTier : 'high';
    if (!Number.isFinite(scoreVal) || scoreVal < 0) {
      return res.status(400).json({ error: 'Invalid score value' });
    }
    const created = await Score.create({
      gameSlug: req.params.slug,
      playerName,
      score: Math.floor(scoreVal),
      hardwareTier
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save score' });
  }
});

module.exports = router;
