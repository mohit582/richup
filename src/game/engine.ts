import {
  BOT_ROSTER,
  DEFAULT_RULES,
  PLAYER_COLORS,
  SURPRISE_CARDS,
  TREASURE_CARDS,
  WHEEL_OUTCOMES,
  getBoardConfig,
  getBoardTile,
  getTilesInGroup,
} from './board.ts';
import type {
  BoardMapId,
  CardOutcome,
  ChatMessage,
  GameLogEntry,
  GameRules,
  GameState,
  Player,
  PlayerStats,
  PropertyGroup,
  PropertyState,
  TradeOffer,
  WheelOutcome,
} from './types.ts';

let idCounter = 1;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${idCounter}`;
}

export function createEmptyPlayerStats(): PlayerStats {
  return {
    totalRentCollected: 0,
    totalRentPaid: 0,
    timesInPrison: 0,
    turnsTaken: 0,
    doublesRolled: 0,
    housesBuilt: 0,
    tradesCompleted: 0,
  };
}

export function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

export function createLog(
  icon: GameLogEntry['icon'],
  text: string,
  player?: Player,
): GameLogEntry {
  return {
    id: nextId('log'),
    icon,
    playerId: player?.id,
    playerName: player?.name,
    playerColor: player?.color,
    text,
    timestamp: Date.now(),
  };
}

export function addLog(
  state: GameState,
  icon: GameLogEntry['icon'],
  text: string,
  player?: Player,
): void {
  state.logs.unshift(createLog(icon, text, player));
  if (state.logs.length > 120) {
    state.logs.length = 120;
  }
}

export function createInitialProperties(
  boardMap: BoardMapId = 'Classic',
): Record<number, PropertyState> {
  const board = getBoardConfig(boardMap);
  const props: Record<number, PropertyState> = {};
  for (const tile of board.tiles) {
    if (tile.price !== undefined) {
      props[tile.id] = {
        ownerId: null,
        houses: 0,
        mortgaged: false,
      };
    }
  }
  return props;
}

export const DEFAULT_PLAYER_NAMES = [
  'Atlas',
  'Nova',
  'Orion',
  'Vega',
  'Echo',
  'Blaze',
  'Zephyr',
  'Koda',
  'Maverick',
  'Sora',
  'Comet',
  'Titan',
];

export function ensureUniquePlayerName(
  desiredName: string | undefined,
  existingPlayers: Player[],
  excludePlayerId?: string,
): string {
  const used = new Set(
    existingPlayers
      .filter((p) => p.id !== excludePlayerId)
      .map((p) => p.name.trim().toLowerCase()),
  );
  const trimmed = (desiredName ?? '').trim().slice(0, 20);
  if (!trimmed || trimmed.toLowerCase() === 'player') {
    for (const candidate of DEFAULT_PLAYER_NAMES) {
      if (!used.has(candidate.toLowerCase())) {
        return candidate;
      }
    }
    let idx = 1;
    while (used.has(`player ${idx}`)) {
      idx += 1;
    }
    return `Player ${idx}`;
  }

  if (!used.has(trimmed.toLowerCase())) {
    return trimmed;
  }

  let suffix = 2;
  while (true) {
    const tag = ` (${suffix})`;
    const candidate = `${trimmed.slice(0, Math.max(1, 20 - tag.length))}${tag}`;
    if (!used.has(candidate.toLowerCase())) {
      return candidate;
    }
    suffix += 1;
  }
}

export function createInitialGameState(
  roomCode = 'py8ve',
  hostName = '',
  initialRules: Partial<GameRules> = {},
  hostId = 'p_human',
): GameState {
  const boardMap = initialRules.boardMap ?? DEFAULT_RULES.boardMap;
  const board = getBoardConfig(boardMap);
  const rules: GameRules = {
    ...DEFAULT_RULES,
    startingCash: board.defaultStartingCash,
    ...initialRules,
  };
  const resolvedHostName = ensureUniquePlayerName(hostName, []);
  const host: Player = {
    id: hostId,
    name: resolvedHostName,
    color: PLAYER_COLORS[0],
    isBot: false,
    isHost: true,
    connected: true,
    cash: rules.startingCash,
    position: 0,
    inPrison: false,
    prisonTurns: 0,
    getOutOfPrisonCards: 0,
    bankrupt: false,
    stats: createEmptyPlayerStats(),
  };

  const state: GameState = {
    roomCode,
    status: 'lobby',
    rules,
    players: [host],
    turnOrder: [host.id],
    currentTurnIndex: 0,
    turnPhase: 'waiting_for_roll',
    dice: [6, 6],
    doublesCount: 0,
    hasRolledThisTurn: false,
    lastRollWasDoubles: false,
    pendingTileId: null,
    debtAmount: 0,
    debtCreditorId: null,
    vacationPot: 0,
    properties: createInitialProperties(rules.boardMap),
    auction: null,
    trades: [],
    logs: [],
    chat: [],
    lastDrawnCard: null,
    lastWheelOutcome: null,
    lastMoveSegments: [],
    turnNumber: 1,
    winnerId: null,
  };

  addLog(state, 'system', 'joined the game', host);
  syncLobbyBots(state);
  return state;
}

export function syncLobbyBots(state: GameState): GameState {
  if (state.status !== 'lobby') return state;
  const humans = state.players.filter((p) => !p.isBot);
  if (!state.rules.allowBots) {
    state.players = humans;
    state.turnOrder = state.players.map((p) => p.id);
    return state;
  }

  const targetTotal = Math.max(humans.length, Math.min(state.rules.maxPlayers, 8));
  const currentBots = state.players.filter((p) => p.isBot);
  const neededBots = Math.max(0, targetTotal - humans.length);

  if (currentBots.length > neededBots) {
    const keptBots = currentBots.slice(0, neededBots);
    state.players = [...humans, ...keptBots];
  } else if (currentBots.length < neededBots) {
    const usedColors = new Set(state.players.map((p) => p.color));
    const usedNames = new Set(state.players.map((p) => p.name));
    for (let i = currentBots.length; i < neededBots; i++) {
      const candidate = BOT_ROSTER.find((b) => !usedNames.has(b.name)) ?? {
        name: `Bot ${i + 1}`,
        color: PLAYER_COLORS[(i + 1) % PLAYER_COLORS.length],
      };
      const color = !usedColors.has(candidate.color)
        ? candidate.color
        : PLAYER_COLORS.find((c) => !usedColors.has(c)) ?? candidate.color;
      usedColors.add(color);
      usedNames.add(candidate.name);

      const bot: Player = {
        id: nextId('bot'),
        name: candidate.name,
        color,
        isBot: true,
        isHost: false,
        connected: true,
        cash: state.rules.startingCash,
        position: 0,
        inPrison: false,
        prisonTurns: 0,
        getOutOfPrisonCards: 0,
        bankrupt: false,
        stats: createEmptyPlayerStats(),
      };
      state.players.push(bot);
      addLog(state, 'system', 'joined the game', bot);
    }
  }

  state.turnOrder = state.players.map((p) => p.id);
  return state;
}

export function joinHumanPlayer(
  state: GameState,
  playerId: string,
  name: string,
  preferredColor?: string,
): GameState {
  const existing = state.players.find((p) => p.id === playerId);
  if (existing) {
    const next = cloneState(state);
    const p = next.players.find((pl) => pl.id === playerId)!;
    p.connected = true;
    const trimmed = name.trim();
    if (trimmed && trimmed.toLowerCase() !== 'player') {
      p.name = ensureUniquePlayerName(trimmed, next.players, playerId);
    }
    return next;
  }

  if (state.status !== 'lobby') {
    return state;
  }

  const next = cloneState(state);
  const humans = next.players.filter((p) => !p.isBot);
  if (humans.length >= next.rules.maxPlayers) {
    return state;
  }

  // If room currently at maxPlayers with bots, displace the last bot so the human can join
  if (next.players.length >= next.rules.maxPlayers) {
    const lastBotIdx = [...next.players].reverse().findIndex((p) => p.isBot);
    if (lastBotIdx !== -1) {
      const realIdx = next.players.length - 1 - lastBotIdx;
      next.players.splice(realIdx, 1);
    } else {
      return state;
    }
  }

  const uniqueName = ensureUniquePlayerName(name, next.players);
  const usedColors = new Set(next.players.map((p) => p.color));
  const color =
    preferredColor && !usedColors.has(preferredColor)
      ? preferredColor
      : PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
        PLAYER_COLORS[next.players.length % PLAYER_COLORS.length];

  const newHuman: Player = {
    id: playerId,
    name: uniqueName,
    color,
    isBot: false,
    isHost: humans.length === 0,
    connected: true,
    cash: next.rules.startingCash,
    position: 0,
    inPrison: false,
    prisonTurns: 0,
    getOutOfPrisonCards: 0,
    bankrupt: false,
    stats: createEmptyPlayerStats(),
  };

  // Insert right after existing humans so humans appear together at top of roster
  const firstBotIdx = next.players.findIndex((p) => p.isBot);
  if (firstBotIdx === -1) {
    next.players.push(newHuman);
  } else {
    next.players.splice(firstBotIdx, 0, newHuman);
  }

  addLog(next, 'system', 'joined the game', newHuman);
  syncLobbyBots(next);
  return next;
}

export function setPlayerConnected(
  state: GameState,
  playerId: string,
  connected: boolean,
): GameState {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.connected === connected) return state;
  const next = cloneState(state);
  const p = next.players.find((pl) => pl.id === playerId)!;
  p.connected = connected;
  return next;
}

export function leaveHumanPlayer(state: GameState, playerId: string): GameState {
  const player = state.players.find((p) => p.id === playerId && !p.isBot);
  if (!player) return state;

  const next = cloneState(state);
  if (next.status === 'lobby') {
    const wasHost = player.isHost;
    next.players = next.players.filter((p) => p.id !== playerId);
    addLog(next, 'system', 'left the lobby', player);
    if (wasHost) {
      const nextHuman = next.players.find((p) => !p.isBot);
      if (nextHuman) {
        nextHuman.isHost = true;
        addLog(next, 'system', 'became the room host', nextHuman);
      }
    }
    syncLobbyBots(next);
    return next;
  }

  // Mid-game: mark disconnected so they can rejoin seamlessly with their session token
  const target = next.players.find((p) => p.id === playerId);
  if (target) {
    target.connected = false;
  }
  return next;
}

export function updateRules(state: GameState, patch: Partial<GameRules>): GameState {
  if (state.status !== 'lobby') return state;
  const next = cloneState(state);
  const boardChanged = patch.boardMap !== undefined && patch.boardMap !== next.rules.boardMap;
  next.rules = { ...next.rules, ...patch };
  if (boardChanged && patch.startingCash === undefined) {
    next.rules.startingCash = getBoardConfig(next.rules.boardMap).defaultStartingCash;
  }
  if (boardChanged) {
    next.properties = createInitialProperties(next.rules.boardMap);
  }
  for (const p of next.players) {
    p.cash = next.rules.startingCash;
  }
  syncLobbyBots(next);
  return next;
}

export function addBotPlayer(state: GameState): GameState {
  if (state.status !== 'lobby') return state;
  if (state.players.length >= state.rules.maxPlayers) return state;
  const next = cloneState(state);
  next.rules.allowBots = true;
  const usedColors = new Set(next.players.map((p) => p.color));
  const usedNames = new Set(next.players.map((p) => p.name));
  const candidate = BOT_ROSTER.find((b) => !usedNames.has(b.name)) ?? {
    name: `Bot ${next.players.length}`,
    color: PLAYER_COLORS[next.players.length % PLAYER_COLORS.length],
  };
  const color = !usedColors.has(candidate.color)
    ? candidate.color
    : PLAYER_COLORS.find((c) => !usedColors.has(c)) ?? candidate.color;
  const bot: Player = {
    id: nextId('bot'),
    name: candidate.name,
    color,
    isBot: true,
    isHost: false,
    connected: true,
    cash: next.rules.startingCash,
    position: 0,
    inPrison: false,
    prisonTurns: 0,
    getOutOfPrisonCards: 0,
    bankrupt: false,
    stats: createEmptyPlayerStats(),
  };
  next.players.push(bot);
  next.turnOrder = next.players.map((p) => p.id);
  addLog(next, 'system', 'joined the game', bot);
  return next;
}

export function removeBotPlayer(state: GameState, botId: string): GameState {
  if (state.status !== 'lobby') return state;
  const next = cloneState(state);
  next.players = next.players.filter((p) => p.id !== botId || !p.isBot);
  next.turnOrder = next.players.map((p) => p.id);
  return next;
}

export function kickPlayer(
  state: GameState,
  actorId: string,
  targetPlayerId: string,
): GameState {
  const actor = getPlayerById(state, actorId);
  const target = getPlayerById(state, targetPlayerId);
  if (!actor || !actor.isHost || !target || target.id === actor.id) {
    return state;
  }

  const next = cloneState(state);
  const targetCopy = getPlayerById(next, targetPlayerId)!;

  if (next.status === 'lobby') {
    next.players = next.players.filter((p) => p.id !== targetPlayerId);
    addLog(next, 'system', `was kicked from the room by ${actor.name}`, targetCopy);
    if (!targetCopy.isBot) {
      syncLobbyBots(next);
    } else {
      next.turnOrder = next.players.map((p) => p.id);
    }
    return next;
  }

  if (next.status === 'gameover') {
    return state;
  }

  // Return all properties owned by the kicked player back to the bank
  for (const tid of getPlayerPropertyIds(next, targetPlayerId)) {
    next.properties[tid] = {
      ownerId: null,
      houses: 0,
      mortgaged: false,
    };
  }

  // Cancel any pending trades involving the kicked player
  for (const t of next.trades) {
    if (
      t.status === 'pending' &&
      (t.fromPlayerId === targetPlayerId || t.toPlayerId === targetPlayerId)
    ) {
      t.status = 'cancelled';
    }
  }

  // Update active auction if kicked player was participating
  if (next.auction) {
    const wasTurnBidder = next.auction.currentTurnBidderId === targetPlayerId;
    const idxInAuction = next.auction.activeBidderIds.indexOf(targetPlayerId);
    next.auction.activeBidderIds = next.auction.activeBidderIds.filter(
      (id) => id !== targetPlayerId,
    );
    if (next.auction.highestBidderId === targetPlayerId) {
      next.auction.highestBidderId = null;
      next.auction.highestBid = 0;
    }
    if (next.auction.activeBidderIds.length > 0 && wasTurnBidder) {
      const nextIdx = Math.max(0, idxInAuction) % next.auction.activeBidderIds.length;
      next.auction.currentTurnBidderId = next.auction.activeBidderIds[nextIdx];
    }
  }

  const currentTurnPlayerId = next.turnOrder[next.currentTurnIndex];
  const wasTheirTurn = currentTurnPlayerId === targetPlayerId;
  const oldTurnIdx = next.currentTurnIndex;

  next.players = next.players.filter((p) => p.id !== targetPlayerId);
  next.turnOrder = next.turnOrder.filter((id) => id !== targetPlayerId);

  addLog(next, 'system', `was kicked from the game by ${actor.name}`, targetCopy);

  if (next.auction) {
    finalizeAuctionIfComplete(next);
  }

  const survivors = getActivePlayers(next);
  if (survivors.length <= 1) {
    next.status = 'gameover';
    next.turnPhase = 'game_over';
    next.winnerId = survivors[0]?.id ?? null;
    next.pendingTileId = null;
    next.auction = null;
    next.debtAmount = 0;
    next.debtCreditorId = null;
    if (survivors[0]) {
      addLog(next, 'system', 'won the game!', survivors[0]);
    }
    return next;
  }

  if (next.turnOrder.length > 0) {
    if (wasTheirTurn) {
      next.currentTurnIndex = oldTurnIdx % next.turnOrder.length;
      const candidate = getCurrentPlayer(next);
      if (candidate?.bankrupt) {
        advanceToNextActivePlayer(next);
      }
      next.doublesCount = 0;
      next.lastRollWasDoubles = false;
      next.hasRolledThisTurn = false;
      next.pendingTileId = null;
      next.debtAmount = 0;
      next.debtCreditorId = null;
      next.auction = null;
      next.turnPhase = 'waiting_for_roll';
    } else {
      const keptIdx = next.turnOrder.indexOf(currentTurnPlayerId);
      next.currentTurnIndex = keptIdx >= 0 ? keptIdx : 0;
    }
  }

  return next;
}

export function updatePlayerAppearance(
  state: GameState,
  playerId: string,
  name: string,
  color: string,
): GameState {
  const next = cloneState(state);
  const player = next.players.find((p) => p.id === playerId);
  if (!player) return next;
  const trimmed = name.trim().slice(0, 20);
  if (trimmed) {
    player.name = ensureUniquePlayerName(trimmed, next.players, playerId);
  }
  if (color) player.color = color;
  return next;
}

export function startGame(state: GameState, rng: () => number = Math.random): GameState {
  if (state.players.length < 2) return state;
  const next = cloneState(state);
  next.status = 'playing';
  next.properties = createInitialProperties(next.rules.boardMap);
  next.vacationPot = 0;
  next.auction = null;
  next.trades = [];
  next.lastDrawnCard = null;
  next.lastWheelOutcome = null;
  next.lastMoveSegments = [];
  next.winnerId = null;
  next.turnNumber = 1;
  next.pendingTileId = null;
  next.debtAmount = 0;
  next.debtCreditorId = null;
  next.doublesCount = 0;
  next.hasRolledThisTurn = false;
  next.lastRollWasDoubles = false;
  next.turnPhase = 'waiting_for_roll';

  for (const p of next.players) {
    p.cash = next.rules.startingCash;
    p.position = 0;
    p.inPrison = false;
    p.prisonTurns = 0;
    p.getOutOfPrisonCards = 0;
    p.bankrupt = false;
    p.stats = createEmptyPlayerStats();
  }

  const order = next.players.map((p) => p.id);
  if (next.rules.randomizePlayerOrder) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    addLog(next, 'dice', 'Game started with a randomized players order. Good luck!');
  } else {
    addLog(next, 'dice', 'Game started. Good luck!');
  }

  next.turnOrder = order;
  next.currentTurnIndex = 0;
  return next;
}

export function getCurrentPlayer(state: GameState): Player {
  const id = state.turnOrder[state.currentTurnIndex];
  return state.players.find((p) => p.id === id) ?? state.players[0];
}

export function getPlayerById(state: GameState, id: string | null): Player | undefined {
  if (!id) return undefined;
  return state.players.find((p) => p.id === id);
}

export function getActivePlayers(state: GameState): Player[] {
  return state.players.filter((p) => !p.bankrupt);
}

export function getPlayerPropertyIds(state: GameState, playerId: string): number[] {
  return Object.entries(state.properties)
    .filter(([, prop]) => prop.ownerId === playerId)
    .map(([tileId]) => Number(tileId))
    .sort((a, b) => a - b);
}

export function ownsFullSet(
  state: GameState,
  playerId: string,
  group: PropertyGroup,
): boolean {
  const groupTiles = getTilesInGroup(group, state.rules.boardMap);
  return (
    groupTiles.length > 0 &&
    groupTiles.every((t) => state.properties[t.id]?.ownerId === playerId)
  );
}

export function hasMortgagedInGroup(state: GameState, group: PropertyGroup): boolean {
  return getTilesInGroup(group, state.rules.boardMap).some((t) => state.properties[t.id]?.mortgaged);
}

export function hasHousesInGroup(state: GameState, group: PropertyGroup): boolean {
  return getTilesInGroup(group, state.rules.boardMap).some(
    (t) => (state.properties[t.id]?.houses ?? 0) > 0,
  );
}

export function calculateRent(
  state: GameState,
  tileId: number,
  diceSum: number,
): number {
  const tile = getBoardTile(state.rules.boardMap, tileId);
  const prop = state.properties[tileId];
  if (!tile || !prop || !prop.ownerId || prop.mortgaged) return 0;

  const owner = getPlayerById(state, prop.ownerId);
  if (!owner || owner.bankrupt) return 0;
  if (state.rules.dontCollectRentInPrison && owner.inPrison) return 0;

  if (tile.type === 'airport') {
    const airportsOwned = getTilesInGroup('airport', state.rules.boardMap).filter(
      (t) => state.properties[t.id]?.ownerId === owner.id && !state.properties[t.id]?.mortgaged,
    ).length;
    return airportsOwned > 0 ? 25 * Math.pow(2, airportsOwned - 1) : 0;
  }

  if (tile.type === 'utility') {
    const utilsOwned = getTilesInGroup('utility', state.rules.boardMap).filter(
      (t) => state.properties[t.id]?.ownerId === owner.id && !state.properties[t.id]?.mortgaged,
    ).length;
    if (utilsOwned === 0) return 0;
    return (utilsOwned >= 2 ? 10 : 4) * diceSum;
  }

  if (tile.type === 'property' && tile.rents && tile.group) {
    if (prop.houses > 0) {
      return tile.rents[Math.min(prop.houses, 5)];
    }
    const base = tile.rents[0];
    if (state.rules.doubleRentOnFullSet && ownsFullSet(state, owner.id, tile.group)) {
      return base * 2;
    }
    return base;
  }

  return 0;
}

function buildClockwisePath(fromPos: number, steps: number, tileCount: number): number[] {
  const path: number[] = [];
  for (let i = 1; i <= steps; i++) {
    path.push((fromPos + i) % tileCount);
  }
  return path;
}

function buildClockwiseToTarget(fromPos: number, targetPos: number, tileCount: number): number[] {
  const steps = (targetPos - fromPos + tileCount) % tileCount || tileCount;
  return buildClockwisePath(fromPos, steps, tileCount);
}

function buildBackwardPath(fromPos: number, steps: number, tileCount: number): number[] {
  const path: number[] = [];
  for (let i = 1; i <= steps; i++) {
    path.push((fromPos - i + tileCount) % tileCount);
  }
  return path;
}

function getPrisonTileId(boardMap: BoardMapId): number {
  return getBoardConfig(boardMap).sideLength - 1;
}

function sendPlayerToPrison(state: GameState, player: Player): void {
  const prisonId = getPrisonTileId(state.rules.boardMap);
  player.position = prisonId;
  player.inPrison = true;
  player.prisonTurns = 0;
  (player.stats ??= createEmptyPlayerStats()).timesInPrison += 1;
  state.lastRollWasDoubles = false;
  state.doublesCount = 0;
  state.turnPhase = 'turn_end_ready';
  state.lastMoveSegments.push({
    playerId: player.id,
    path: [prisonId],
    kind: 'prison',
  });
}

function chargePlayer(
  state: GameState,
  player: Player,
  amount: number,
  creditorId: string | null,
  reasonText: string,
  icon: GameLogEntry['icon'] = 'rent',
): void {
  if (amount <= 0) {
    state.turnPhase = 'turn_end_ready';
    return;
  }
  if (player.cash >= amount) {
    player.cash -= amount;
    if (creditorId) {
      const creditor = getPlayerById(state, creditorId);
      if (creditor && !creditor.bankrupt) {
        creditor.cash += amount;
        (creditor.stats ??= createEmptyPlayerStats()).totalRentCollected += amount;
        (player.stats ??= createEmptyPlayerStats()).totalRentPaid += amount;
      }
    } else if (state.rules.vacationCash) {
      state.vacationPot += amount;
    }
    addLog(state, icon, reasonText, player);
    state.turnPhase = 'turn_end_ready';
  } else {
    state.debtAmount = amount;
    state.debtCreditorId = creditorId;
    state.turnPhase = 'debt_resolution';
    addLog(
      state,
      icon,
      `${reasonText} (needs $${amount - player.cash} more to pay)`,
      player,
    );
  }
}

export function resolvePendingDebt(state: GameState, playerId: string): GameState {
  if (state.turnPhase !== 'debt_resolution') return state;
  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player || player.cash < next.debtAmount) return state;

  const amount = next.debtAmount;
  const creditorId = next.debtCreditorId;
  player.cash -= amount;
  if (creditorId) {
    const creditor = getPlayerById(next, creditorId);
    if (creditor && !creditor.bankrupt) {
      creditor.cash += amount;
      (creditor.stats ??= createEmptyPlayerStats()).totalRentCollected += amount;
      (player.stats ??= createEmptyPlayerStats()).totalRentPaid += amount;
    }
    addLog(next, 'rent', `paid $${amount} debt to ${creditor?.name ?? 'creditor'}`, player);
  } else {
    if (next.rules.vacationCash) {
      next.vacationPot += amount;
    }
    addLog(next, 'tax', `paid $${amount} debt to the bank`, player);
  }

  next.debtAmount = 0;
  next.debtCreditorId = null;
  next.turnPhase = 'turn_end_ready';
  return next;
}

function resolveTileLanding(
  state: GameState,
  player: Player,
  diceSum: number,
  rng: () => number,
): void {
  const tile = getBoardTile(state.rules.boardMap, player.position);
  if (!tile) {
    state.turnPhase = 'turn_end_ready';
    return;
  }

  switch (tile.type) {
    case 'start': {
      state.turnPhase = 'turn_end_ready';
      break;
    }
    case 'prison': {
      addLog(state, 'prison', 'is just visiting In Prison', player);
      state.turnPhase = 'turn_end_ready';
      break;
    }
    case 'vacation': {
      if (state.rules.vacationCash && state.vacationPot > 0) {
        const pot = state.vacationPot;
        player.cash += pot;
        state.vacationPot = 0;
        addLog(state, 'vacation', `collected $${pot} from Vacation cash!`, player);
      } else {
        addLog(state, 'vacation', 'is relaxing on Vacation', player);
      }
      state.turnPhase = 'turn_end_ready';
      break;
    }
    case 'go_to_prison': {
      addLog(state, 'prison', 'was sent to Prison!', player);
      sendPlayerToPrison(state, player);
      break;
    }
    case 'wheel': {
      addLog(state, 'wheel', `landed on Spin Wheel — ready to spin!`, player);
      state.turnPhase = 'awaiting_wheel_spin';
      break;
    }
    case 'tax': {
      const amount = tile.taxRate
        ? Math.max(50, Math.round(player.cash * tile.taxRate))
        : tile.taxFlat ?? 75;
      chargePlayer(
        state,
        player,
        amount,
        null,
        `paid a $${amount} tax (${tile.name})`,
        'tax',
      );
      break;
    }
    case 'surprise':
    case 'treasure': {
      const deck = tile.type === 'surprise' ? SURPRISE_CARDS : TREASURE_CARDS;
      const card: CardOutcome = deck[Math.floor(rng() * deck.length)];
      state.lastDrawnCard = card;
      applyCardOutcome(state, player, card, diceSum, rng);
      break;
    }
    case 'property':
    case 'airport':
    case 'utility': {
      const prop = state.properties[tile.id];
      if (!prop || !prop.ownerId) {
        state.pendingTileId = tile.id;
        state.turnPhase = 'awaiting_buy_decision';
      } else if (prop.ownerId === player.id) {
        state.turnPhase = 'turn_end_ready';
      } else if (prop.mortgaged) {
        addLog(state, 'rent', `landed on ${tile.name} (mortgaged — $0 rent)`, player);
        state.turnPhase = 'turn_end_ready';
      } else {
        const owner = getPlayerById(state, prop.ownerId);
        if (state.rules.dontCollectRentInPrison && owner?.inPrison) {
          addLog(
            state,
            'prison',
            `landed on ${tile.name}, but ${owner.name} is in prison ($0 rent)`,
            player,
          );
          state.turnPhase = 'turn_end_ready';
          break;
        }
        const rent = calculateRent(state, tile.id, diceSum);
        chargePlayer(
          state,
          player,
          rent,
          prop.ownerId,
          `paid $${rent} to ${owner?.name ?? 'owner'} for ${tile.name}`,
          'rent',
        );
      }
      break;
    }
  }
}

export function spinLuckyWheel(
  state: GameState,
  playerId: string,
  forcedOutcomeIdx?: number,
  rng: () => number = Math.random,
): GameState {
  if (state.status !== 'playing' || state.turnPhase !== 'awaiting_wheel_spin') {
    return state;
  }
  const current = getCurrentPlayer(state);
  if (!current || current.id !== playerId || current.bankrupt) return state;

  const next = cloneState(state);
  const player = getCurrentPlayer(next);
  const board = getBoardConfig(next.rules.boardMap);
  const idx =
    forcedOutcomeIdx !== undefined
      ? ((forcedOutcomeIdx % WHEEL_OUTCOMES.length) + WHEEL_OUTCOMES.length) %
        WHEEL_OUTCOMES.length
      : Math.floor(rng() * WHEEL_OUTCOMES.length);
  const outcome: WheelOutcome = WHEEL_OUTCOMES[idx];
  next.lastWheelOutcome = outcome;

  switch (outcome.kind) {
    case 'cash': {
      const amt = outcome.amount ?? 100;
      player.cash += amt;
      addLog(next, 'wheel', `spun the Lucky Wheel: ${outcome.label}!`, player);
      next.turnPhase = 'turn_end_ready';
      break;
    }
    case 'tax': {
      const amt = outcome.amount ?? 120;
      chargePlayer(
        next,
        player,
        amt,
        null,
        `spun Lucky Wheel and paid $${amt} (${outcome.label})`,
        'wheel',
      );
      break;
    }
    case 'steal': {
      const amt = outcome.amount ?? 100;
      const opponents = getActivePlayers(next)
        .filter((p) => p.id !== player.id && p.cash > 0)
        .sort((a, b) => b.cash - a.cash);
      const victim = opponents[0];
      if (victim) {
        const stolen = Math.min(victim.cash, amt);
        victim.cash -= stolen;
        player.cash += stolen;
        addLog(
          next,
          'wheel',
          `spun Lucky Wheel and took $${stolen} from ${victim.name}!`,
          player,
        );
      } else {
        player.cash += 50;
        addLog(next, 'wheel', 'spun Lucky Wheel (+$50 consolation bonus)!', player);
      }
      next.turnPhase = 'turn_end_ready';
      break;
    }
    case 'free_house': {
      const owned = getPlayerPropertyIds(next, player.id);
      const fullSetProp = owned.find((tid) => {
        const t = getBoardTile(next.rules.boardMap, tid);
        const p = next.properties[tid];
        return (
          t?.type === 'property' &&
          t.group &&
          !p.mortgaged &&
          p.houses < 5 &&
          ownsFullSet(next, player.id, t.group)
        );
      });
      const anyProp =
        fullSetProp ??
        owned.find((tid) => {
          const t = getBoardTile(next.rules.boardMap, tid);
          const p = next.properties[tid];
          return t?.type === 'property' && !p.mortgaged && p.houses < 5;
        });

      if (anyProp !== undefined) {
        const t = getBoardTile(next.rules.boardMap, anyProp)!;
        next.properties[anyProp].houses += 1;
        (player.stats ??= createEmptyPlayerStats()).housesBuilt += 1;
        addLog(next, 'wheel', `won a Free House on ${t.name}!`, player);
      } else {
        player.cash += 100;
        addLog(next, 'wheel', 'spun Free House (+$100 fallback bonus)!', player);
      }
      next.turnPhase = 'turn_end_ready';
      break;
    }
    case 'start': {
      const path = buildClockwiseToTarget(player.position, 0, board.tileCount);
      if (path.length > 0) {
        next.lastMoveSegments.push({ playerId: player.id, path, kind: 'card' });
      }
      player.position = 0;
      player.cash += board.startSalary;
      addLog(
        next,
        'wheel',
        `spun Fly to START and collected $${board.startSalary}!`,
        player,
      );
      next.turnPhase = 'turn_end_ready';
      break;
    }
    case 'prison': {
      addLog(next, 'wheel', 'spun Security Check — sent straight to Prison!', player);
      sendPlayerToPrison(next, player);
      break;
    }
  }

  return next;
}

function applyCardOutcome(
  state: GameState,
  player: Player,
  card: CardOutcome,
  diceSum: number,
  rng: () => number,
): void {
  const board = getBoardConfig(state.rules.boardMap);
  addLog(
    state,
    'card',
    `drew ${card.deck === 'surprise' ? 'Surprise' : 'Treasure'}: "${card.title}"`,
    player,
  );

  switch (card.kind) {
    case 'collect': {
      player.cash += card.amount ?? 0;
      state.turnPhase = 'turn_end_ready';
      break;
    }
    case 'pay': {
      chargePlayer(
        state,
        player,
        card.amount ?? 0,
        null,
        `paid $${card.amount ?? 0} (${card.title})`,
        'tax',
      );
      break;
    }
    case 'collect_from_each': {
      const perPlayer = card.amount ?? 50;
      let total = 0;
      for (const other of getActivePlayers(state)) {
        if (other.id === player.id) continue;
        const paid = Math.min(other.cash, perPlayer);
        other.cash -= paid;
        total += paid;
      }
      player.cash += total;
      state.turnPhase = 'turn_end_ready';
      break;
    }
    case 'repairs': {
      let houses = 0;
      let hotels = 0;
      for (const tileId of getPlayerPropertyIds(state, player.id)) {
        const h = state.properties[tileId]?.houses ?? 0;
        if (h === 5) hotels += 1;
        else houses += h;
      }
      const total = houses * (card.perHouse ?? 25) + hotels * (card.perHotel ?? 100);
      if (total > 0) {
        chargePlayer(state, player, total, null, `paid $${total} for property repairs`, 'tax');
      } else {
        state.turnPhase = 'turn_end_ready';
      }
      break;
    }
    case 'get_out_of_prison': {
      player.getOutOfPrisonCards += 1;
      state.turnPhase = 'turn_end_ready';
      break;
    }
    case 'go_to_prison': {
      sendPlayerToPrison(state, player);
      break;
    }
    case 'move_to': {
      const rawTarget = card.targetTileId ?? 0;
      const target = rawTarget === -1 ? board.tileCount - 1 : rawTarget % board.tileCount;
      const passedStart = target <= player.position && target !== player.position;
      const path = buildClockwiseToTarget(player.position, target, board.tileCount);
      if (path.length > 0) {
        state.lastMoveSegments.push({
          playerId: player.id,
          path,
          kind: 'card',
        });
      }
      player.position = target;
      if (passedStart || target === 0) {
        player.cash += board.startSalary;
        addLog(state, 'system', `collected $${board.startSalary} passing START`, player);
      }
      resolveTileLanding(state, player, diceSum, rng);
      break;
    }
    case 'move_back': {
      const steps = card.stepsBack ?? 3;
      const path = buildBackwardPath(player.position, steps, board.tileCount);
      if (path.length > 0) {
        state.lastMoveSegments.push({
          playerId: player.id,
          path,
          kind: 'card',
        });
      }
      player.position = (player.position - steps + board.tileCount) % board.tileCount;
      resolveTileLanding(state, player, diceSum, rng);
      break;
    }
  }
}

export function rollDiceAndMove(
  state: GameState,
  forcedDice?: [number, number],
  rng: () => number = Math.random,
): GameState {
  if (state.status !== 'playing' || state.turnPhase !== 'waiting_for_roll') {
    return state;
  }

  const next = cloneState(state);
  const player = getCurrentPlayer(next);
  if (!player || player.bankrupt) return state;

  const board = getBoardConfig(next.rules.boardMap);
  const tileCount = board.tileCount;
  const bail = board.prisonBail;

  const d1 = forcedDice ? forcedDice[0] : Math.floor(rng() * 6) + 1;
  const d2 = forcedDice ? forcedDice[1] : Math.floor(rng() * 6) + 1;
  const diceSum = d1 + d2;
  const isDoubles = d1 === d2;

  next.dice = [d1, d2];
  next.hasRolledThisTurn = true;
  next.lastDrawnCard = null;
  next.lastWheelOutcome = null;
  next.lastMoveSegments = [];
  const playerStats = (player.stats ??= createEmptyPlayerStats());
  playerStats.turnsTaken += 1;
  if (isDoubles) {
    playerStats.doublesRolled += 1;
  }

  if (player.inPrison) {
    if (isDoubles) {
      player.inPrison = false;
      player.prisonTurns = 0;
      next.lastRollWasDoubles = false;
      next.doublesCount = 0;
      addLog(next, 'prison', `rolled doubles (${d1}+${d2}) and escaped Prison!`, player);
      const walkPath = buildClockwisePath(player.position, diceSum, tileCount);
      next.lastMoveSegments.push({ playerId: player.id, path: walkPath, kind: 'walk' });
      player.position = (player.position + diceSum) % tileCount;
      resolveTileLanding(next, player, diceSum, rng);
      return next;
    }

    player.prisonTurns += 1;
    next.lastRollWasDoubles = false;
    if (player.prisonTurns >= 3) {
      player.inPrison = false;
      player.prisonTurns = 0;
      if (player.cash >= bail) {
        player.cash -= bail;
        if (next.rules.vacationCash) next.vacationPot += bail;
        addLog(next, 'prison', `paid $${bail} after 3 prison turns and rolled ${d1}+${d2}`, player);
        const walkPath = buildClockwisePath(player.position, diceSum, tileCount);
        next.lastMoveSegments.push({ playerId: player.id, path: walkPath, kind: 'walk' });
        player.position = (player.position + diceSum) % tileCount;
        resolveTileLanding(next, player, diceSum, rng);
      } else {
        next.debtAmount = bail;
        next.debtCreditorId = null;
        next.turnPhase = 'debt_resolution';
        addLog(next, 'prison', `must raise $${bail} to leave prison`, player);
      }
      return next;
    }

    addLog(
      next,
      'prison',
      `rolled ${d1}+${d2} (staying in prison, turn ${player.prisonTurns}/3)`,
      player,
    );
    next.turnPhase = 'turn_end_ready';
    return next;
  }

  if (isDoubles) {
    next.doublesCount += 1;
    next.lastRollWasDoubles = true;
    if (next.doublesCount >= 3) {
      addLog(next, 'prison', `rolled 3 consecutive doubles (${d1}+${d2}) — Go to Prison!`, player);
      sendPlayerToPrison(next, player);
      return next;
    }
  } else {
    next.doublesCount = 0;
    next.lastRollWasDoubles = false;
  }

  const oldPos = player.position;
  const rawNewPos = oldPos + diceSum;
  const passedStart = rawNewPos >= tileCount;
  const walkPath = buildClockwisePath(oldPos, diceSum, tileCount);
  next.lastMoveSegments.push({ playerId: player.id, path: walkPath, kind: 'walk' });
  player.position = rawNewPos % tileCount;

  if (passedStart) {
    player.cash += board.startSalary;
    addLog(
      next,
      'dice',
      `rolled ${d1}+${d2} (${diceSum}) and collected $${board.startSalary} at START`,
      player,
    );
  }

  resolveTileLanding(next, player, diceSum, rng);
  return next;
}

export function payPrisonFine(state: GameState, playerId: string): GameState {
  if (state.status !== 'playing' || state.turnPhase !== 'waiting_for_roll') return state;
  const bail = getBoardConfig(state.rules.boardMap).prisonBail;
  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player || !player.inPrison || player.cash < bail) return state;

  player.cash -= bail;
  if (next.rules.vacationCash) next.vacationPot += bail;
  player.inPrison = false;
  player.prisonTurns = 0;
  addLog(next, 'prison', `paid $${bail} to leave Prison`, player);
  return next;
}

export function usePrisonCard(state: GameState, playerId: string): GameState {
  if (state.status !== 'playing' || state.turnPhase !== 'waiting_for_roll') return state;
  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player || !player.inPrison || player.getOutOfPrisonCards < 1) return state;

  player.getOutOfPrisonCards -= 1;
  player.inPrison = false;
  player.prisonTurns = 0;
  addLog(next, 'prison', 'used a Get Out of Prison Free card!', player);
  return next;
}

export function buyPendingProperty(state: GameState, playerId: string): GameState {
  if (state.turnPhase !== 'awaiting_buy_decision' || state.pendingTileId === null) {
    return state;
  }
  const current = getCurrentPlayer(state);
  if (current.id !== playerId) return state;

  const tile = getBoardTile(state.rules.boardMap, state.pendingTileId);
  if (!tile || tile.price === undefined || current.cash < tile.price) return state;

  const next = cloneState(state);
  const player = getCurrentPlayer(next);
  player.cash -= tile.price;
  next.properties[tile.id] = {
    ownerId: player.id,
    houses: 0,
    mortgaged: false,
  };
  next.pendingTileId = null;
  next.turnPhase = 'turn_end_ready';
  addLog(next, 'buy', `bought ${tile.name}`, player);
  return next;
}

export function startOrSkipAuction(state: GameState, playerId: string): GameState {
  if (state.turnPhase !== 'awaiting_buy_decision' || state.pendingTileId === null) {
    return state;
  }
  const current = getCurrentPlayer(state);
  if (current.id !== playerId) return state;

  const next = cloneState(state);
  const tile = getBoardTile(next.rules.boardMap, next.pendingTileId!);
  if (!tile) return state;
  const active = getActivePlayers(next);

  if (!next.rules.allowAuction || active.length < 2) {
    addLog(next, 'system', `passed on ${tile.name}`, getCurrentPlayer(next));
    next.pendingTileId = null;
    next.turnPhase = 'turn_end_ready';
    return next;
  }

  const activeIds = active.map((p) => p.id);
  next.auction = {
    tileId: tile.id,
    highestBid: 0,
    highestBidderId: null,
    activeBidderIds: activeIds,
    currentTurnBidderId: activeIds[0],
    passedPlayerIds: [],
  };
  next.pendingTileId = null;
  next.turnPhase = 'auction';
  addLog(next, 'auction', `started an auction for ${tile.name}!`, getCurrentPlayer(next));
  return next;
}

function advanceAuctionBidder(auction: NonNullable<GameState['auction']>): void {
  if (auction.activeBidderIds.length === 0) return;
  const idx = auction.activeBidderIds.indexOf(auction.currentTurnBidderId);
  const nextIdx = idx === -1 ? 0 : (idx + 1) % auction.activeBidderIds.length;
  auction.currentTurnBidderId = auction.activeBidderIds[nextIdx];
}

function finalizeAuctionIfComplete(state: GameState): void {
  const auction = state.auction;
  if (!auction) return;
  const tile = getBoardTile(state.rules.boardMap, auction.tileId);
  if (!tile) return;

  const onlyWinnerLeft =
    auction.activeBidderIds.length === 1 &&
    auction.highestBidderId === auction.activeBidderIds[0];
  const everyonePassed = auction.activeBidderIds.length === 0;

  if (onlyWinnerLeft && auction.highestBidderId) {
    const winner = getPlayerById(state, auction.highestBidderId);
    if (winner && winner.cash >= auction.highestBid) {
      winner.cash -= auction.highestBid;
      state.properties[tile.id] = {
        ownerId: winner.id,
        houses: 0,
        mortgaged: false,
      };
      addLog(
        state,
        'auction',
        `won ${tile.name} at auction for $${auction.highestBid}!`,
        winner,
      );
    }
    state.auction = null;
    state.turnPhase = 'turn_end_ready';
  } else if (everyonePassed) {
    addLog(state, 'auction', `No one bid on ${tile.name}. Remains unowned.`);
    state.auction = null;
    state.turnPhase = 'turn_end_ready';
  }
}

export function placeAuctionBid(
  state: GameState,
  playerId: string,
  amount: number,
): GameState {
  if (state.turnPhase !== 'auction' || !state.auction) return state;
  if (state.auction.currentTurnBidderId !== playerId) return state;
  const bidder = getPlayerById(state, playerId);
  if (!bidder || bidder.bankrupt) return state;
  if (amount <= state.auction.highestBid || bidder.cash < amount) return state;

  const next = cloneState(state);
  const auction = next.auction!;
  const tile = getBoardTile(next.rules.boardMap, auction.tileId);
  auction.highestBid = amount;
  auction.highestBidderId = playerId;
  addLog(next, 'auction', `bid $${amount} on ${tile?.name ?? 'property'}`, bidder);
  advanceAuctionBidder(auction);
  finalizeAuctionIfComplete(next);
  return next;
}

export function passAuction(state: GameState, playerId: string): GameState {
  if (state.turnPhase !== 'auction' || !state.auction) return state;
  if (state.auction.currentTurnBidderId !== playerId) return state;

  const next = cloneState(state);
  const auction = next.auction!;
  const idx = auction.activeBidderIds.indexOf(playerId);
  auction.activeBidderIds = auction.activeBidderIds.filter((id) => id !== playerId);
  auction.passedPlayerIds.push(playerId);

  if (auction.activeBidderIds.length > 0) {
    const nextIdx = idx % auction.activeBidderIds.length;
    auction.currentTurnBidderId = auction.activeBidderIds[nextIdx];
  }
  finalizeAuctionIfComplete(next);
  return next;
}

export function canBuildHouse(
  state: GameState,
  playerId: string,
  tileId: number,
): { ok: boolean; reason?: string } {
  if (state.status !== 'playing') return { ok: false, reason: 'Game not started' };
  const tile = getBoardTile(state.rules.boardMap, tileId);
  const prop = state.properties[tileId];
  const player = getPlayerById(state, playerId);
  if (!tile || !prop || !player || tile.type !== 'property' || !tile.group || !tile.houseCost) {
    return { ok: false, reason: 'Cannot build on this space' };
  }
  if (prop.ownerId !== playerId) return { ok: false, reason: 'You do not own this property' };
  if (!ownsFullSet(state, playerId, tile.group)) {
    return { ok: false, reason: 'Must own full color set to build' };
  }
  if (hasMortgagedInGroup(state, tile.group)) {
    return { ok: false, reason: 'Unmortgage all properties in set first' };
  }
  if (prop.houses >= 5) return { ok: false, reason: 'Hotel already built' };
  if (player.cash < tile.houseCost) return { ok: false, reason: `Need $${tile.houseCost}` };

  if (state.rules.evenBuild) {
    const minHouses = Math.min(
      ...getTilesInGroup(tile.group, state.rules.boardMap).map(
        (t) => state.properties[t.id]?.houses ?? 0,
      ),
    );
    if (prop.houses > minHouses) {
      return { ok: false, reason: 'Even build rule: build evenly across set' };
    }
  }
  return { ok: true };
}

export function buildHouse(state: GameState, playerId: string, tileId: number): GameState {
  const check = canBuildHouse(state, playerId, tileId);
  if (!check.ok) return state;

  const next = cloneState(state);
  const tile = getBoardTile(next.rules.boardMap, tileId)!;
  const prop = next.properties[tileId];
  const player = getPlayerById(next, playerId)!;

  player.cash -= tile.houseCost!;
  prop.houses += 1;
  (player.stats ??= createEmptyPlayerStats()).housesBuilt += 1;
  const label = prop.houses === 5 ? 'a hotel' : `house #${prop.houses}`;
  addLog(next, 'build', `built ${label} on ${tile.name}`, player);
  return next;
}

