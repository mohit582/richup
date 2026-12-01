import crypto from 'node:crypto';
import type { WebSocket } from 'ws';
import { getBoardConfig } from '../game/board.ts';
import {
  evaluateBotTradeOffer,
  resolveBotDebt,
  runBotAuctionTurn,
  runBotManagement,
  shouldBotBuyProperty,
} from '../game/bot.ts';
import {
  acceptTradeOffer,
  addBotPlayer,
  addChatMessage,
  buildHouse,
  buyPendingProperty,
  createInitialGameState,
  createTradeOffer,
  declineTradeOffer,
  declareBankruptcy,
  endTurn,
  getCurrentPlayer,
  getPlayerById,
  joinHumanPlayer,
  kickPlayer,
  leaveHumanPlayer,
  mortgageProperty,
  passAuction,
  payPrisonFine,
  placeAuctionBid,
  removeBotPlayer,
  resolvePendingDebt,
  rollDiceAndMove,
  sellHouse,
  setPlayerConnected,
  spinLuckyWheel,
  startGame,
  startOrSkipAuction,
  syncLobbyBots,
  unmortgageProperty,
  updatePlayerAppearance,
  updateRules,
  usePrisonCard,
} from '../game/engine.ts';
import type { BoardMapId, GameRules, GameState, PublicRoomSummary } from '../game/types.ts';

interface ConnectedClient {
  ws: WebSocket;
  sessionToken: string;
  playerId: string;
}

interface ServerRoom {
  code: string;
  state: GameState;
  version: number;
  creatorSessionToken?: string;
  sessions: Map<string, string>; // sessionToken -> playerId
  kickedSessions: Set<string>;
  clients: Set<ConnectedClient>;
  botTimer: ReturnType<typeof setTimeout> | null;
  cleanupTimer: ReturnType<typeof setTimeout> | null;
  lastActivityAt: number;
}

export function generateRoomCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function sanitizeRoomCode(raw: string): string {
  const clean = raw.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 12);
  return clean || generateRoomCode();
}

export class RoomManager {
  private rooms = new Map<string, ServerRoom>();

  getRoomCount(): number {
    return this.rooms.size;
  }

  listPublicRooms(): PublicRoomSummary[] {
    const list: PublicRoomSummary[] = [];
    for (const room of this.rooms.values()) {
      if (room.state.rules.privateRoom) continue;
      if (room.state.status === 'gameover') continue;
      const host = room.state.players.find((p) => p.isHost) ?? room.state.players[0];
      list.push({
        roomCode: room.code,
        boardMap: room.state.rules.boardMap,
        hostName: host?.name ?? 'Host',
        playerCount: room.state.players.length,
        maxPlayers: room.state.rules.maxPlayers,
        humanCount: room.state.players.filter((p) => !p.isBot && p.connected !== false).length,
        status: room.state.status,
      });
    }
    return list.sort((a, b) => b.humanCount - a.humanCount);
  }

  createRoom(options: {
    roomCode?: string;
    sessionToken?: string;
    hostName?: string;
    boardMap?: BoardMapId;
    privateRoom?: boolean;
    maxPlayers?: number;
  }): { roomCode: string; state: GameState } {
    let code = options.roomCode ? sanitizeRoomCode(options.roomCode) : generateRoomCode();
    while (!options.roomCode && this.rooms.has(code)) {
      code = generateRoomCode();
    }
    const existing = this.rooms.get(code);
    if (existing) {
      return { roomCode: code, state: existing.state };
    }

    const hostId = `p_${crypto.randomBytes(4).toString('hex')}`;
    const boardMap: BoardMapId = options.boardMap ?? 'Classic';
    const board = getBoardConfig(boardMap);
    const rulesPatch: Partial<GameRules> = {
      boardMap,
      startingCash: board.defaultStartingCash,
      privateRoom: Boolean(options.privateRoom),
      maxPlayers: Math.max(2, Math.min(8, Number(options.maxPlayers) || 4)),
    };
    const state = createInitialGameState(code, options.hostName ?? '', rulesPatch, hostId);
    const room: ServerRoom = {
      code,
      state,
      version: 1,
      creatorSessionToken: options.sessionToken,
      sessions: new Map(),
      kickedSessions: new Set(),
      clients: new Set(),
      botTimer: null,
      cleanupTimer: null,
      lastActivityAt: Date.now(),
    };
    if (options.sessionToken) {
      room.sessions.set(options.sessionToken, hostId);
    }
    this.rooms.set(code, room);
    this.scheduleEmptyCleanup(room);
    return { roomCode: code, state };
  }

