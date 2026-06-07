# 🏜️ Wild West Draw (Three.js WebGL Cowboy Duel)

Welcome to **Wild West Draw**, a 3D Spaghetti Western cowboy duel game. The game features beautiful voxel aesthetics, sunset atmospheric fog, synthetic sound effects, continuous YouTube-streamed background music, and a high-fidelity synchronized multiplayer matchmaking system.

---

## 🎮 Game Architecture

The application is structured as a real-time client-server architecture:

```mermaid
graph TD
    A[Vite Client] <-->|Socket.io| B[Node/Express Server]
    A -->|Three.js Renderer| C[3D WebGL Canvas]
    A -->|YouTube API| D[Audio Loop & Gong]
```

1. **Backend Server (`server.js`)**:
   - Manages synchronized room tokens (e.g. `DES-102`) for multiplayer.
   - Authoritative countdown and draw delay coordinator (random delay between 2-15 seconds).
   - Resolves rounds based on latency-compensated reaction times sent by clients.
2. **Frontend Engine (`src/main.js` & `src/engine/*`)**:
   - Renders a procedurally generated old-west town street with sunset lighting, Exp2 fog, and floating dust particle systems.
   - Generates and animates hierarchical voxel cowboy characters.
   - Synthesizes audio effects (whip cracks, gunshots, church bells) via Web Audio API.
   - Hooks into the YouTube Iframe API for background music and the gong sound cue.

---

## 📂 Codebase Structure

- **[server.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/server.js)**: The server application. Contains the matchmaking system, the room/player state machines, ping/latency checks, and round resolution calculations.
- **[index.html](file:///Users/yatharthgupta/Desktop/Frontier_Town/index.html)**: The HTML structural shell. Features SEO optimization, JSON-LD structured data metadata schemas, and absolute canvas overlay panels for the UI screens.
- **[src/main.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/main.js)**: Main game loop, camera interpolation, user keyboard hooks, YouTube audio controls, and single-player game flow.
- **[src/style.css](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/style.css)**: Sleek Western paper/parchment styled styling sheets for overlays, text bounces, HUD overlays, and responsive design styles.
- **[src/network/socket.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/network/socket.js)**: Front-end Socket.io manager class wrapping incoming network event listeners and outgoing shoot/ready state signaling.
- **[src/engine/Cowboy.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/engine/Cowboy.js)**: Generates voxel cowboy models from structured groups of boxes. Controls individual cowboy animations: `idle`, `walking`, `spin`, `drawAndShoot`, `die`, and `triggerJam`.
- **[src/engine/Environment.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/engine/Environment.js)**: Generates environment geometry (mountains, cacti, modular storefront buildings) and updates the floating dust particle systems.
- **[vite.config.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/vite.config.js)**: Vite dev server configuration and WebSocket API proxy maps.

---

## ⏱️ Synchronization & Duel Timing Mechanics

To ensure the game is completely fair under network latency and YouTube buffer variables:
1. The server enters `draw` state after a random suspense duration and emits `draw-signal`.
2. Upon receiving `draw-signal`, clients invoke `gongPlayer.playVideo()`.
3. Due to YouTube's streaming buffering, the gong audio starts playing with a variable delay.
4. When the YouTube player triggers `YT.PlayerState.PLAYING`, the client sets `gameState = 'DRAW'` and records `localDrawTime = Date.now()`. This guarantees the timer starts **only after the audio actually triggers on the player's screen**.
5. When a player presses **Spacebar**:
   - If they press spacebar early (while the countdown is ticking or while the gong is buffering), the client sends a `reactionTime = -1`. The server registers this as a **foul** (early shot), causing the gun to jam and handing an instant round victory to the opponent.
   - If they shoot after the gong starts playing, the client sends the exact reaction time `Date.now() - localDrawTime`. The server compares these times to declare the winner.

---

## 🚀 Running & Developing

### 1. Installation
Install project dependencies:
```bash
npm install
```

### 2. Run the Development Server
Launch both client and server concurrently:
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`

### 3. Production Build
Compile and bundle optimized static assets:
```bash
npm run build
```
The server will automatically host these static assets from the `dist` directory in production.

---

## ✏️ How to Customize and Extend

- **Adjust Bot AI**: Open `src/main.js` and modify reaction times inside [triggerBotReaction()](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/main.js#L601-L624) to make AI bots faster or slower.
- **Change Background Music**: Change the `videoId` parameter inside the `YT.Player` declaration in [main.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/main.js#L20).
- **Edit 3D Models**: Voxel layouts are built dynamically from Three.js meshes. Check [src/engine/Cowboy.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/engine/Cowboy.js) to alter cowboy designs or [src/engine/Environment.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/engine/Environment.js) to change the layout of the Western town.
