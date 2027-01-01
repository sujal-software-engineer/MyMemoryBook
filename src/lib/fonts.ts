import {
  Anton,
  Baloo_2,
  Barlow,
  Cormorant_Garamond,
  Fraunces,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  IBM_Plex_Sans_Devanagari,
  Karla,
  Lora,
  Mukta,
  Tiro_Devanagari_Hindi,
} from "next/font/google";

export const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-shell-sans",
  display: "swap",
});

export const ibmPlexSansDevanagari = IBM_Plex_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-shell-devanagari",
  display: "swap",
});

export const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-display",
  display: "swap",
  preload: false,
});

export const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-gym-display",
  display: "swap",
  preload: false,
});

export const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-gym-body",
  display: "swap",
  preload: false,
});

export const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-love-display",
  display: "swap",
  preload: false,
});

export const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-love-body",
  display: "swap",
  preload: false,
});

export const tiroDevanagariHindi = Tiro_Devanagari_Hindi({
  subsets: ["devanagari", "latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-love-devanagari",
  display: "swap",
  preload: false,
});

export const baloo2 = Baloo_2({
  subsets: ["devanagari", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-circle-display",
  display: "swap",
  preload: false,
});

export const mukta = Mukta({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-circle-body",
  display: "swap",
  preload: false,
});

export const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-wander-display",
  display: "swap",
  preload: false,
});

export const karla = Karla({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-wander-body",
  display: "swap",
  preload: false,
});

export const fontVariables = [
  ibmPlexSans.variable,
  ibmPlexSansDevanagari.variable,
  ibmPlexMono.variable,
  anton.variable,
  barlow.variable,
  cormorantGaramond.variable,
  lora.variable,
  tiroDevanagariHindi.variable,
  baloo2.variable,
  mukta.variable,
  fraunces.variable,
  karla.variable,
].join(" ");
