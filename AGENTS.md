# MyMemoryBook: standing rules

Read `BUILD_GUIDE.md` before doing anything. It is the source of truth.

## What this is
A private, single-user memory book, installed as a PWA on the owner's phone. The owner saves text, voice and photos in five moods and reads them back months or years later. **How it feels matters more than how many features it has.**

## Hard rules
1. Zero cost. Never add a service that charges money or asks for a payment method. Ask first before adding any new external service.
2. No streaks, scores, charts, calendar view, guilt copy or "Day logged" messages. Writing is always optional.
3. No AI features and no transcription. Voice notes stay as audio.
4. No analytics, trackers or third-party scripts.
5. Never lose what the user typed, recorded or picked. Save locally first, then sync.
6. Never log entry text, PINs, keys or signed URLs. Secrets live in `.env.local` and Vercel env vars only.
7. Every API route verifies the session itself. Do not rely on `proxy.ts` alone.
8. Each category is a different room (layout, type, texture, motion, copy), not a recolor of one card.
9. Mobile first (360–430 px), one-thumb use, respect `prefers-reduced-motion`, text contrast at least WCAG AA.
10. No default ShadCN or SaaS dashboard look.

## Way of working
- Build one phase at a time, in the order in `BUILD_GUIDE.md`.
- Before each phase, write a short plan and wait for approval.
- After each phase, run typecheck, lint and build, check it in a phone-sized browser, then stop and report.
- Use current stable package versions (Next.js 16.5.2 or later). Check official docs for APIs instead of guessing.
- TypeScript strict. Small components. No `any`.
- If something in the guide cannot work, say so and propose an option. Do not silently substitute.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
