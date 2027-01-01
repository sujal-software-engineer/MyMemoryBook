# MyMemoryBook: build guide

## 1. The product

MyMemoryBook is a private place to save memories by mood. A year later you read them back and see how you have grown: your situations, your understanding, your bad phases, your love, your thinking.

One user (the owner). Personal, non-commercial. Budget ₹0. Feel comes first, then safety of the data, then features.

The owner writes and speaks in Hinglish (Latin script, sometimes Devanagari). UI copy is warm, simple Hinglish.

## 2. Requirements

### Categories (fixed five)
| Key | Name | For |
|---|---|---|
| `tech` | Tech & Work | learnings, meetings, mistakes, business |
| `gym` | Body | gym, food, injuries, health habits |
| `love` | Partner & Best Friend | talks, fights, things learned |
| `circle` | Friends & Family | moments, jokes, tensions |
| `wander` | Travel & Mind | commute, people met, stress, peace |

### Must have
- Text of any length, voice notes, photos. Any mix in one entry.
- Zero, one or many entries per day in any category.
- Quick Add from anywhere, any time.
- Check-in flow for around 9–9:30 PM: one category per screen, Skip on each, empty screens are skipped silently. Nothing is stored for a skip.
- Edit any time. Add a follow-up to an old entry ("Baad mein...").
- Backdate an entry.
- Auto-save drafts, including audio while still recording.
- Scrolling feed where each entry looks like its category. Small filter button (category, date range).
- App lock: PIN, plus fingerprint/face.
- Delete with a 30-day trash.
- Export everything as a ZIP (JSON, readable HTML, media files).

### Small additions that serve the "after a year" goal
- **Us din:** when entries exist from 1 month, 6 months or 1 year ago, one quiet card at the top of the feed opens them. No notification, no scoring.
- **Aaj main kya sochta hoon:** a follow-up on an old entry, shown beside the original with its own date. This is where growth becomes visible.

### Not in version 1
Charts, streaks, calendar, AI, transcription, custom categories, sharing, multiple users, video, native app.

## 3. Design direction

The one memorable idea: **five rooms, five objects.** Each category is a physical thing you write on, and in the feed each entry still looks like that thing. Scrolling back should feel like going through a box of your own life.

| | Tech & Work | Body | Partner | Friends & Family | Travel & Mind |
|---|---|---|---|---|---|
| Object | engineer's blueprint | chalk on a gym floor | a letter at dusk | a printed photo in an album | a postcard |
| Background | `#0E2A47` | `#1C1B1A` | `#3A1430` | `#2F5D50` | `#CFE8EA` |
| Writing surface | `#143A5E` | `#2A2826` | `#F8E1E4` | `#FBF7EC` | `#FFFFFF` |
| Ink on surface | `#EAF2FF` | `#F2F0EA` | `#3A1430` | `#22312C` | `#12343B` |
| Accent | `#7FD1FF` | `#F2C200` | `#FF7A93` | `#FFB347` | `#E4572E` |
| Display font | IBM Plex Mono | Anton | Cormorant Garamond | Baloo 2 | Fraunces |
| Body font | IBM Plex Sans | Barlow | Lora | Mukta | Karla |
| Texture | fine grid | chalk dust, rubber speckle | paper grain | tape corners, white print border | stamp and postmark with the date |
| Motion on save | lines draw in, card snaps to grid | heavy drop with a short shake | letter folds and seals | print slides into the album | postcard flips and gets stamped |
| Prompt | "Aaj kya naya seekha?" | "Aaj body ne kya kiya?" | "Aaj unhone kya kaha?" | "Aaj apno ke saath kya hua?" | "Raaste mein, ya mann mein, kya chala?" |

Add Devanagari fallbacks (IBM Plex Sans Devanagari, Mukta, Tiro Devanagari Hindi) so Hindi text never drops to a system font.

**Contrast and room chrome rules:**
- `--room-chrome-ink` for anything on the outer room background: `tech` `#EAF2FF`, `gym` `#F2F0EA`, `love` `#F8E1E4`, `circle` `#FBF7EC`, `wander` `#12343B`.
- Accent colors are for buttons, marks and large shapes; body text uses the ink color. Never use accent colors as text on light paper (`love`, `circle`, `wander`).
- Use dark ink (`#0E2A47`, `#1C1B1A`, `#3A1430`, `#22312C`) on `tech`, `gym`, `love` and `circle` accent buttons.
- For `wander` buttons use `#B23F1C` with `#FFFFFF` text, and keep `#E4572E` for stamps and large shapes.
- Never use emoji as icons. Never use default browser audio players, file inputs or date pickers.