  joinClient(
    ws: WebSocket,
    params: {
      roomCode: string;
      sessionToken: string;
      playerName?: string;
      preferredColor?: string;
      boardMap?: BoardMapId;
      privateRoom?: boolean;
    },
  ): ConnectedClient {
    const code = sanitizeRoomCode(params.roomCode);
    let room = this.rooms.get(code);

    if (!room) {
      this.createRoom({
        roomCode: code,
        sessionToken: params.sessionToken,
        hostName: params.playerName ?? '',
        boardMap: params.boardMap,
        privateRoom: params.privateRoom,
      });
      room = this.rooms.get(code)!;
    }

    if (room.kickedSessions.has(params.sessionToken)) {
      if (ws.readyState === 1) {
        ws.send(
          JSON.stringify({
            type: 'room:kicked',
            roomCode: room.code,
            message: 'You were removed from this room by the host.',
          }),
        );
        ws.close(4003, 'Kicked by host');
      }
      return {
        ws,
        sessionToken: params.sessionToken,
        playerId: `kicked_${Date.now()}`,
      };
    }

    if (room.cleanupTimer) {
      clearTimeout(room.cleanupTimer);
      room.cleanupTimer = null;
    }

    let playerId = room.sessions.get(params.sessionToken);
    if (!playerId) {
      playerId = `p_${crypto.randomBytes(4).toString('hex')}`;
      room.sessions.set(params.sessionToken, playerId);
    }

    const existingPlayer = getPlayerById(room.state, playerId);
    if (existingPlayer) {
      room.state = setPlayerConnected(room.state, playerId, true);
      const customName = params.playerName?.trim() ?? '';
      if (
        customName &&
        customName.toLowerCase() !== 'player' &&
        customName !== existingPlayer.name &&
        room.state.status === 'lobby'
      ) {
        room.state = updatePlayerAppearance(
          room.state,
          playerId,
          customName,
          existingPlayer.color,
        );
      }
    } else if (room.state.status === 'lobby') {
      room.state = joinHumanPlayer(
        room.state,
        playerId,
        params.playerName ?? '',
        params.preferredColor,
      );
      if (!getPlayerById(room.state, playerId)) {
        // Room was completely full of humans; assign spectator id
        playerId = `spec_${crypto.randomBytes(3).toString('hex')}`;
      }
    } else {
      // Joined mid-game as spectator
      playerId = `spec_${crypto.randomBytes(3).toString('hex')}`;
    }

    // Remove any stale socket for same sessionToken
    for (const old of [...room.clients]) {
      if (old.sessionToken === params.sessionToken) {
        room.clients.delete(old);
      }
    }

    const client: ConnectedClient = {
      ws,
      sessionToken: params.sessionToken,
      playerId,
    };
    room.clients.add(client);
    room.version += 1;
    room.lastActivityAt = Date.now();

    this.broadcastRoomState(room, { kind: 'sync', actorId: playerId });
    this.scheduleBotAutomation(room);
    return client;
  }

  disconnectClient(roomCode: string, client: ConnectedClient): void {
    const room = this.rooms.get(roomCode);
    if (!room) return;
    room.clients.delete(client);

    const hasOtherSocket = [...room.clients].some((c) => c.playerId === client.playerId);
    if (
      !hasOtherSocket &&
      !client.playerId.startsWith('spec_') &&
      !client.playerId.startsWith('kicked_')
    ) {
      room.state = setPlayerConnected(room.state, client.playerId, false);
      room.version += 1;
      this.broadcastRoomState(room);
    }

    if (room.clients.size === 0) {
      this.scheduleEmptyCleanup(room);
    }
  }

