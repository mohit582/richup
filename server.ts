import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocketServer } from 'ws';
import { BOARD_MAPS } from './src/game/board.ts';
import type { BoardMapId } from './src/game/types.ts';
import { roomManager } from './src/server/roomManager.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());

  // REST API endpoints
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: roomManager.getRoomCount() });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: roomManager.listPublicRooms() });
  });

  app.post('/api/rooms', (req, res) => {
    const body = (req.body ?? {}) as {
      boardMap?: string;
      privateRoom?: boolean;
      hostName?: string;
      maxPlayers?: number;
      sessionToken?: string;
    };
    const boardMap: BoardMapId =
      body.boardMap && body.boardMap in BOARD_MAPS
        ? (body.boardMap as BoardMapId)
        : 'Classic';

    const { roomCode } = roomManager.createRoom({
      boardMap,
      privateRoom: Boolean(body.privateRoom),
      hostName: typeof body.hostName === 'string' ? body.hostName : 'Player',
      maxPlayers: Number(body.maxPlayers) || 4,
      sessionToken: typeof body.sessionToken === 'string' ? body.sessionToken : undefined,
    });
    res.status(201).json({ roomCode });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let joinedRoomCode: string | null = null;
    let joinedClient: ReturnType<typeof roomManager.joinClient> | null = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          roomCode?: string;
          sessionToken?: string;
          playerName?: string;
          preferredColor?: string;
          boardMap?: BoardMapId;
          privateRoom?: boolean;
          action?: string;
          payload?: Record<string, unknown>;
        };

        if (msg.type === 'room:join') {
          if (joinedRoomCode && joinedClient) {
            roomManager.disconnectClient(joinedRoomCode, joinedClient);
          }
          const code = String(msg.roomCode || 'py8ve');
          const sessionToken = String(msg.sessionToken || `anon_${Date.now()}`);
          joinedRoomCode = code.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 12) || 'py8ve';
          joinedClient = roomManager.joinClient(ws, {
            roomCode: joinedRoomCode,
            sessionToken,
            playerName: msg.playerName,
            preferredColor: msg.preferredColor,
            boardMap: msg.boardMap,
            privateRoom: msg.privateRoom,
          });
          return;
        }

        if (msg.type === 'room:leave' && joinedRoomCode && joinedClient) {
          roomManager.leaveRoomExplicit(joinedRoomCode, joinedClient);
          joinedRoomCode = null;
          joinedClient = null;
          return;
        }

        if (msg.type === 'game:action' && joinedRoomCode && joinedClient && msg.action) {
          roomManager.handleAction(joinedRoomCode, joinedClient, msg.action, msg.payload ?? {});
        }
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: 'room:error',
            message: err instanceof Error ? err.message : 'Invalid message',
          }),
        );
      }
    });

    ws.on('close', () => {
      if (joinedRoomCode && joinedClient) {
        roomManager.disconnectClient(joinedRoomCode, joinedClient);
      }
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/ws')) {
        return next();
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        let html = fs.readFileSync(indexPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Richup server listening on http://localhost:${PORT}`);
  });
}

startServer();
