import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3030;

// Serve static assets in production
app.use(express.static(path.join(__dirname, 'dist')));

// Keep track of active rooms
// Room structure:
// rooms[token] = {
//   players: [{ id, nickname, ready, ping, score, shotTime, fouled }],
//   state: 'lobby' | 'countdown' | 'draw' | 'resolution',
//   round: 1,
//   scores: { [id]: 0 },
//   drawTime: null,
//   countdownTimer: null
// }
const rooms = {};

// Helper: Generate a unique 6-character room token (e.g., DES-309)
function generateRoomToken() {
  const prefixes = ['DES', 'COW', 'LAW', 'GUN', 'OUT', 'DUST', 'WEST', 'SHER'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(100 + Math.random() * 900);
  const token = `${prefix}-${num}`;
  
  if (rooms[token]) {
    return generateRoomToken();
  }
  return token;
}

// Helper: Measure ping for a player
function startPingCheck(socket, playerObj) {
  let lastPingTime = Date.now();
  
  const interval = setInterval(() => {
    if (!socket.connected) {
      clearInterval(interval);
      return;
    }
    lastPingTime = Date.now();
    socket.emit('ping-check');
  }, 3000);

  socket.on('pong-check', () => {
    const rtt = Date.now() - lastPingTime;
    playerObj.ping = rtt / 2; // single-trip latency
  });

  return interval;
}

io.on('connection', (socket) => {
  let currentRoomToken = null;
  let playerInfo = {
    id: socket.id,
    nickname: 'Cowboy',
    ready: false,
    ping: 50, // default estimate
    score: 0,
    shotTime: null,
    fouled: false
  };

  // Create room
  socket.on('create-room', (nickname) => {
    playerInfo.nickname = nickname || 'Host Cowboy';
    const token = generateRoomToken();
    currentRoomToken = token;

    rooms[token] = {
      players: [playerInfo],
      state: 'lobby',
      round: 1,
      scores: {},
      drawTime: null,
      countdownTimer: null
    };

    socket.join(token);
    socket.emit('room-created', { token, players: rooms[token].players });
    socket.pingInterval = startPingCheck(socket, playerInfo);
  });

  // Join room
  socket.on('join-room', ({ token, nickname }) => {
    const uppercaseToken = token.trim().toUpperCase();
    const room = rooms[uppercaseToken];

    if (!room) {
      socket.emit('join-error', 'Room not found. Check the token and try again.');
      return;
    }

    if (room.players.length >= 2) {
      socket.emit('join-error', 'Room is full. Max 2 players allowed.');
      return;
    }

    playerInfo.nickname = nickname || 'Guest Cowboy';
    currentRoomToken = uppercaseToken;
    room.players.push(playerInfo);
    
    socket.join(uppercaseToken);
    io.to(uppercaseToken).emit('room-updated', { players: room.players });
    socket.pingInterval = startPingCheck(socket, playerInfo);
  });

  // Ready status
  socket.on('set-ready', (isReady) => {
    if (!currentRoomToken) return;
    const room = rooms[currentRoomToken];
    if (!room) return;

    const player = room.players.find(p => p.id === socket.id);
    if (player) {
      player.ready = isReady;
    }

    io.to(currentRoomToken).emit('room-updated', { players: room.players });

    // Check if both players are connected and ready to start
    if (room.players.length === 2 && room.players.every(p => p.ready)) {
      startMatchCountdown(currentRoomToken);
    }
  });

  // Shoot trigger
  socket.on('shoot', (reactionTime) => {
    if (!currentRoomToken) return;
    const room = rooms[currentRoomToken];
    if (!room) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player || player.shotTime !== null || player.fouled) return;

    // Ignore early shot if server is in countdown state or if reactionTime is negative
    // This enforces that the shooting can only start after the gong has played locally.
    if (room.state === 'countdown') {
      return;
    }

    if (room.state === 'draw') {
      if (reactionTime === undefined || reactionTime === null) {
        // Fallback for compatibility
        const latency = player.ping || 0;
        reactionTime = Date.now() - room.drawTime - latency;
      }

      if (reactionTime < 0) {
        return; // Ignore early shots before local gong played
      }

      player.shotTime = Math.max(0, reactionTime);
      io.to(currentRoomToken).emit('player-shot-logged', { playerId: player.id });
      checkRoundResolution(currentRoomToken);
    }
  });

  // Disconnection
  socket.on('disconnect', () => {
    if (socket.pingInterval) {
      clearInterval(socket.pingInterval);
    }

    if (currentRoomToken && rooms[currentRoomToken]) {
      const room = rooms[currentRoomToken];
      // Remove player
      room.players = room.players.filter(p => p.id !== socket.id);

      if (room.countdownTimer) {
        clearInterval(room.countdownTimer);
      }

      if (room.players.length === 0) {
        // Delete empty room
        delete rooms[currentRoomToken];
      } else {
        // Reset remaining player status and notify
        room.players.forEach(p => {
          p.ready = false;
          p.shotTime = null;
          p.fouled = false;
        });
        room.state = 'lobby';
        io.to(currentRoomToken).emit('opponent-disconnected');
        io.to(currentRoomToken).emit('room-updated', { players: room.players });
      }
    }
  });
});

