# BHARAT APEX GT — 3D PBR Racing (Vite + Three.js ES Modules)

একটি মডিউলার **Three.js + Vite** 3D রেসিং প্রজেক্ট যেটিতে ৬টি রিয়েল-টাইম গ্রাফিক্স ফিচার সরাসরি কোডে যুক্ত করা আছে।

## যুক্ত করা ৬টি গ্রাফিক্স ফিচার
1. **PBR Materials (`MeshPhysicalMaterial`)** — Clearcoat কার পেইন্ট (`Metallic` / `Matte` / `Chrome`), প্রসিডুরাল কার্বন-ফাইবার উইভ, ভেজা অ্যাসফল্ট `map` + `roughnessMap` (প্যাডল/জলের রিফ্লেকশন) + `bumpMap`।
2. **Soft Shadows (`PCFSoftShadowMap`)** — `shadow.radius = 4` সহ সফট শ্যাডো ম্যাপ যা গাড়ি ও ট্র্যাকের সাথে সাথে ফলো করে।
3. **HDRI Lighting (`RGBELoader` + `PMREMGenerator`)** — `/public/assets/env/*.hdr` ফাইল পেলে অটোমেটিক রিয়েল HDRI লোড করে; ফাইল না থাকলেও প্রসিডুরাল স্টুডিও-সফটবক্স HDRI ফলব্যাক হিসেবে কাজ করে।
4. **Planar Reflection (`Reflector`)** — ট্রান্সলুসেন্ট ভেজা অ্যাসফল্টের নিচে রিয়েল-টাইম প্ল্যানার মিরর লেয়ার (`three/examples/jsm/objects/Reflector.js`) যা আকাশ, বিল্ডিং, নিয়ন ও স্ট্রিটলাইট রিফ্লেক্ট করে।
5. **Volumetric Fog (`FogExp2` + Light Shafts)** — লোকেশন অনুযায়ী এক্সপোনেনশিয়াল ফগ এবং স্ট্রিটলাইট/হেডলাইটে অ্যাডিটিভ ভলিউমেট্রিক আলোর কোন।
6. **Color Grading (`EffectComposer`)** — `ACESFilmicToneMapping` + `UnrealBloomPass` + কাস্টম `ColorGradingShader` (কন্ট্রাস্ট, স্যাচুরেশন, স্প্লিট-টোন ওয়ার্ম/কুল, সিনেমা ভিগনেট)।

## কীভাবে চালাবেন (PC / Local)
```bash
npm install
npm run dev
```
প্রোডাকশন বিল্ড বানাতে:
```bash
npm run build
npm run preview
```

## Vercel-এ ডিপ্লয় করার নিয়ম
1. এই ফোল্ডারটি GitHub-এ পুশ করুন।
2. Vercel-এ Import Project করুন — `vercel.json` আগে থেকেই দেওয়া আছে (`npm run build`, output: `dist`)।

## আরও রিয়েলিস্টিক করতে চাইলে (Optional Assets)
গেমটি এখনই কোনো এক্সটার্নাল ফাইল ছাড়াই চলবে। তবে **Sketchfab** বা **Poly Haven** থেকে ফ্রি ফাইল এনে নিচের ফোল্ডারে রাখলেই গেমটি অটোমেটিক সেগুলো লোড করবে:
- **৩ডি গাড়ির মডেল (`.glb`):** `public/assets/models/player_car.glb`
  - উৎস: [Sketchfab](https://sketchfab.com) (search: *supercar glb downloadable*)
- **রিয়েল HDRI স্কাই (`.hdr`):**
  - `public/assets/env/delhi.hdr`
  - `public/assets/env/mumbai.hdr`
  - `public/assets/env/buddh.hdr`
  - `public/assets/env/tokyo.hdr`
  - উৎস: [Poly Haven HDRIs](https://polyhaven.com/hdris)
- **২K/৪K ভেজা রাস্তার টেক্সচার (ঐচ্ছিক):** `public/assets/textures/`
  - উৎস: [Poly Haven Textures](https://polyhaven.com/textures)

## কন্ট্রোল
- **PC:** `W/↑` Accelerate, `S/↓` Brake, `A/D` বা `←/→` Steer, `Space` Nitro, `C` Camera Switch
- **Mobile:** স্ক্রিনের নিচে টাচ বাটন + ফোন কাত করলে Gyro Steering + উপরে `AR: OFF` বাটন চাপলে রিয়ার ক্যামেরা AR ওভারলে।