  leaveRoomExplicit(roomCode: string, client: ConnectedClient): void {
    const room = this.rooms.get(roomCode);
    if (!room) return;
    room.clients.delete(client);
    if (!client.playerId.startsWith('spec_')) {
      room.state = leaveHumanPlayer(room.state, client.playerId);
      room.sessions.delete(client.sessionToken);
      room.version += 1;
      this.broadcastRoomState(room);
    }
    if (room.clients.size === 0) {
      this.scheduleEmptyCleanup(room);
    }
  }

  handleAction(
    roomCode: string,
    client: ConnectedClient,
    action: string,
    payload: Record<string, unknown> = {},
  ): void {
    const room = this.rooms.get(roomCode);
    if (!room) return;

    const playerId = client.playerId;
    const player = getPlayerById(room.state, playerId);
    const isSpectator = playerId.startsWith('spec_') || !player;
    const prevState = room.state;
    let nextState = prevState;
    let eventKind = action;

    switch (action) {
      case 'game:updateRules': {
        if (!player?.isHost || prevState.status !== 'lobby') break;
        const patch = (payload.patch ?? {}) as Partial<GameRules>;
        nextState = updateRules(prevState, patch);
        break;
      }
      case 'game:addBot': {
        if (!player?.isHost || prevState.status !== 'lobby') break;
        nextState = addBotPlayer(prevState);
        break;
      }
      case 'game:removeBot': {
        if (!player?.isHost || prevState.status !== 'lobby') break;
        nextState = removeBotPlayer(prevState, String(payload.botId ?? ''));
        break;
      }
      case 'game:kickPlayer': {
        if (!player?.isHost) break;
        const targetPlayerId = String(payload.targetPlayerId ?? '');
        if (!targetPlayerId || targetPlayerId === playerId) break;
        nextState = kickPlayer(prevState, playerId, targetPlayerId);
        if (nextState !== prevState) {
          for (const [tok, pid] of [...room.sessions.entries()]) {
            if (pid === targetPlayerId) {
              room.sessions.delete(tok);
              room.kickedSessions.add(tok);
            }
          }
          for (const targetClient of [...room.clients]) {
            if (targetClient.playerId === targetPlayerId) {
              room.kickedSessions.add(targetClient.sessionToken);
              room.clients.delete(targetClient);
              if (targetClient.ws.readyState === 1) {
                targetClient.ws.send(
                  JSON.stringify({
                    type: 'room:kicked',
                    roomCode: room.code,
                    message: 'You were removed from the room by the host.',
                  }),
                );
                targetClient.ws.close(4003, 'Kicked by host');
              }
            }
          }
        }
        break;
      }
      case 'game:updateAppearance': {
        if (isSpectator) break;
        nextState = updatePlayerAppearance(
          prevState,
          playerId,
          String(payload.name ?? player.name),
          String(payload.color ?? player.color),
        );
        break;
      }
      case 'game:start': {
        if (!player?.isHost || prevState.status !== 'lobby') break;
        if (prevState.players.length < 2) break;
        nextState = startGame(prevState);
        break;
      }
      case 'game:playAgain': {
        if (!player?.isHost) break;
        nextState = {
          ...prevState,
          status: 'lobby',
          turnPhase: 'waiting_for_roll',
          winnerId: null,
          auction: null,
          trades: [],
          lastDrawnCard: null,
          lastWheelOutcome: null,
          lastMoveSegments: [],
          vacationPot: 0,
        };
        nextState = syncLobbyBots(nextState);
        break;
      }
      case 'game:roll': {
        if (isSpectator || getCurrentPlayer(prevState).id !== playerId) break;
        nextState = rollDiceAndMove(prevState);
        break;
      }
      case 'game:buy': {
        if (isSpectator) break;
        nextState = buyPendingProperty(prevState, playerId);
        break;
      }
      case 'game:auctionOrSkip': {
        if (isSpectator) break;
        nextState = startOrSkipAuction(prevState, playerId);
        break;
      }
      case 'game:auctionBid': {
        if (isSpectator) break;
        nextState = placeAuctionBid(prevState, playerId, Number(payload.amount ?? 0));
        break;
      }
      case 'game:auctionPass': {
        if (isSpectator) break;
        nextState = passAuction(prevState, playerId);
        break;
      }
      case 'game:spinWheel': {
        if (isSpectator) break;
        nextState = spinLuckyWheel(prevState, playerId);
        break;
      }
      case 'game:payPrison': {
        if (isSpectator || getCurrentPlayer(prevState).id !== playerId) break;
        nextState = payPrisonFine(prevState, playerId);
        break;
      }
      case 'game:usePrisonCard': {
        if (isSpectator || getCurrentPlayer(prevState).id !== playerId) break;
        nextState = usePrisonCard(prevState, playerId);
        break;
      }
      case 'game:payDebt': {
        if (isSpectator) break;
        nextState = resolvePendingDebt(prevState, playerId);
        break;
      }
      case 'game:buildHouse': {
        if (isSpectator) break;
        nextState = buildHouse(prevState, playerId, Number(payload.tileId));
        break;
      }
      case 'game:sellHouse': {
        if (isSpectator) break;
        nextState = sellHouse(prevState, playerId, Number(payload.tileId));
        break;
      }
      case 'game:mortgage': {
        if (isSpectator) break;
        nextState = mortgageProperty(prevState, playerId, Number(payload.tileId));
        break;
      }
      case 'game:unmortgage': {
        if (isSpectator) break;
        nextState = unmortgageProperty(prevState, playerId, Number(payload.tileId));
        break;
      }
      case 'game:createTrade': {
        if (isSpectator) break;
        nextState = createTradeOffer(prevState, {
          fromPlayerId: playerId,
          toPlayerId: String(payload.toPlayerId ?? ''),
          offerCash: Number(payload.offerCash ?? 0),
          requestCash: Number(payload.requestCash ?? 0),
          offerPropertyIds: Array.isArray(payload.offerPropertyIds)
            ? payload.offerPropertyIds.map(Number)
            : [],
          requestPropertyIds: Array.isArray(payload.requestPropertyIds)
            ? payload.requestPropertyIds.map(Number)
            : [],
        });
        break;
      }
      case 'game:acceptTrade': {
        if (isSpectator) break;
        nextState = acceptTradeOffer(prevState, String(payload.tradeId ?? ''), playerId);
        break;
      }
      case 'game:declineTrade': {
        if (isSpectator) break;
        nextState = declineTradeOffer(prevState, String(payload.tradeId ?? ''), playerId);
        break;
      }
      case 'game:bankrupt': {
        if (isSpectator) break;
        nextState = declareBankruptcy(prevState, playerId);
        break;
      }
      case 'game:endTurn': {
        if (isSpectator || getCurrentPlayer(prevState).id !== playerId) break;
        nextState = endTurn(prevState);
        break;
      }
      case 'game:chat': {
        if (isSpectator) break;
        nextState = addChatMessage(prevState, playerId, String(payload.text ?? ''));
        eventKind = 'chat';
        break;
      }
    }

    if (nextState !== prevState) {
      room.state = nextState;
      room.version += 1;
      room.lastActivityAt = Date.now();
      this.broadcastRoomState(room, { kind: eventKind, actorId: playerId });
      this.scheduleBotAutomation(room);
    }
  }

