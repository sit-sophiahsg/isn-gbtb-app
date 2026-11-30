# Postcards from Singapore

A passport-style website for the Gardens by the Bay Flower Dome student event (Christmas Train Show, 2026). Students log in with their student ID, collect 5 stamps with photos and reflections, make a postcard to send home, and draw a flower that represents them.

**Phone-only:** there is no server or database. Each student's passport, stamp photos and flower are saved in their own phone's browser (IndexedDB), so they survive a page refresh or closing the tab. Nothing is uploaded and organisers can't see anyone's entries.

| Page | What it does |
|---|---|
| `/` | Log in with student ID, first name and home country, then the passport and 5 stamps |
| `/postcard` | Unlocked after all 5 stamps. **Send postcard** and **Save image** |
| `/plant` | Draw a flower, name it and say what it means. Then **Send flower** and **Save image** |

**Save image** opens the phone's share sheet with just the picture, so on iPhone students tap **Save Image** to put it in Photos. On computers, or phones that can't share files, it downloads a PNG instead.

## Things students should know

- Use **the same phone and the same browser** all day. A different phone, a different browser, or a private/incognito tab starts an empty passport.
- Logging out and back in on the same phone, with the same student ID and first name, brings the passport back.
- **Save the postcard and flower images before leaving.** iPhones can clear a website's saved data if it isn't opened for a few weeks, and clearing browser data deletes it straight away.

## Changing the event details

Edit [`src/lib/event.ts`](src/lib/event.ts), then commit. Vercel redeploys by itself.

- `eventDate` (year-month-day) is printed on the passport and the postcard postmark.
- `seasonalTitle`, `seasonalStampText` and `seasonalPrompt` set the fifth (seasonal) stamp. The default text is in [`src/lib/stamps.ts`](src/lib/stamps.ts).

## Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **Add New… → Project**, find **isn-gbtb-app** and click **Import**.
3. Vercel detects **Vite**. Leave the build settings alone. No environment variables are needed.
4. Click **Deploy**. After about a minute you get an address such as `https://isn-gbtb-app.vercel.app`.
5. Make a QR code for that address (in desktop Chrome: right-click the page → **Create QR code**). Test the printed QR with a couple of phones.

`vercel.json` sends every route to `index.html`, so links like `/postcard` work after a refresh.

**Before the event**, do a full rehearsal on the live site on both an iPhone and an Android phone: log in, collect all 5 stamps, make a postcard, plant a flower, and try **Send** and **Save image** on both.

## For developers

Requires [Node.js](https://nodejs.org) 20+.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server, reachable from phones on the same Wi-Fi (`Network:` address) |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |

**How it fits together:** a React + Vite single-page app, hosted as static files. [`src/lib/store.ts`](src/lib/store.ts) keeps everything in IndexedDB, keyed by student ID. [`src/state/session.tsx`](src/state/session.tsx) loads it into the app. Postcard and flower images are drawn on a canvas in [`src/lib/postcard.ts`](src/lib/postcard.ts) and [`src/lib/flowerCard.ts`](src/lib/flowerCard.ts). Send and Save live in [`src/lib/share.ts`](src/lib/share.ts).

Note: camera capture and the share sheet need HTTPS on phones. The Vercel address has HTTPS; the `npm run dev` Wi-Fi address is plain HTTP, so Send may not appear there.
