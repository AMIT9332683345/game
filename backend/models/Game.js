const mongoose = require('mongoose');

const GameSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    category: { type: String, enum: ['stickman', 'car', 'simple'], required: true, index: true },
    categoryLabel: { type: String, required: true },
    version: { type: String, default: '1.0.0' },
    desc: { type: String, default: '' },
    controls: { type: String, default: '' },
    coverUrl: { type: String, default: '' },
    sha256: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    engineConfig: { type: mongoose.Schema.Types.Mixed, default: {} },
    // Complete playable HTML5 bundle stored directly inside MongoDB!
    htmlBundle: { type: String, required: true },
    plays: { type: Number, default: 0 },
    rating: { type: Number, default: 4.8 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Game', GameSchema);