### Screens
1. **Lock:** dark neutral (`#17161C`), PIN pad, fingerprint button. No content behind it.
2. **Home / feed:** time-based Hinglish greeting, filter and settings in a quiet top bar; after 9 PM show a soft check-in card at the top, before that a small button; five category doors in a fixed bottom thumb dock; then entries newest first, grouped by date. Home stays neutral (`#17161C`, ink `#EDEBF2`, `IBM Plex Sans` + `IBM Plex Sans Devanagari`) so the objects stand out.
3. **Writing room:** full screen. Prompt, borderless text area, bottom bar with mic, photo, date, save. The keyboard must not cover the bar (use `visualViewport`).
4. **Check-in:** the five writing rooms in a swipeable sequence with Skip and "Bas, ho gaya".
5. **Entry view:** full text, audio player, photos, follow-ups, edit.
6. **Settings:** lock, export, trash, storage used.

### Motion and touch
- Tapping a door expands it into the room (shared layout transition). The background, type and texture arrive together, in about 350–450 ms.
- Spring physics for things that move, a plain fade for color.
- Short vibration on record start/stop and save where `navigator.vibrate` exists (not on iPhone).
- With reduced motion on, replace everything with a quick cross-fade.
- Animate only `transform` and `opacity`. Test on a real mid-range phone.

### Voice and photos
- Recording screen shows a live waveform drawn on canvas from the Web Audio `AnalyserNode`, styled per room. Save about 60 peaks per note so the feed can draw it without downloading audio.
- Player: play/pause, scrub, duration, speed 1x/1.5x/2x.
- Photos render as prints, taped or framed to suit the room. Tap to view full screen.

## 4. Stack

| Need | Choice |
|---|---|
| App | Next.js (App Router), React, TypeScript strict |
| Styling | Tailwind CSS v4, CSS variables under `[data-room="..."]` |
| Animation | `motion` (the new name of Framer Motion) |
| Sheets and primitives | `vaul`, Radix primitives where needed, fully restyled |
| Icons, toasts | `lucide-react`, `sonner` |
| Fonts | `next/font/google` |
| Local drafts and offline queue | `dexie` (IndexedDB) |
| PWA | `serwist` with `@serwist/turbopack` |
| Database | MongoDB Atlas M0 (free, about 512 MB), official `mongodb` driver |
| Validation | `zod` |
| Files | **Backblaze B2**, private bucket, S3 API via `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` |
| Lock | `@simplewebauthn/server` and `/browser`, `@node-rs/argon2`, `jose` |
| Images | `browser-image-compression` |
| Export | `fflate` |
| Hosting | Vercel Hobby |

**Why B2 and not Cloudflare R2:** R2 asks for a card or PayPal even for its free tier, and overage is billed to it. B2 gives 10 GB free with private buckets and no card at signup.

**Why PWA and not React Native:** free install, one codebase, fastest iteration on look and feel. The trade-off: recording may stop if the screen locks or the app goes to the background.

**Space estimate:** voice at 32 kbps is about 14 MB per hour, so 10 GB holds roughly 690 hours of audio if nothing else is stored. Photos resized to about 400 KB are about 25,000 per 10 GB.

## 5. Architecture

```
Phone (PWA)
  UI -> Dexie (drafts, outbox) -> sync
                                   |-> Vercel API routes -> MongoDB Atlas
                                   |-> presigned URL -----> Backblaze B2
```

Media goes straight from phone to B2 with a presigned URL, because Vercel limits a function's request body to 4.5 MB.

### Data model (`entries`)
```ts
{
  _id: string,            // UUID made on the phone, so retries do not duplicate
  category: 'tech'|'gym'|'love'|'circle'|'wander',
  entryDate: string,      // 'YYYY-MM-DD' in Asia/Kolkata, user can change
  createdAt: Date, updatedAt: Date, deletedAt: Date|null,
  text: { iv, tag, data } | null,   // AES-256-GCM
  media: [{ id, kind: 'audio'|'image', key, mime, size, durationSec?, peaks?, width?, height? }],
  followUps: [{ id, createdAt, text, media }]
}
```
Index: `{ deletedAt: 1, entryDate: -1, createdAt: -1 }` and one with `category` first. Cursor pagination for the feed.

### API
- `POST /api/auth/*` (PIN, passkey register and verify, logout)
- `GET/POST /api/entries`, `GET/PATCH/DELETE /api/entries/:id`
- `POST /api/entries/:id/followups`
- `POST /api/media/upload-url`, `GET /api/media/:id/url`
- `GET /api/export` returns the manifest; the phone builds the ZIP

