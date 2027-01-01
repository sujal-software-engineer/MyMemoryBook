import { getTodayIstString, shiftIstDate } from "./date-utils";
import type { MemoryEntry } from "@/types/memory";

const BALCONY_TEA_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 280" fill="none">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#3A1430"/>
        <stop offset="56%" stop-color="#7C3454"/>
        <stop offset="100%" stop-color="#E07D86"/>
      </linearGradient>
    </defs>
    <rect width="360" height="280" fill="url(#sky)"/>
    <circle cx="264" cy="84" r="36" fill="#F8E1E4" fill-opacity="0.82"/>
    <path d="M0 196 L90 156 L176 184 L256 144 L360 180 L360 280 L0 280 Z" fill="#2A0D22"/>
    <rect x="0" y="212" width="360" height="68" fill="#1F0819"/>
    <rect x="88" y="192" width="36" height="24" rx="5" fill="#F8E1E4"/>
    <path d="M124 198h6a6 6 0 010 12h-6" stroke="#F8E1E4" stroke-width="3.2"/>
    <rect x="148" y="196" width="32" height="20" rx="5" fill="#FF7A93"/>
    <path d="M104 184c-2-6 4-10 2-16M162 188c-2-6 4-10 2-14" stroke="#F8E1E4" stroke-opacity="0.65" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`
)}`;

const FRIENDS_ROOFTOP_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 280" fill="none">
    <defs>
      <linearGradient id="warm" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2F5D50"/>
        <stop offset="100%" stop-color="#E59F52"/>
      </linearGradient>
    </defs>
    <rect width="360" height="280" fill="url(#warm)"/>
    <circle cx="90" cy="82" r="28" fill="#FBF7EC" fill-opacity="0.78"/>
    <path d="M0 198 Q180 164 360 202 L360 280 L0 280 Z" fill="#22312C"/>
    <circle cx="146" cy="148" r="14" fill="#FBF7EC"/>
    <circle cx="186" cy="142" r="15" fill="#FFB347"/>
    <circle cx="228" cy="150" r="14" fill="#FBF7EC"/>
    <path d="M126 198 C128 172 164 172 166 198M166 198 C168 168 206 168 208 198M208 198 C210 174 244 174 246 198" fill="#1A2622"/>
  </svg>`
)}`;

const METRO_WINDOW_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 280" fill="none">
    <defs>
      <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#CFE8EA"/>
        <stop offset="65%" stop-color="#87B8C0"/>
        <stop offset="100%" stop-color="#12343B"/>
      </linearGradient>
    </defs>
    <rect width="360" height="280" fill="url(#mist)"/>
    <circle cx="272" cy="76" r="26" fill="#E4572E" fill-opacity="0.88"/>
    <path d="M0 204 L76 168 L156 190 L246 154 L360 198 L360 280 L0 280 Z" fill="#12343B"/>
    <line x1="0" y1="226" x2="360" y2="226" stroke="#CFE8EA" stroke-opacity="0.45" stroke-width="2"/>
  </svg>`
)}`;