export function canSellHouse(
  state: GameState,
  playerId: string,
  tileId: number,
): { ok: boolean; reason?: string } {
  const tile = getBoardTile(state.rules.boardMap, tileId);
  const prop = state.properties[tileId];
  if (!tile || !prop || prop.ownerId !== playerId || !tile.group || !tile.houseCost) {
    return { ok: false, reason: 'Not sellable' };
  }
  if (prop.houses <= 0) return { ok: false, reason: 'No buildings to sell' };
  if (state.rules.evenBuild) {
    const maxHouses = Math.max(
      ...getTilesInGroup(tile.group, state.rules.boardMap).map(
        (t) => state.properties[t.id]?.houses ?? 0,
      ),
    );
    if (prop.houses < maxHouses) {
      return { ok: false, reason: 'Even build rule: sell evenly across set' };
    }
  }
  return { ok: true };
}

export function sellHouse(state: GameState, playerId: string, tileId: number): GameState {
  const check = canSellHouse(state, playerId, tileId);
  if (!check.ok) return state;

  const next = cloneState(state);
  const tile = getBoardTile(next.rules.boardMap, tileId)!;
  const prop = next.properties[tileId];
  const player = getPlayerById(next, playerId)!;

  const refund = Math.floor(tile.houseCost! / 2);
  player.cash += refund;
  prop.houses -= 1;
  addLog(next, 'build', `sold a building on ${tile.name} (+$${refund})`, player);
  return next;
}

