# 🚀 Wild West Draw — Deployment README

This document is intended for the **ops/infrastructure team** and covers every external dependency, environment variable, third-party integration, and runtime requirement needed to deploy and run this application.

---

## 1. Technology Stack Summary

| Layer | Technology | Version |
|---|---|---|
| Runtime | Node.js | ≥ 18.x (ESM support required) |
| Package Manager | npm | ≥ 9.x |
| Frontend Bundler | Vite | ^5.0.1 |
| 3D Rendering | Three.js | ^0.160.0 |
| WebSocket Server | Socket.io (server) | ^4.7.2 |
| WebSocket Client | Socket.io (client) | ^4.7.2 |
| HTTP Server | Express | ^4.18.2 |
| Dev Tooling | concurrently | ^8.2.2 |

---

## 2. Environment Variables

Only **one** environment variable is required:

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `3030` | The TCP port the Express/Socket.io server binds to. Set this if your hosting platform assigns a dynamic port (e.g., Railway, Render, Heroku). |

### Example `.env` (create this file in the project root if needed)
```env
PORT=3030
```

> **Note:** There is no `.env` file in the repo. If your platform requires one, create it. The server reads `process.env.PORT` directly — no `dotenv` package is needed.

---

## 3. Third-Party External Services

These are **runtime** dependencies that the application calls at client-side. No API keys are required, but **outbound internet access from the browser** must be available to the end user.

### 3.1 YouTube IFrame Player API

| Property | Value |
|---|---|
| URL | `https://www.youtube.com/iframe_api` |
| Type | Client-side JavaScript API (injected via `<script>` tag) |
| API Key Required | ❌ No |
| Used For | Streaming background music and sound effects |

The app creates **three hidden YouTube players** at runtime:

| Player | YouTube Video ID | Purpose |
|---|---|---|
| Background Music | `FvzYMyeTdQc` | Ambient western soundtrack (loops continuously) |
| Gong Sound | `-6qZ9A6GFik` | "Draw!" signal sound at start of each duel |
| Gunshot Sound | `lGNwnstqAO4` | Gunshot SFX on player action |

> ⚠️ **Important:** This dependency requires the **end user's browser** to have access to `youtube.com`. The game will still load if YouTube is blocked, but all three audio cues (music, gong, gunshot) will be silently absent.

> ⚠️ **No API quota or billing is involved.** The YouTube IFrame API is free and unauthenticated. However, YouTube's Terms of Service apply to playback usage.

---

### 3.2 Google Fonts

| Property | Value |
|---|---|
| URL | `https://fonts.googleapis.com` / `https://fonts.gstatic.com` |
| Type | CSS stylesheet loaded in `<head>` |
| API Key Required | ❌ No |
| Fonts Used | `Rye` (western display font), `Outfit` (UI body font, weights 300/400/600/800) |

> If Google Fonts is blocked (e.g., in China), the UI will fall back to the browser's default serif/sans-serif fonts. Functionality is unaffected.

---

## 4. Backend Services & Databases

| Service | Used | Notes |
|---|---|---|
| Database | ❌ None | All game state is held in-memory in `rooms {}` on the Node.js server. State is lost on restart — this is by design (no persistence needed). |
| Cache (Redis, etc.) | ❌ None | Not used. |
| Auth Service | ❌ None | No login, no sessions, no cookies. |
| Email / SMS | ❌ None | Not used. |
| CDN | ❌ None | Static assets are served directly by Express from `dist/`. |
| External Database | ❌ None | — |

---

## 5. Self-Hosted Static Assets

These files must be present on the server at deploy time:

| Asset | Location in Repo | Served At | Notes |
|---|---|---|---|
| Church Bell MP3 | `dist/universfield-single-church-bell-156463.mp3` | `/dist/universfield-single-church-bell-156463.mp3` | Played during the cinematic intro at 8.5s and 11s. Loaded via HTML5 `<Audio>` API. |
| Compiled JS Bundle | `dist/assets/index-*.js` | `/assets/index-*.js` | Vite production build output. |
| Compiled CSS | `dist/assets/index-*.css` | `/assets/index-*.css` | Vite production build output. |
| Main HTML | `dist/index.html` | `/` | Vite production build output. |

> ⚠️ The MP3 file is **not** built by Vite — it was manually placed in `dist/`. Ensure it is included when deploying the `dist/` directory. If you run `npm run build`, Vite will wipe and regenerate `dist/`, so you must re-copy the MP3 afterwards:
> ```bash
> npm run build && cp universfield-single-church-bell-156463.mp3 dist/
> ```

---

## 6. Network & Port Requirements

| Port | Protocol | Direction | Purpose |
|---|---|---|---|
| `3030` (default, or `$PORT`) | TCP (HTTP + WebSocket) | Inbound | Express HTTP server + Socket.io WebSocket upgrades |

- Socket.io uses **long-polling** as a fallback and upgrades to **WebSocket** automatically.
- Ensure your load balancer / reverse proxy (e.g., nginx, Caddy) supports **WebSocket upgrades** (`Connection: Upgrade` / `Upgrade: websocket` headers must pass through).
- If using **sticky sessions** on a multi-instance deployment, note that in-memory room state is **not shared across instances**. This app is designed to run as a **single instance**. Horizontal scaling requires adding a shared state layer (e.g., Redis adapter for Socket.io) — not currently implemented.

---

## 7. CORS Configuration

The server currently has CORS set to allow all origins:

```js
// server.js line 13–16
cors: {
  origin: '*',
  methods: ['GET', 'POST']
}
```

> **Recommendation for production:** Restrict `origin` to your actual deployment domain (e.g., `https://your-domain.com`) to prevent unauthorized WebSocket connections.

---

## 8. Build & Start Commands

```bash
# 1. Install dependencies
npm install

# 2. Build the frontend (outputs to dist/)
npm run build

# 3. ⚠️ Re-copy the MP3 after building (Vite wipes dist/ on build)
cp universfield-single-church-bell-156463.mp3 dist/

# 4. Start production server
npm start
# → Server listens on http://0.0.0.0:$PORT (default 3030)
```

---

## 9. Deployment Platform Notes

### Render / Railway / Fly.io / Heroku
- Set the `PORT` env variable to the platform-assigned port (most platforms inject this automatically).
- **Build command:** `npm run build && cp universfield-single-church-bell-156463.mp3 dist/`
- **Start command:** `npm start`

### Vercel / Netlify
> ⚠️ **Not directly compatible.** These platforms are designed for static sites or serverless functions. This app requires a **persistent Node.js WebSocket server** (Socket.io). You would need to split the frontend (`dist/`) and backend (`server.js`) into separate deployments (e.g., Netlify for static + Railway for the WebSocket server), and update the socket client URL in `src/network/socket.js` accordingly.

### VPS / Docker
- Expose port `3030` (or your chosen `PORT`).
- Ensure Node.js ≥ 18 is installed.
- A reverse proxy (nginx/Caddy) is recommended in front of the Node server for TLS termination and WebSocket pass-through.

---

## 10. Checklist for Ops Team

- [ ] Node.js ≥ 18 available in the build/runtime environment
- [ ] `PORT` env variable set (if platform assigns a dynamic port)
- [ ] Build command set to: `npm run build && cp universfield-single-church-bell-156463.mp3 dist/`
- [ ] Start command set to: `npm start`
- [ ] Inbound TCP port open and accessible
- [ ] Reverse proxy configured with WebSocket upgrade support (if applicable)
- [ ] End-user browsers can reach `youtube.com` and `fonts.googleapis.com`
- [ ] No API keys, secrets, or credentials required 🎉
