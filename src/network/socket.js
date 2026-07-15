import { io } from 'socket.io-client';

export class NetworkManager {
  constructor(gameCallbacks) {
    this.socket = null;
    this.callbacks = gameCallbacks; // Object mapping event names to game engine functions
    this.token = null;
    this.latency = 0;
  }

  connect() {
    let connectUrl = window.location.origin;
    
    // In local development (Vite running on port 5173), connect directly to the express backend on port 3030
    if (window.location.port === '5173') {
      connectUrl = `${window.location.protocol}//${window.location.hostname}:3030`;
    }

    this.socket = io(connectUrl, {
      autoConnect: true,
      reconnection: true
    });

    this.setupListeners();
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  setupListeners() {
    if (!this.socket) return;

    // Handle connection
    this.socket.on('connect', () => {
      console.log('Connected to signaling server with ID:', this.socket.id);
    });

    // Ping check for latency estimation
    this.socket.on('ping-check', () => {
      this.socket.emit('pong-check');
    });

    // Room created (Host)
    this.socket.on('room-created', ({ token, players }) => {
      this.token = token;
      if (this.callbacks.onRoomCreated) {
        this.callbacks.onRoomCreated(token, players);
      }
    });

    // Room updated (Player joins / changes ready state)
    this.socket.on('room-updated', ({ players }) => {
      if (this.callbacks.onRoomUpdated) {
        this.callbacks.onRoomUpdated(players);
      }
    });

    // Error joining
    this.socket.on('join-error', (msg) => {
      if (this.callbacks.onJoinError) {
        this.callbacks.onJoinError(msg);
      }
    });

    // Match countdown starts
    this.socket.on('countdown-start', () => {
      if (this.callbacks.onCountdownStart) {
        this.callbacks.onCountdownStart();
      }
    });

    // Countdown tick
    this.socket.on('countdown-tick', (count) => {
      if (this.callbacks.onCountdownTick) {
        this.callbacks.onCountdownTick(count);
      }
    });

    // Draw signal
    this.socket.on('draw-signal', () => {
      if (this.callbacks.onDrawSignal) {
        this.callbacks.onDrawSignal();
      }
    });

    // Player shot logged
    this.socket.on('player-shot-logged', ({ playerId }) => {
      if (this.callbacks.onPlayerShotLogged) {
        this.callbacks.onPlayerShotLogged(playerId);
      }
    });

    // Player fouled
    this.socket.on('player-fouled', ({ playerId, nickname }) => {
      if (this.callbacks.onPlayerFouled) {
        this.callbacks.onPlayerFouled(playerId, nickname);
      }
    });

    // Round resolved
    this.socket.on('round-resolved', (data) => {
      if (this.callbacks.onRoundResolved) {
        this.callbacks.onRoundResolved(data);
      }
    });

    // Opponent disconnected
    this.socket.on('opponent-disconnected', () => {
      if (this.callbacks.onOpponentDisconnected) {
        this.callbacks.onOpponentDisconnected();
      }
    });
  }

  // Outbound events
  createRoom(nickname) {
    if (this.socket) {
      if (this.socket.connected) {
        this.socket.emit('create-room', nickname);
      } else {
        this.socket.once('connect', () => {
          this.socket.emit('create-room', nickname);
        });
      }
    }
  }

  joinRoom(token, nickname) {
    if (this.socket) {
      if (this.socket.connected) {
        this.socket.emit('join-room', { token, nickname });
      } else {
        this.socket.once('connect', () => {
          this.socket.emit('join-room', { token, nickname });
        });
      }
    }
  }

  setReady(isReady) {
    if (this.socket) {
      this.socket.emit('set-ready', isReady);
    }
  }

  shoot(reactionTime) {
    if (this.socket) {
      this.socket.emit('shoot', reactionTime);
    }
  }

  getPlayerId() {
    return this.socket ? this.socket.id : null;
  }
}