export function createWarmToneWavDataUrl(
  baseFreq = 261.63,
  durationSec = 4
): string {
  const sampleRate = 8000;
  const numSamples = sampleRate * durationSec;
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const envelope = Math.sin((Math.PI * t) / durationSec) * 0.16;
    const wave =
      Math.sin(2 * Math.PI * baseFreq * t) * 0.65 +
      Math.sin(2 * Math.PI * baseFreq * 1.5 * t) * 0.35;
    const sample = Math.max(-1, Math.min(1, wave * envelope));
    view.setInt16(44 + i * 2, sample * 32767, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

export function createInitialEntries(): MemoryEntry[] {
  const today = getTodayIstString();
  const yesterday = shiftIstDate(today, -1);
  const twoDaysAgo = shiftIstDate(today, -2);
  const fourDaysAgo = shiftIstDate(today, -4);
  const oneYearAgo = shiftIstDate(today, -365);

  return [
    {
      id: "tech-today-1",
      category: "tech",
      entryDate: today,
      createdAt: `${today}T16:15:00+05:30`,
      updatedAt: `${today}T16:15:00+05:30`,
      deletedAt: null,
      text: "Client state bug 3 ghante dhoondha, end mein nikla ki stale types `.next/types` mein cache ho rahe the. Lesson: build tools ke warnings ko ignore mat karo, root cause pehle padho.\n\nधीरे-धीरे समझ आ रहा है कि जल्दी करने से ज़्यादा ज़रूरी साफ़ सोचना है।",
      audio: [],
      photos: [],
      followUps: [],
    },
    {
      id: "love-today-1",
      category: "love",
      entryDate: today,
      createdAt: `${today}T20:40:00+05:30`,
      updatedAt: `${today}T20:40:00+05:30`,
      deletedAt: null,
      text: `Chai thandi ho gayi, par balcony mein baith ke baat phir bhi garam rahi. Aaj pehli baar bina kuch explain kiye unhone mera haath pakda aur bas itna kaha — "kal se phir shuru karenge."\n\nकभी-कभी सबसे सच्ची बात बिना बोले समझ आ जाती है।`,
      audio: [
        {
          id: "aud-today-1",
          url: createWarmToneWavDataUrl(261.63, 4),
          mime: "audio/wav",
          durationSec: 4,
          peaks: [
            18, 32, 48, 38, 22, 64, 82, 54, 41, 76, 92, 68, 45, 30, 56, 72, 86,
            58, 34, 24, 44, 62, 78, 95, 70, 52, 36, 48, 66, 50,
          ],
          createdAt: `${today}T20:39:00+05:30`,
        },
      ],
      photos: [
        {
          id: "pho-today-1",
          url: BALCONY_TEA_SVG,
          label: "balcony_chai.jpg",
          width: 360,
          height: 280,
        },
      ],
      followUps: [],
    },
    {
      id: "gym-yesterday-1",
      category: "gym",
      entryDate: yesterday,
      createdAt: `${yesterday}T07:50:00+05:30`,
      updatedAt: `${yesterday}T07:50:00+05:30`,
      deletedAt: null,
      text: "Subah neend nahi khuli thi, par phir bhi 20 min warm-up aur goblet squats kar liye. Left knee thoda tight laga — agle week weight badhane se pehle mobility par dhyaan dena hai.",
      audio: [],
      photos: [],
      followUps: [],
    },
    {
      id: "love-yesterday-1",
      category: "love",
      entryDate: yesterday,
      createdAt: `${yesterday}T22:15:00+05:30`,
      updatedAt: `${yesterday}T22:15:00+05:30`,
      deletedAt: null,
      text: "Chhoti si baat par dono chup ho gaye the shaam ko. Phir raat ko unhone khud pani ka glass lakar table par rakha. Ego se zyada zaroori hum dono ka sukoon hai — yeh aaj phir samajh aaya.",
      audio: [],
      photos: [],
      followUps: [
        {
          id: "fu-yest-1",
          createdAt: `${today}T09:10:00+05:30`,
          entryDate: today,
          text: "Subah uth ke dono hans rahe the us chhoti si zid par. Kitni jaldi baatein halki ho jaati hain jab intention saaf ho.",
        },
      ],
    },
    {
      id: "circle-2days-1",
      category: "circle",
      entryDate: twoDaysAgo,
      createdAt: `${twoDaysAgo}T19:45:00+05:30`,
      updatedAt: `${twoDaysAgo}T19:45:00+05:30`,
      deletedAt: null,
      text: "Chhat par sab bina kisi plan ke mil gaye. Papa ne purane gaane chalaye aur hum sabne bina kaam ki tension ke 2 ghante hans ke bitaaye. Aise hi din yaad rehte hain.\n\nघर के लोगों की हँसी सबसे बड़ी ताक़त होती है।",
      audio: [],
      photos: [
        {
          id: "pho-circle-1",
          url: FRIENDS_ROOFTOP_SVG,
          label: "chhat_shaam.jpg",
          width: 360,
          height: 280,
        },
      ],
      followUps: [],
    },
    {
      id: "wander-4days-1",
      category: "wander",
      entryDate: fourDaysAgo,
      createdAt: `${fourDaysAgo}T18:10:00+05:30`,
      updatedAt: `${fourDaysAgo}T18:10:00+05:30`,
      deletedAt: null,
      text: "Metro ki khidki se dhoop dhalte hue dekhi. Kaafi dino baad dimaag mein shor kam tha — bas yeh khayal aaya ki har cheez aaj hi solve karna zaroori nahi hai.",
      audio: [
        {
          id: "aud-wander-1",
          url: createWarmToneWavDataUrl(329.63, 3),
          mime: "audio/wav",
          durationSec: 3,
          peaks: [
            22, 40, 58, 72, 44, 30, 52, 84, 90, 62, 48, 34, 60, 74, 52, 38, 28,
            46, 68, 82, 54, 42, 32, 58, 76, 64, 46, 32, 24, 20,
          ],
          createdAt: `${fourDaysAgo}T18:08:00+05:30`,
        },
      ],
      photos: [
        {
          id: "pho-wander-1",
          url: METRO_WINDOW_SVG,
          label: "shaam_metro.jpg",
          width: 360,
          height: 280,
        },
      ],
      followUps: [],
    },
    {
      id: "love-1year-1",
      category: "love",
      entryDate: oneYearAgo,
      createdAt: `${oneYearAgo}T21:05:00+05:30`,
      updatedAt: `${oneYearAgo}T21:05:00+05:30`,
      deletedAt: null,
      usDinLabel: "1 saal pehle",
      text: "Pehli baar humne future ke baare mein darr ke bina baat ki. Tab lagta tha sab kitna uncertain hai, par aaj lagta hai saath chalne ka irada hi kaafi hota hai.",
      audio: [],
      photos: [],
      followUps: [
        {
          id: "fu-1yr-1",
          createdAt: `${today}T10:00:00+05:30`,
          entryDate: today,
          text: "Ek saal baad yeh padh ke muskaan aa gayi — jo tab mushkil lagta tha, woh aaj hamari roz ki zindagi ban chuka hai.",
        },
      ],
    },
  ];
}