export function canMortgageProperty(
  state: GameState,
  playerId: string,
  tileId: number,
): { ok: boolean; reason?: string } {
  if (!state.rules.allowMortgage) return { ok: false, reason: 'Mortgaging disabled in rules' };
  const tile = getBoardTile(state.rules.boardMap, tileId);
  const prop = state.properties[tileId];
  if (!tile || !prop || prop.ownerId !== playerId || !tile.price) {
    return { ok: false, reason: 'Cannot mortgage' };
  }
  if (prop.mortgaged) return { ok: false, reason: 'Already mortgaged' };
  if (tile.group && hasHousesInGroup(state, tile.group)) {
    return { ok: false, reason: 'Sell all houses in color set first' };
  }
  return { ok: true };
}

export function mortgageProperty(
  state: GameState,
  playerId: string,
  tileId: number,
): GameState {
  const check = canMortgageProperty(state, playerId, tileId);
  if (!check.ok) return state;

  const next = cloneState(state);
  const tile = getBoardTile(next.rules.boardMap, tileId)!;
  const prop = next.properties[tileId];
  const player = getPlayerById(next, playerId)!;

  const value = Math.floor(tile.price! / 2);
  prop.mortgaged = true;
  player.cash += value;
  addLog(next, 'buy', `mortgaged ${tile.name} (+$${value})`, player);
  return next;
}

