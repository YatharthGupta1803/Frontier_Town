# 🏜️ Wild West Draw (Three.js WebGL Cowboy Duel)

Welcome to **Wild West Draw**, an immersive, high-fidelity 3D Spaghetti Western cowboy duel game. The game features beautiful voxel aesthetics, sunset atmospheric fog, real-time online multiplayer, modular single-player AI, custom Web Audio synth effects, and a newly integrated cinematic intro cutscene.

---

## 🎮 Game Architecture

The application is structured using a real-time client-server architecture designed for low-latency synchronization and visual consistency:

```mermaid
graph TD
    A[Vite Frontend Client] <-->|Socket.io| B[Node/Express Signaling Server]
    A -->|Three.js Engine| C[3D WebGL Canvas]
    A -->|Cinematic Director| E[Intro Cutscene Timeline]
    A -->|Web Audio API & HTML5 Audio| D[SFX & MP3 Playback]
    A -->|YouTube Player API| F[Ambient Music Loop]
```

### 1. Backend Signaling Server (`server.js`)
* **Room Management**: Manages synchronized lobby rooms via random 6-character tokens (e.g., `DES-105`).
* **Game Coordinator**: Emits authoritative countdown signals and coordinates random draw delays (2 to 15 seconds) to build Spaghetti Western suspense.
* **Latency Compensation & Resolution**: Receives client reaction times, determines round results, enforces fouls (early draws), and calculates match outcomes (Best of 3 rounds).
* **Port Mapping**: Binds by default to port **`3030`** to prevent collisions with other local development servers (e.g., standard projects running on port `3000`).

### 2. Frontend client (`src/`)
* **WebGL Renderer**: Built using Three.js. Handles a procedurally generated old-west town street with sunset lighting, Exp2 fog, and floating voxel dust particle systems.
* **Voxel Cowboy Models**: Procedurally constructed box groups featuring individual animations: `idle`, `walking`, `spin`, `drawAndShoot`, `die`, and `triggerJam`.
* **Cinematic Intro Director**: Handles camera paths, title sequences, skip actions, and synchronized audio-visual cues on page load.
* **Hybrid Sound Engine**: Combines YouTube Player API (for ambient soundtrack streams) with native Web Audio API oscillators/filters (for dry fires, gunshots, whip cracks) and HTML5 Audio (for loading and playing the high-quality church bell MP3).

---

## 📂 Codebase Structure

* **[server.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/server.js)**: Node.js server. Hosts WebSocket signalling listeners, tracks room states, and handles player connections.
* **[index.html](file:///Users/yatharthgupta/Desktop/Frontier_Town/index.html)**: Main HTML document featuring meta schemas, SEO indexing tags, absolute UI screen overlays (Landing Screen, Main Menu, Lobby, Instructions, HUD, and Game Over).
* **[cutscene/IntroCutscene.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/cutscene/IntroCutscene.js)**: *New* cinematic cutscene manager. Directs the timeline (0 to 16 seconds) of camera tracks, titles, and sound events when players enter town.
* **[src/main.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/main.js)**: Main entry point. Handles Three.js setups, rendering loops, input listeners (Spacebar), YouTube ready triggers, background music controls, and screen state logic.
* **[src/style.css](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/style.css)**: Vanilla CSS design system. Styling for the double-border Western parchment panels, widescreen cinematic letterboxes, pulsing text animations, and responsive layouts.
* **[src/network/socket.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/network/socket.js)**: Frontend socket.io wrapper. Detects port constraints and automatically routes connections directly to the server on port `3030` if Vite is running locally. Handles message queueing to prevent race conditions during socket instantiation.
* **[src/engine/Cowboy.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/engine/Cowboy.js)**: Modular voxel cowboy mesh construction and states (`idle`, `walking`, `shooting`, `dead`).
* **[src/engine/Environment.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/engine/Environment.js)**: Voxel town models, layout arrays, desert flora, and background dust animations.

---

## 🎬 Cinematic Intro & Audio Compliance

Browsers restrict audio context and sound autoplay until a direct user gesture occurs. To ensure sound effects play successfully without silent errors:
1. **Landing Placard**: The game boots onto a `"WILD WEST DRAW"` start placard with an **"ENTER TOWN"** button. The camera lazily orbits the voxel town in the background.
2. **Audio Wake-Up**: Clicking **"ENTER TOWN"** runs `initAudio()` which instantiates the Web Audio context, automatically calling `audioCtx.resume()` if it was initialized in a suspended state.
3. **Cutscene Playback**: The director takes over the camera, slides in widescreen letterbox bars, and executes an 18-second cinematic timeline:
   * **0s - 4s**: Slow orbital rotation showing town titles.
   * **4s - 8s**: Dramatic close-ups of each cowboy.
   * **8s - 13s**: High bird's-eye panning. Synchronized high-quality MP3 **Church Bell** tolls play at `8.5s` and `11s`.
   * **13s - 16s**: Face-off perspective accompanied by a synthesised **Whip Crack** sound at `13.5s`.
   * **16s**: Cinematic bars slide away, music starts playing, and the main menu is revealed.
   * *A **Skip Cutscene** button is available throughout playback to allow immediate access to the menu.*

---

## ⏱️ Synchronization & Duel Timing Mechanics

To ensure duels remain 100% fair regardless of network latency:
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
* **Frontend Client (Vite)**: `http://localhost:5173`
* **Backend Signaling Server (Node)**: `http://localhost:3030` (automatically mapped by the socket client)

### 3. Production Build
Compile and bundle optimized static assets:
```bash
npm run build
```
The server will automatically host these static assets from the `dist` directory when running `npm start`.

---

## ✏️ How to Customize and Extend

* **Adjust Bot AI**: Open `src/main.js` and modify reaction times inside [triggerBotReaction()](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/main.js#L601-L624) to make AI bots faster or slower.
* **Change Background Music**: Change the `videoId` parameter inside the `YT.Player` declaration in [main.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/main.js#L20).
* **Edit 3D Models**: Voxel layouts are built dynamically from Three.js meshes. Check [src/engine/Cowboy.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/engine/Cowboy.js) to alter cowboy designs or [src/engine/Environment.js](file:///Users/yatharthgupta/Desktop/Frontier_Town/src/engine/Environment.js) to change the layout of the Western town.
