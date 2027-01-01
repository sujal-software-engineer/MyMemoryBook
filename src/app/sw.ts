import { defaultCache } from "@serwist/turbopack/worker";
import { NetworkOnly, type PrecacheEntry, type RuntimeCaching, Serwist } from "serwist";

declare global {
  interface Window {
    __SW_MANIFEST?: (PrecacheEntry | string)[];
  }
}

const EXCLUDED_CACHE_NAMES = new Set([
  "apis",
  "cross-origin",
  "static-audio-assets",
  "static-video-assets",
  "next-image",
]);

function getRuleCacheName(rule: RuntimeCaching): string | undefined {
  const handler = rule.handler as { cacheName?: string };
  return handler?.cacheName;
}

const safeDefaultCache: RuntimeCaching[] = defaultCache.filter((rule) => {
  const name = getRuleCacheName(rule);
  return !name || !EXCLUDED_CACHE_NAMES.has(name);
});

const runtimeCaching: RuntimeCaching[] =
  process.env.NODE_ENV !== "production"
    ? safeDefaultCache
    : [
        // Never cache API routes, cross-origin/signed media URLs, or audio/video files
        {
          matcher: ({ url: { pathname } }) => pathname.startsWith("/api/"),
          handler: new NetworkOnly(),
        },
        {
          matcher: ({ sameOrigin }) => !sameOrigin,
          handler: new NetworkOnly(),
        },
        {
          matcher: /\/_next\/image\?url=.+$/i,
          handler: new NetworkOnly(),
        },
        {
          matcher: /\.(?:mp3|wav|ogg|m4a|aac|webm|mp4)$/i,
          handler: new NetworkOnly(),
        },
        ...safeDefaultCache,
      ];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching,
});

serwist.addEventListeners();