  private scheduleBotAutomation(room: ServerRoom): void {
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }

    const s = room.state;
    if (s.status !== 'playing') return;

    // 1. Evaluate pending trade offers directed at bots
    const botTrade = s.trades.find(
      (t) => t.status === 'pending' && getPlayerById(s, t.toPlayerId)?.isBot,
    );
    if (botTrade) {
      room.botTimer = setTimeout(() => {
        const next = evaluateBotTradeOffer(room.state, botTrade);
        if (next !== room.state) {
          room.state = next;
          room.version += 1;
          this.broadcastRoomState(room, { kind: 'trade' });
        }
        this.scheduleBotAutomation(room);
      }, 500);
      return;
    }

    // 2. Auction bot turn
    if (s.turnPhase === 'auction' && s.auction) {
      const bidder = getPlayerById(s, s.auction.currentTurnBidderId);
      if (bidder?.isBot) {
        room.botTimer = setTimeout(() => {
          const next = runBotAuctionTurn(room.state);
          if (next !== room.state) {
            room.state = next;
            room.version += 1;
            this.broadcastRoomState(room, { kind: 'auction', actorId: bidder.id });
          }
          this.scheduleBotAutomation(room);
        }, 550);
        return;
      }
    }

    // 3. Current turn bot
    const current = getCurrentPlayer(s);
    if (!current || !current.isBot || current.bankrupt) return;