export function getUnmortgageCost(
  tileId: number,
  boardMap: BoardMapId = 'Classic',
): number {
  const tile = getBoardTile(boardMap, tileId);
  if (!tile?.price) return 0;
  return Math.round(tile.price * 0.55);
}

export function unmortgageProperty(
  state: GameState,
  playerId: string,
  tileId: number,
): GameState {
  const tile = getBoardTile(state.rules.boardMap, tileId);
  const prop = state.properties[tileId];
  const player = getPlayerById(state, playerId);
  if (!tile || !prop || !player || prop.ownerId !== playerId || !prop.mortgaged) {
    return state;
  }
  const cost = getUnmortgageCost(tileId, state.rules.boardMap);
  if (player.cash < cost) return state;

  const next = cloneState(state);
  const nextPlayer = getPlayerById(next, playerId)!;
  nextPlayer.cash -= cost;
  next.properties[tileId].mortgaged = false;
  addLog(next, 'buy', `unmortgaged ${tile.name} (-$${cost})`, nextPlayer);
  return next;
}

export function createTradeOffer(
  state: GameState,
  offer: Omit<TradeOffer, 'id' | 'status' | 'createdAt'>,
): GameState {
  const from = getPlayerById(state, offer.fromPlayerId);
  const to = getPlayerById(state, offer.toPlayerId);
  if (!from || !to || from.bankrupt || to.bankrupt || from.id === to.id) return state;
  if (offer.offerCash < 0 || offer.requestCash < 0) return state;
  if (offer.offerCash > from.cash || offer.requestCash > to.cash) return state;

  const hasValidOfferProps = offer.offerPropertyIds.every(
    (id) => state.properties[id]?.ownerId === from.id && state.properties[id]?.houses === 0,
  );
  const hasValidReqProps = offer.requestPropertyIds.every(
    (id) => state.properties[id]?.ownerId === to.id && state.properties[id]?.houses === 0,
  );
  if (!hasValidOfferProps || !hasValidReqProps) return state;
  if (
    offer.offerCash === 0 &&
    offer.requestCash === 0 &&
    offer.offerPropertyIds.length === 0 &&
    offer.requestPropertyIds.length === 0
  ) {
    return state;
  }

  const next = cloneState(state);
  const trade: TradeOffer = {
    ...offer,
    id: nextId('trade'),
    status: 'pending',
    createdAt: Date.now(),
  };
  next.trades.unshift(trade);
  addLog(next, 'trade', `created a trade with ${to.name}`, from);
  return next;
}

