# ShadowForge Arcade — Vercel + Render + MongoDB Atlas

Realistic HTML5 game portal featuring **7 games** (3 Stickman, 2 Car Racing, 2 Simple HTML5), **IndexedDB + Service Worker browser caching**, and **Adaptive PC Performance Scaling** (auto-tunes DPR, particles, shadows, reflections & FPS).

## Deployment Steps (বাংলা গাইড)

### ১. MongoDB Atlas সেটআপ
1. [MongoDB Atlas](https://www.mongodb.com/atlas) এ ফ্রি ক্লাস্টার তৈরি করুন।
2. **Network Access** এ `0.0.0.0/0` অ্যাড করুন যাতে Render কানেক্ট করতে পারে।
3. **Database Access** এ ইউজার তৈরি করে আপনার `MONGODB_URI` কপি করুন।

### ২. Render এ Backend API হোস্ট করা
1. `backend/` ফোল্ডারটি GitHub রিপোজিটরিতে পুশ করুন।
2. [Render](https://render.com) এ নতুন **Web Service** তৈরি করুন (Root directory: `backend`).
3. Build command: `npm install` | Start command: `npm start`
4. Environment Variables যোগ করুন:
   - `MONGODB_URI` = আপনার MongoDB Atlas কানেকশন স্ট্রিং
   - `CORS_ORIGIN` = আপনার Vercel সাইটের URL (যেমন `https://shadowforge.vercel.app`)
5. ডেটাবেসে সব ৭টি গেম আপলোড করতে একবার রান করুন:
   ```bash
   npm run seed
   ```

### ৩. Vercel এ Frontend হোস্ট করা
1. `frontend/` ফোল্ডারটি [Vercel](https://vercel.com) এ ডিপ্লয় করুন।
2. `frontend/api.js` ফাইলে `window.SHADOWFORGE_API_URL` আপনার Render URL দিয়ে আপডেট করুন।
3. ব্যস! প্রথমবার কোনো ইউজার **Play** বাটনে ক্লিক করলে গেমটি MongoDB/Render থেকে একবার ডাউনলোড হয়ে ব্রাউজারের **IndexedDB** ও **Service Worker** এ ক্যাশ হয়ে থাকবে। পরের বার থেকে ইন্টারনেট ছাড়াই বা ইনস্ট্যান্ট ব্রাউজারে চলবে!

## Adaptive PC Quality Modes
- `AUTO` — `hardwareConcurrency` (CPU), `deviceMemory` (RAM), WebGL GPU renderer ও লাইভ FPS মনিটর করে অটোমেটিক `LOW / MED / HIGH / ULTRA` সেট করে।
- প্লেয়ার স্ক্রিনের উপরের বাটনে ক্লিক করে যেকোনো সময় ম্যানুয়ালিও কোয়ালিটি বদলানো যাবে।
