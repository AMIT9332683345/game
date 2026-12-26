require('dotenv').config();
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Game = require('./models/Game');

// Reads the unified realistic HTML5 portal bundle as seed payload per game slug
const portalPath = path.join(__dirname, '../frontend/index.html');
const fallbackHtml = fs.existsSync(portalPath) ? fs.readFileSync(portalPath, 'utf8') : '<html><body>Game Bundle</body></html>';

const GAMES = [
  { slug: 'shadow-blade', title: 'Shadow Blade: Rooftop Duel', category: 'stickman', categoryLabel: 'Stickman Combat', version: '2.4.0', desc: 'Rain-soaked rooftop katana duel with spark physics, slow-mo clashes & reactive AI.', controls: 'A/D Move • W Jump • J Slash • K Heavy • S Block • Shift Dash', rating: 4.9, plays: 14280 },
  { slug: 'apex-parkour', title: 'Apex Parkour: Night Run', category: 'stickman', categoryLabel: 'Stickman Runner', version: '2.1.3', desc: 'Leap misty industrial skyscrapers, slide under steel beams & shatter glass skylights.', controls: 'W/Space Jump (x2) • S Slide • Shift Dash', rating: 4.8, plays: 11850 },
  { slug: 'ironbow-sniper', title: 'Ironbow: Tactical Sniper', category: 'stickman', categoryLabel: 'Stickman Ballistics', version: '1.9.5', desc: 'Dusk canyon bridge archery with real gravity drop, wind drift & headshot slow-mo.', controls: 'Drag mouse/touch backwards to aim & release', rating: 4.8, plays: 9640 },
  { slug: 'nocturne-highway', title: 'Nocturne Highway: Drift GT', category: 'car', categoryLabel: 'Car Highway Racer', version: '3.0.1', desc: 'Rain-slicked midnight highway supercar dodging traffic with xenon cones & nitro.', controls: 'A/D Steer • W Gas • S Brake • Space Nitro', rating: 4.9, plays: 19320 },
  { slug: 'apex-drift', title: 'Apex Drift Circuit', category: 'car', categoryLabel: 'Car Drift Track', version: '2.2.0', desc: 'Floodlit night tarmac circuit with slip-angle drift physics & persistent skidmarks.', controls: 'W/S Throttle/Brake • A/D Steer • Space Handbrake', rating: 4.7, plays: 8710 },
  { slug: 'obsidian-breakout', title: 'Obsidian Breakout', category: 'simple', categoryLabel: 'Classic Physics', version: '1.6.2', desc: 'Brushed gunmetal & tempered glass brick-breaker with energy trails & shatter FX.', controls: 'Mouse/Touch or A/D to move paddle', rating: 4.7, plays: 7420 },
  { slug: 'chrono-stack', title: 'Chrono Stack: Steel Tower', category: 'simple', categoryLabel: 'Reflex Precision', version: '1.4.0', desc: 'Minimalist titanium tower stacker ascending into deep stratosphere.', controls: 'Click/Tap or Space to drop slab', rating: 4.6, plays: 6890 }
];

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  for (const g of GAMES) {
    const bundle = fallbackHtml;
    const sha256 = crypto.createHash('sha256').update(g.slug + ':' + g.version + ':' + bundle.length).digest('hex');
    await Game.findOneAndUpdate(
      { slug: g.slug },
      {
        ...g,
        sha256,
        sizeBytes: Buffer.byteLength(bundle, 'utf8'),
        htmlBundle: bundle,
        engineConfig: { adaptiveDpr: true, targetFps: 60, cacheStrategy: 'indexeddb-first' }
      },
      { upsert: true, new: true }
    );
    console.log(`Seeded: ${g.slug} (${sha256.slice(0, 12)}…)`);
  }
  await mongoose.disconnect();
  console.log('Seed complete!');
}

run().catch((e) => { console.error(e); process.exit(1); });
