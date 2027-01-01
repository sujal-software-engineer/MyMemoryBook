import type { CategoryKey } from "@/types/memory";

export interface RoomSurfaceTheme {
  // Audio ribbon & recorder on writing surface
  mediaCardBg: string;
  mediaCardBorder: string;
  mediaPrimaryInk: string;
  mediaMutedInk: string;
  playBtnBg: string;
  playBtnInk: string;
  waveActive: string;
  waveInactive: string;
  // Date stamp drawer
  drawerBg: string;
  drawerCardBg: string;
  drawerInk: string;
  drawerBorder: string;
  drawerBtnBg: string;
  drawerBtnInk: string;
  drawerTitle: string;
}

export const ROOM_SURFACE_THEMES: Record<CategoryKey, RoomSurfaceTheme> = {
  tech: {
    mediaCardBg: "rgba(14, 42, 71, 0.55)",
    mediaCardBorder: "rgba(127, 209, 255, 0.28)",
    mediaPrimaryInk: "#EAF2FF",
    mediaMutedInk: "rgba(234, 242, 255, 0.72)",
    playBtnBg: "#7FD1FF",
    playBtnInk: "#0E2A47",
    waveActive: "#7FD1FF",
    waveInactive: "rgba(127, 209, 255, 0.28)",
    drawerBg: "#0A1F36",
    drawerCardBg: "#143A5E",
    drawerInk: "#EAF2FF",
    drawerBorder: "rgba(127, 209, 255, 0.2)",
    drawerBtnBg: "#7FD1FF",
    drawerBtnInk: "#0E2A47",
    drawerTitle: "Drafting Date · Timestamp",
  },
  gym: {
    mediaCardBg: "rgba(28, 27, 26, 0.65)",
    mediaCardBorder: "rgba(242, 194, 0, 0.28)",
    mediaPrimaryInk: "#F2F0EA",
    mediaMutedInk: "rgba(242, 240, 234, 0.72)",
    playBtnBg: "#F2C200",
    playBtnInk: "#1C1B1A",
    waveActive: "#F2C200",
    waveInactive: "rgba(242, 240, 234, 0.26)",
    drawerBg: "#151413",
    drawerCardBg: "#2A2826",
    drawerInk: "#F2F0EA",
    drawerBorder: "rgba(242, 240, 234, 0.16)",
    drawerBtnBg: "#F2C200",
    drawerBtnInk: "#1C1B1A",
    drawerTitle: "Session Date",
  },
  love: {
    mediaCardBg: "rgba(58, 20, 48, 0.055)",
    mediaCardBorder: "rgba(58, 20, 48, 0.14)",
    mediaPrimaryInk: "#3A1430",
    mediaMutedInk: "rgba(58, 20, 48, 0.72)",
    playBtnBg: "#3A1430",
    playBtnInk: "#F8E1E4",
    waveActive: "#3A1430",
    waveInactive: "rgba(58, 20, 48, 0.28)",
    drawerBg: "#2A0E23",
    drawerCardBg: "#3A1430",
    drawerInk: "#F8E1E4",
    drawerBorder: "rgba(248, 225, 228, 0.16)",
    drawerBtnBg: "#FF7A93",
    drawerBtnInk: "#3A1430",
    drawerTitle: "Khat ki tareekh",
  },
  circle: {
    mediaCardBg: "rgba(47, 93, 80, 0.08)",
    mediaCardBorder: "rgba(34, 49, 44, 0.16)",
    mediaPrimaryInk: "#22312C",
    mediaMutedInk: "rgba(34, 49, 44, 0.72)",
    playBtnBg: "#2F5D50",
    playBtnInk: "#FBF7EC",
    waveActive: "#2F5D50",
    waveInactive: "rgba(34, 49, 44, 0.24)",
    drawerBg: "#23473D",
    drawerCardBg: "#2F5D50",
    drawerInk: "#FBF7EC",
    drawerBorder: "rgba(251, 247, 236, 0.18)",
    drawerBtnBg: "#FFB347",
    drawerBtnInk: "#22312C",
    drawerTitle: "Album ki tareekh",
  },
  wander: {
    mediaCardBg: "rgba(18, 52, 59, 0.06)",
    mediaCardBorder: "rgba(18, 52, 59, 0.16)",
    mediaPrimaryInk: "#12343B",
    mediaMutedInk: "rgba(18, 52, 59, 0.72)",
    playBtnBg: "#12343B",
    playBtnInk: "#FFFFFF",
    waveActive: "#12343B",
    waveInactive: "rgba(18, 52, 59, 0.25)",
    drawerBg: "#12343B",
    drawerCardBg: "#1A4750",
    drawerInk: "#FFFFFF",
    drawerBorder: "rgba(255, 255, 255, 0.16)",
    drawerBtnBg: "#B23F1C",
    drawerBtnInk: "#FFFFFF",
    drawerTitle: "Postmark Date",
  },
};
