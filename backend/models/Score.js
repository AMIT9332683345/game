const mongoose = require('mongoose');

const ScoreSchema = new mongoose.Schema(
  {
    gameSlug: { type: String, required: true, index: true },
    playerName: { type: String, required: true, maxlength: 24, default: 'Guest' },
    score: { type: Number, required: true, index: true },
    hardwareTier: { type: String, enum: ['low', 'medium', 'high', 'ultra'], default: 'high' }
  },
  { timestamps: true }
);

ScoreSchema.index({ gameSlug: 1, score: -1 });
module.exports = mongoose.model('Score', ScoreSchema);