### Drafts and offline
- Write the text draft to Dexie about 500 ms after typing stops.
- `MediaRecorder` with a 3–5 s timeslice; store each chunk as it arrives. On reopen, offer to recover an unfinished recording.
- Pick the mime type with `MediaRecorder.isTypeSupported` (WebM/Opus or MP4/AAC, depending on the phone). Set `audioBitsPerSecond: 32000`.
- Hold a screen wake lock while recording.
- Save goes to the outbox first. The card appears at once with a small "sync ho raha hai" mark. Delete local media only after the server confirms.
- Call `navigator.storage.persist()`.

## 6. Security
- PIN of at least 6 digits. Store only an argon2 hash in an env var.
- Rate limit PIN attempts using a MongoDB collection (for example, 5 tries then a 15-minute lock).
- After PIN login, allow registering a passkey (fingerprint/face). PIN stays as fallback.
- Session: signed `HttpOnly`, `Secure`, `SameSite=Strict` cookie. Re-lock after 2 minutes in the background. Cover the screen on `visibilitychange`.
- Encrypt entry and follow-up text on the server with AES-256-GCM. The key lives only in env vars. **The owner must keep a copy of this key offline: if it is lost, the text is unreadable.**
- B2 bucket private. Presigned URLs expire in 5–10 minutes. Server chooses object keys and checks type and size.
- Strip photo EXIF (location) before upload.
- Service worker must never cache `/api/*` or media URLs.
- Strict security headers and CSP.

This protects against a leaked database. It is not end-to-end encryption: someone who controls the Vercel account could read entries, and photos and audio are not encrypted by the app. Turn on two-factor login for GitHub, Vercel, MongoDB and Backblaze.

## 7. Free-tier facts to design around
- MongoDB M0 has no automatic backups, and can pause after long inactivity. Export is therefore part of version 1. Remind gently in Settings if the last export is over a month old.
- B2 free downloads are limited (about three times what you store per month). Cache media on the phone after first play.
- B2 needs CORS rules on the bucket for browser `PUT` and `GET` from the app's domain.
- With recent AWS SDK versions, set `requestChecksumCalculation` and `responseChecksumValidation` to `"WHEN_REQUIRED"` for B2.

## 8. Build phases

**Phase 1: feel, with fake data.** Tokens, fonts, lock screen mock (demo PIN `123456` and fingerprint button), home/feed with filter sheet, "Us din" preview, entry view, light settings, writing rooms, check-in flow, transitions. No backend. Build the rooms incrementally:
1. Two static mockups of the Partner (`love`) writing screen for design selection.
2. Complete the chosen Partner room first (door transition, writing, voice recording, save animation, feed card, entry view) and test on the owner's phone.
3. Build the remaining four rooms after approval.
*Done when the owner likes using it on the phone. Do not continue before that.*

**Phase 2: capture (+ PWA installability).** Text drafts, audio recording and player, photos (resized & EXIF-stripped), Dexie storage, edit, backdate, follow-ups, plus web manifest, app icons and Serwist service worker so the app installs on mobile now. *Done when closing the app mid-recording loses at most a few seconds.*

**Phase 3: cloud.** MongoDB, B2 uploads, outbox sync, encryption. *Done when an entry made in airplane mode syncs once, without duplicates, after reconnecting.*

**Phase 4: lock.** PIN, rate limit, passkey, auto-lock, headers. *Done when every API route returns 401 without a session.*

Do not put real memories into a deployed version before Phase 4 is finished.

**Phase 5: deploy.** Vercel deployment, production origin/CORS/CSP verification, and offline shell checks on the deployed HTTPS domain. *Done when it installs and opens full screen, and the shell loads offline.*

**Phase 6: keep it safe.** Export ZIP, trash, "Us din", storage meter. *Done when an export opens and is readable without the app.*

### Reminder
Version 1: a daily phone alarm at 9:30 PM. Later, optionally: Web Push, triggered by a free scheduler. Vercel Hobby cron runs only once a day and its timing is not exact.

## 9. Environment variables
```
MONGODB_URI=
B2_ENDPOINT=
B2_REGION=
B2_BUCKET=
B2_KEY_ID=
B2_APPLICATION_KEY=
PIN_HASH=
SESSION_SECRET=
TEXT_ENCRYPTION_KEY=      # 32 random bytes, base64. Keep an offline copy.
APP_ORIGIN=
RP_ID=
```