// Start the synchronized 5, 4, 3, 2, 1, 0 countdown
function startMatchCountdown(token) {
  const room = rooms[token];
  if (!room) return;

  room.state = 'countdown';
  room.players.forEach(p => {
    p.shotTime = null;
    p.fouled = false;
  });

  let count = 5;
  io.to(token).emit('countdown-start');

  // Trigger ticks
  room.countdownTimer = setInterval(() => {
    if (count > 1) {
      count--;
      io.to(token).emit('countdown-tick', count);
    } else {
      clearInterval(room.countdownTimer);
      room.countdownTimer = null;
      io.to(token).emit('countdown-tick', 0); // Clear countdown number 1 from screens
      
      // Random draw delay between 2 and 15 seconds
      const randomDelay = 2000 + Math.random() * 13000;
      room.countdownTimer = setTimeout(() => {
        triggerDrawSignal(token);
      }, randomDelay);
    }
  }, 1000);
}

// Trigger the DRAW command
function triggerDrawSignal(token) {
  const room = rooms[token];
  if (!room) return;

  room.state = 'draw';
  room.drawTime = Date.now();
  io.to(token).emit('draw-signal');

  // Safety auto-resolve if no one shoots within 5 seconds
  room.countdownTimer = setTimeout(() => {
    if (room.state === 'draw') {
      resolveRoundDueToTimeout(token);
    }
  }, 5000);
}

// Resolve if one or both players foul, or if they shot correctly
function checkRoundResolution(token) {
  const room = rooms[token];
  if (!room) return;

  const activePlayers = room.players;
  const fouledPlayers = activePlayers.filter(p => p.fouled);
  const shotPlayers = activePlayers.filter(p => p.shotTime !== null);

  const anyoneShot = shotPlayers.length >= 1;
  const anyoneFouled = fouledPlayers.length >= 1;

  if (anyoneShot || anyoneFouled) {
    if (room.countdownTimer) {
      clearTimeout(room.countdownTimer);
      room.countdownTimer = null;
    }
    
    // Grace period of 120ms to allow simultaneous high-ping packets to arrive
    if (shotPlayers.length === 1 && fouledPlayers.length === 0) {
      if (room.resolveTimeout) return;
      room.resolveTimeout = setTimeout(() => {
        room.resolveTimeout = null;
        resolveRound(token);
      }, 120);
    } else {
      if (room.resolveTimeout) {
        clearTimeout(room.resolveTimeout);
        room.resolveTimeout = null;
      }
      resolveRound(token);
    }
  }
}

// Resolve match when timeout occurs
function resolveRoundDueToTimeout(token) {
  const room = rooms[token];
  if (!room) return;
  
  // Mark anyone who didn't shoot as timed out
  room.players.forEach(p => {
    if (p.shotTime === null && !p.fouled) {
      p.shotTime = 999999;
    }
  });
  resolveRound(token);
}

// Choose winner and calculate statistics
function resolveRound(token) {
  const room = rooms[token];
  if (!room) return;

  room.state = 'resolution';
  const [p1, p2] = room.players;

  let winnerId = null;
  let loserId = null;
  let reason = '';

  if (p1.fouled && p2.fouled) {
    reason = 'Double Foul! Both cowboys shot too early and missed.';
  } else if (p1.fouled) {
    winnerId = p2.id;
    loserId = p1.id;
    reason = `${p1.nickname} fouled by shooting early! ${p2.nickname} takes them down.`;
  } else if (p2.fouled) {
    winnerId = p1.id;
    loserId = p2.id;
    reason = `${p2.nickname} fouled by shooting early! ${p1.nickname} takes them down.`;
  } else {
    // Both shot validly or one timed out: treat null as very large penalty
    const t1 = p1.shotTime !== null ? p1.shotTime : 999999;
    const t2 = p2.shotTime !== null ? p2.shotTime : 999999;

    if (t1 < t2) {
      winnerId = p1.id;
      loserId = p2.id;
      reason = `${p1.nickname} shot in ${p1.shotTime.toFixed(0)}ms!`;
    } else if (t2 < t1) {
      winnerId = p2.id;
      loserId = p1.id;
      reason = `${p2.nickname} shot in ${p2.shotTime.toFixed(0)}ms!`;
    } else {
      reason = 'Perfect Draw! Both shot at the exact same millisecond.';
    }
  }

  // Increment score
  if (winnerId) {
    const winner = room.players.find(p => p.id === winnerId);
    winner.score++;
  }

  // Check match end (Best of 3 rounds, first to 2 wins)
  let matchWinnerId = null;
  const isMatchOver = room.players.some(p => p.score >= 2);

  if (isMatchOver) {
    const matchWinner = room.players.find(p => p.score >= 2);
    matchWinnerId = matchWinner.id;
  }

  io.to(token).emit('round-resolved', {
    round: room.round,
    winnerId,
    loserId,
    reason,
    players: room.players.map(p => ({
      id: p.id,
      nickname: p.nickname,
      score: p.score,
      shotTime: p.shotTime,
      fouled: p.fouled
    })),
    matchWinnerId
  });

  // Increment round count
  room.round++;
  
  // Reset ready state for next round / rematch
  room.players.forEach(p => {
    p.ready = false;
  });
}

// Start Server
server.listen(PORT, () => {
  console.log(`Socket.io + Express Server running on port ${PORT}`);
});