export function acceptTradeOffer(
  state: GameState,
  tradeId: string,
  actingPlayerId: string,
): GameState {
  const trade = state.trades.find((t) => t.id === tradeId && t.status === 'pending');
  if (!trade || trade.toPlayerId !== actingPlayerId) return state;

  const from = getPlayerById(state, trade.fromPlayerId);
  const to = getPlayerById(state, trade.toPlayerId);
  if (!from || !to || from.bankrupt || to.bankrupt) return state;
  if (from.cash < trade.offerCash || to.cash < trade.requestCash) return state;

  const validFromProps = trade.offerPropertyIds.every(
    (id) => state.properties[id]?.ownerId === from.id && state.properties[id]?.houses === 0,
  );
  const validToProps = trade.requestPropertyIds.every(
    (id) => state.properties[id]?.ownerId === to.id && state.properties[id]?.houses === 0,
  );
  if (!validFromProps || !validToProps) return state;

  const next = cloneState(state);
  const nextFrom = getPlayerById(next, from.id)!;
  const nextTo = getPlayerById(next, to.id)!;
  const nextTrade = next.trades.find((t) => t.id === tradeId)!;

  nextFrom.cash = nextFrom.cash - trade.offerCash + trade.requestCash;
  nextTo.cash = nextTo.cash - trade.requestCash + trade.offerCash;

  for (const pid of trade.offerPropertyIds) {
    next.properties[pid].ownerId = nextTo.id;
  }
  for (const pid of trade.requestPropertyIds) {
    next.properties[pid].ownerId = nextFrom.id;
  }

  nextTrade.status = 'accepted';
  (nextFrom.stats ??= createEmptyPlayerStats()).tradesCompleted += 1;
  (nextTo.stats ??= createEmptyPlayerStats()).tradesCompleted += 1;
  addLog(next, 'trade', `accepted a trade created by ${nextFrom.name}`, nextTo);
  return next;
}

