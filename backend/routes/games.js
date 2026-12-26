const express = require('express');
const Game = require('../models/Game');
const router = express.Router();

// Lightweight catalog listing (excludes heavy htmlBundle)
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.category && req.query.category !== 'all') {
      filter.category = req.query.category;
    }
    const games = await Game.find(filter)
      .select('-htmlBundle')
      .sort({ plays: -1 })
      .lean();
    res.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
    res.json({ games });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load games catalog' });
  }
});

// Single game metadata
router.get('/:slug', async (req, res) => {
  try {
    const game = await Game.findOne({ slug: req.params.slug }).select('-htmlBundle').lean();
    if (!game) return res.status(404).json({ error: 'Game not found' });
    res.json(game);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load game metadata' });
  }
});

// Heavy game bundle fetched ONCE and cached in browser IndexedDB + Service Worker
router.get('/:slug/bundle', async (req, res) => {
  try {
    const game = await Game.findOne({ slug: req.params.slug }).lean();
    if (!game) return res.status(404).json({ error: 'Game bundle not found' });

    const etag = `"${game.sha256}-${game.version}"`;
    if (req.headers['if-none-match'] === etag) {
      return res.status(304).end();
    }

    res.set({
      'ETag': etag,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Game-Version': game.version,
      'X-Game-SHA256': game.sha256
    });
    res.json({
      slug: game.slug,
      version: game.version,
      sha256: game.sha256,
      sizeBytes: game.sizeBytes,
      engineConfig: game.engineConfig,
      htmlBundle: game.htmlBundle
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch game bundle' });
  }
});

// Increment play counter
router.post('/:slug/play', async (req, res) => {
  try {
    const game = await Game.findOneAndUpdate(
      { slug: req.params.slug },
      { $inc: { plays: 1 } },
      { new: true, projection: { plays: 1 } }
    );
    if (!game) return res.status(404).json({ error: 'Game not found' });
    res.json({ plays: game.plays });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update play count' });
  }
});


// Upload a custom standalone HTML5 game into MongoDB
const crypto = require('crypto');
router.post('/upload', async (req, res) => {
  try {
    const { slug, title, category, categoryLabel, desc, htmlBundle } = req.body || {};
    if (!title || !htmlBundle) return res.status(400).json({ error: 'title and htmlBundle are required' });
    const safeSlug = (slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 48);
    const sha256 = crypto.createHash('sha256').update(htmlBundle).digest('hex');
    const game = await Game.findOneAndUpdate(
      { slug: safeSlug },
      {
        slug: safeSlug,
        title: String(title).slice(0, 80),
        category: ['stickman', 'car', 'simple'].includes(category) ? category : 'simple',
        categoryLabel: String(categoryLabel || 'Custom HTML5').slice(0, 40),
        desc: String(desc || 'Custom uploaded HTML5 game.').slice(0, 240),
        sha256,
        sizeBytes: Buffer.byteLength(htmlBundle, 'utf8'),
        htmlBundle,
        version: '1.0.0'
      },
      { upsert: true, new: true }
    ).select('-htmlBundle');
    res.status(201).json({ ok: true, game });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save uploaded game' });
  }
});

module.exports = router;