    const stepCount = s.lastMoveSegments.reduce(
      (sum, seg) => sum + seg.path.length,
      0,
    );
    const animBuffer =
      stepCount > 0 ? 720 + stepCount * (stepCount > 10 ? 75 : 150) + 260 : 0;

    let delay = 650;
    if (
      s.turnPhase === 'awaiting_buy_decision' ||
      s.turnPhase === 'awaiting_wheel_spin'
    ) {
      delay = Math.max(950, animBuffer);
    } else if (s.turnPhase === 'turn_end_ready' && stepCount > 0) {
      delay = Math.max(1050, animBuffer);
    } else if (s.turnPhase === 'debt_resolution') {
      delay = Math.max(900, animBuffer);
    }

    room.botTimer = setTimeout(() => {
      const curState = room.state;
      if (curState.status !== 'playing') return;
      const curPlayer = getCurrentPlayer(curState);
      if (!curPlayer || !curPlayer.isBot || curPlayer.bankrupt) return;

      let next = curState;
      let kind = 'bot_step';

      if (curState.turnPhase === 'waiting_for_roll') {
        let prepared = curState;
        const bail = getBoardConfig(curState.rules.boardMap).prisonBail;
        if (curPlayer.inPrison) {
          if (curPlayer.getOutOfPrisonCards > 0) {
            prepared = usePrisonCard(prepared, curPlayer.id);
          } else if (curPlayer.cash >= bail * 2) {
            prepared = payPrisonFine(prepared, curPlayer.id);
          }
        }
        next = rollDiceAndMove(prepared);
        kind = 'game:roll';
      } else if (
        curState.turnPhase === 'awaiting_buy_decision' &&
        curState.pendingTileId !== null
      ) {
        if (shouldBotBuyProperty(curState, curPlayer.id, curState.pendingTileId)) {
          next = buyPendingProperty(curState, curPlayer.id);
          kind = 'game:buy';
        } else {
          next = startOrSkipAuction(curState, curPlayer.id);
          kind = 'game:auctionOrSkip';
        }
      } else if (curState.turnPhase === 'awaiting_wheel_spin') {
        next = spinLuckyWheel(curState, curPlayer.id);
        kind = 'game:spinWheel';
      } else if (curState.turnPhase === 'debt_resolution') {
        next = resolveBotDebt(curState, curPlayer.id);
        kind = 'game:payDebt';
      } else if (curState.turnPhase === 'turn_end_ready') {
        const managed = runBotManagement(curState, curPlayer.id);
        next = endTurn(managed);
        kind = 'game:endTurn';
      }

      if (next !== curState) {
        room.state = next;
        room.version += 1;
        this.broadcastRoomState(room, { kind, actorId: curPlayer.id });
        this.scheduleBotAutomation(room);
      }
    }, delay);
  }

  private scheduleEmptyCleanup(room: ServerRoom): void {
    if (room.cleanupTimer) clearTimeout(room.cleanupTimer);
    room.cleanupTimer = setTimeout(() => {
      if (room.clients.size === 0) {
        if (room.botTimer) clearTimeout(room.botTimer);
        this.rooms.delete(room.code);
      }
    }, 1000 * 60 * 15);
  }

  private broadcastRoomState(
    room: ServerRoom,
    event?: { kind: string; actorId?: string },
  ): void {
    for (const client of room.clients) {
      if (client.ws.readyState !== 1) continue;
      client.ws.send(
        JSON.stringify({
          type: 'room:state',
          state: room.state,
          playerId: client.playerId,
          version: room.version,
          event,
        }),
      );
    }
  }
}

export const roomManager = new RoomManager();