export function declineTradeOffer(
  state: GameState,
  tradeId: string,
  actingPlayerId: string,
): GameState {
  const trade = state.trades.find((t) => t.id === tradeId && t.status === 'pending');
  if (!trade || (trade.toPlayerId !== actingPlayerId && trade.fromPlayerId !== actingPlayerId)) {
    return state;
  }
  const next = cloneState(state);
  const nextTrade = next.trades.find((t) => t.id === tradeId)!;
  const actor = getPlayerById(next, actingPlayerId);
  if (trade.fromPlayerId === actingPlayerId) {
    nextTrade.status = 'cancelled';
    addLog(next, 'trade', 'cancelled a trade offer', actor);
  } else {
    nextTrade.status = 'declined';
    const creator = getPlayerById(next, trade.fromPlayerId);
    addLog(next, 'trade', `declined a trade from ${creator?.name ?? 'player'}`, actor);
  }
  return next;
}

export function declareBankruptcy(state: GameState, playerId: string): GameState {
  const player = getPlayerById(state, playerId);
  if (!player || player.bankrupt) return state;

  const next = cloneState(state);
  const target = getPlayerById(next, playerId)!;
  const creditor = next.debtCreditorId ? getPlayerById(next, next.debtCreditorId) : undefined;

  let houseRefund = 0;
  for (const tileId of getPlayerPropertyIds(next, target.id)) {
    const prop = next.properties[tileId];
    const tile = getBoardTile(next.rules.boardMap, tileId);
    if (prop.houses > 0 && tile?.houseCost) {
      houseRefund += prop.houses * Math.floor(tile.houseCost / 2);
      prop.houses = 0;
    }
    if (creditor && !creditor.bankrupt) {
      prop.ownerId = creditor.id;
    } else {
      prop.ownerId = null;
      prop.mortgaged = false;
    }
  }

  const totalTransferredCash = target.cash + houseRefund;
  if (creditor && !creditor.bankrupt) {
    creditor.cash += totalTransferredCash;
    if (totalTransferredCash > 0) {
      const settled = Math.min(next.debtAmount || totalTransferredCash, totalTransferredCash);
      (creditor.stats ??= createEmptyPlayerStats()).totalRentCollected += settled;
      (target.stats ??= createEmptyPlayerStats()).totalRentPaid += settled;
    }
  }
  target.cash = 0;
  target.bankrupt = true;
  target.getOutOfPrisonCards = 0;

  for (const t of next.trades) {
    if (t.status === 'pending' && (t.fromPlayerId === target.id || t.toPlayerId === target.id)) {
      t.status = 'cancelled';
    }
  }

  addLog(
    next,
    'bankrupt',
    creditor
      ? `went bankrupt and transferred assets to ${creditor.name}`
      : 'went bankrupt!',
    target,
  );

  next.debtAmount = 0;
  next.debtCreditorId = null;
  next.pendingTileId = null;
  next.auction = null;

  const survivors = getActivePlayers(next);
  if (survivors.length <= 1) {
    next.status = 'gameover';
    next.turnPhase = 'game_over';
    next.winnerId = survivors[0]?.id ?? null;
    if (survivors[0]) {
      addLog(next, 'system', `won the game!`, survivors[0]);
    }
    return next;
  }

  if (getCurrentPlayer(next).id === target.id) {
    next.doublesCount = 0;
    next.lastRollWasDoubles = false;
    next.hasRolledThisTurn = false;
    advanceToNextActivePlayer(next);
    next.turnPhase = 'waiting_for_roll';
  }

  return next;
}

