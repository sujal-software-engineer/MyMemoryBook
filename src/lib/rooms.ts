import type { CategoryKey } from "@/types/memory";

export interface RoomMeta {
  key: CategoryKey;
  name: string;
  shortName: string;
  objectLabel: string;
  prompt: string;
  bg: string;
  surface: string;
  ink: string;
  chromeInk: string;
  accent: string;
  btnBg: string;
  btnInk: string;
  implemented: boolean;
}

export const ROOMS: Record<CategoryKey, RoomMeta> = {
  tech: {
    key: "tech",
    name: "Tech & Work",
    shortName: "Tech",
    objectLabel: "Blueprint",
    prompt: "Aaj kya naya seekha?",
    bg: "#0E2A47",
    surface: "#143A5E",
    ink: "#EAF2FF",
    chromeInk: "#EAF2FF",
    accent: "#7FD1FF",
    btnBg: "#7FD1FF",
    btnInk: "#0E2A47",
    implemented: true,
  },
  gym: {
    key: "gym",
    name: "Body",
    shortName: "Body",
    objectLabel: "Chalk",
    prompt: "Aaj body ne kya kiya?",
    bg: "#1C1B1A",
    surface: "#2A2826",
    ink: "#F2F0EA",
    chromeInk: "#F2F0EA",
    accent: "#F2C200",
    btnBg: "#F2C200",
    btnInk: "#1C1B1A",
    implemented: true,
  },
  love: {
    key: "love",
    name: "Partner",
    shortName: "Partner",
    objectLabel: "Dusk Letter",
    prompt: "Aaj unhone kya kaha?",
    bg: "#3A1430",
    surface: "#F8E1E4",
    ink: "#3A1430",
    chromeInk: "#F8E1E4",
    accent: "#FF7A93",
    btnBg: "#FF7A93",
    btnInk: "#3A1430",
    implemented: true,
  },
  circle: {
    key: "circle",
    name: "Friends & Family",
    shortName: "Circle",
    objectLabel: "Album",
    prompt: "Aaj apno ke saath kya hua?",
    bg: "#2F5D50",
    surface: "#FBF7EC",
    ink: "#22312C",
    chromeInk: "#FBF7EC",
    accent: "#FFB347",
    btnBg: "#FFB347",
    btnInk: "#22312C",
    implemented: true,
  },
  wander: {
    key: "wander",
    name: "Travel & Mind",
    shortName: "Wander",
    objectLabel: "Postcard",
    prompt: "Raaste mein, ya mann mein, kya chala?",
    bg: "#CFE8EA",
    surface: "#FFFFFF",
    ink: "#12343B",
    chromeInk: "#12343B",
    accent: "#E4572E",
    btnBg: "#B23F1C",
    btnInk: "#FFFFFF",
    implemented: true,
  },
};

export const ROOM_ORDER: CategoryKey[] = [
  "tech",
  "gym",
  "love",
  "circle",
  "wander",
];