function advanceToNextActivePlayer(state: GameState): void {
  const len = state.turnOrder.length;
  for (let offset = 1; offset <= len; offset++) {
    const idx = (state.currentTurnIndex + offset) % len;
    const candidate = getPlayerById(state, state.turnOrder[idx]);
    if (candidate && !candidate.bankrupt) {
      state.currentTurnIndex = idx;
      return;
    }
  }
}

export function endTurn(state: GameState): GameState {
  if (state.status !== 'playing' || state.turnPhase !== 'turn_end_ready') return state;

  const next = cloneState(state);
  const current = getCurrentPlayer(next);

  if (next.lastRollWasDoubles && !current.inPrison && !current.bankrupt) {
    next.hasRolledThisTurn = false;
    next.turnPhase = 'waiting_for_roll';
    addLog(next, 'dice', 'rolled doubles — gets another turn!', current);
    return next;
  }

  next.doublesCount = 0;
  next.lastRollWasDoubles = false;
  next.hasRolledThisTurn = false;
  next.pendingTileId = null;
  next.turnNumber += 1;
  advanceToNextActivePlayer(next);
  next.turnPhase = 'waiting_for_roll';
  return next;
}

export function addChatMessage(
  state: GameState,
  playerId: string,
  text: string,
): GameState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  const player = getPlayerById(state, playerId);
  if (!player) return state;

  const next = cloneState(state);
  const msg: ChatMessage = {
    id: nextId('chat'),
    playerId: player.id,
    playerName: player.name,
    playerColor: player.color,
    text: trimmed.slice(0, 280),
    timestamp: Date.now(),
  };
  next.chat.push(msg);
  if (next.chat.length > 100) {
    next.chat = next.chat.slice(-100);
  }
  return next;
}

export function getPlayerNetWorth(state: GameState, playerId: string): number {
  const player = getPlayerById(state, playerId);
  if (!player || player.bankrupt) return 0;
  let worth = player.cash;
  for (const tid of getPlayerPropertyIds(state, playerId)) {
    const tile = getBoardTile(state.rules.boardMap, tid);
    const prop = state.properties[tid];
    if (!tile?.price) continue;
    worth += prop.mortgaged ? Math.floor(tile.price / 2) : tile.price;
    if (prop.houses > 0 && tile.houseCost) {
      worth += prop.houses * tile.houseCost;
    }
  }
  return worth;
}
