import { getBoardConfig, getBoardTile, getTilesInGroup } from './board.ts';
import {
  acceptTradeOffer,
  buildHouse,
  canBuildHouse,
  canMortgageProperty,
  canSellHouse,
  declineTradeOffer,
  declareBankruptcy,
  getPlayerById,
  getPlayerPropertyIds,
  mortgageProperty,
  ownsFullSet,
  passAuction,
  placeAuctionBid,
  resolvePendingDebt,
  sellHouse,
} from './engine.ts';
import type { GameState, PropertyGroup, TradeOffer } from './types.ts';

/**
 * Compute max amount a bot is willing to bid for a property at auction.
 */
export function getBotMaxAuctionBid(state: GameState, botId: string, tileId: number): number {
  const bot = getPlayerById(state, botId);
  const tile = getBoardTile(state.rules.boardMap, tileId);
  if (!bot || !tile?.price) return 0;

  let maxRatio = 1.05;
  if (tile.group) {
    const groupTiles = getTilesInGroup(tile.group, state.rules.boardMap);
    const botOwnedInGroup = groupTiles.filter(
      (t) => state.properties[t.id]?.ownerId === botId,
    ).length;
    if (botOwnedInGroup === groupTiles.length - 1) {
      maxRatio = 1.45;
    } else if (botOwnedInGroup > 0) {
      maxRatio = 1.2;
    }
  }

  const reserveCash = Math.round(getBoardConfig(state.rules.boardMap).startSalary * 0.55);
  const affordableMax = Math.max(0, bot.cash - reserveCash);
  return Math.min(affordableMax, Math.round(tile.price * maxRatio));
}

export function runBotAuctionTurn(state: GameState): GameState {
  if (state.turnPhase !== 'auction' || !state.auction) return state;
  const bidderId = state.auction.currentTurnBidderId;
  const bidder = getPlayerById(state, bidderId);
  if (!bidder || !bidder.isBot) return state;

  const maxBid = getBotMaxAuctionBid(state, bidderId, state.auction.tileId);
  const bidStep = state.rules.boardMap === 'WorldWonders' ? 50 : 10;
  const nextBid =
    state.auction.highestBid === 0 ? bidStep : state.auction.highestBid + bidStep;

  if (
    state.auction.highestBidderId !== bidderId &&
    nextBid <= maxBid &&
    bidder.cash >= nextBid
  ) {
    return placeAuctionBid(state, bidderId, nextBid);
  }
  return passAuction(state, bidderId);
}

/**
 * Decide whether a bot wants to buy the unowned property it landed on.
 */
export function shouldBotBuyProperty(
  state: GameState,
  botId: string,
  tileId: number,
): boolean {
  const bot = getPlayerById(state, botId);
  const tile = getBoardTile(state.rules.boardMap, tileId);
  if (!bot || !tile?.price) return false;
  if (bot.cash < tile.price) return false;
  if (bot.cash - tile.price >= 50) return true;
  if (tile.group && ownsFullSetIfBought(state, botId, tile.group, tileId)) return true;
  return bot.cash >= tile.price && Math.random() > 0.3;
}

function ownsFullSetIfBought(
  state: GameState,
  botId: string,
  group: PropertyGroup,
  tileId: number,
): boolean {
  return getTilesInGroup(group, state.rules.boardMap).every(
    (t) => t.id === tileId || state.properties[t.id]?.ownerId === botId,
  );
}

/**
 * Bot builds houses on completed color sets while keeping safe cash buffer.
 */
export function runBotManagement(state: GameState, botId: string): GameState {
  let next = state;
  const bot = getPlayerById(next, botId);
  if (!bot || !bot.isBot || bot.bankrupt) return next;

  const reserve = next.rules.boardMap === 'WorldWonders' ? 500 : 220;
  let safety = 0;
  while (safety < 12) {
    safety += 1;
    const currentBot = getPlayerById(next, botId)!;
    if (currentBot.cash <= reserve) break;

    const ownedIds = getPlayerPropertyIds(next, botId);
    const buildable = ownedIds.find((tid) => {
      const tile = getBoardTile(next.rules.boardMap, tid);
      if (!tile?.houseCost) return false;
      if (currentBot.cash - tile.houseCost < reserve) return false;
      return canBuildHouse(next, botId, tid).ok;
    });

    if (buildable === undefined) break;
    next = buildHouse(next, botId, buildable);
  }
  return next;
}

/**
 * Bot liquidates houses/mortgages to pay off pending debt, or declares bankruptcy.
 */
export function resolveBotDebt(state: GameState, botId: string): GameState {
  let next = state;
  let safety = 0;

  while (next.turnPhase === 'debt_resolution' && safety < 40) {
    safety += 1;
    const bot = getPlayerById(next, botId);
    if (!bot || bot.bankrupt) return next;

    if (bot.cash >= next.debtAmount) {
      return resolvePendingDebt(next, botId);
    }

    const owned = getPlayerPropertyIds(next, botId);
    const houseTile = owned.find((tid) => canSellHouse(next, botId, tid).ok);
    if (houseTile !== undefined) {
      next = sellHouse(next, botId, houseTile);
      continue;
    }

    const mortTile = owned.find((tid) => canMortgageProperty(next, botId, tid).ok);
    if (mortTile !== undefined) {
      next = mortgageProperty(next, botId, mortTile);
      continue;
    }

    return declareBankruptcy(next, botId);
  }

  return next;
}

/**
 * Evaluate a trade offer directed to a bot: accepts if perceived value >= 95% of given value.
 */
export function evaluateBotTradeOffer(state: GameState, trade: TradeOffer): GameState {
  const bot = getPlayerById(state, trade.toPlayerId);
  if (!bot || !bot.isBot || trade.status !== 'pending') return state;

  let receivingValue = trade.offerCash;
  for (const tid of trade.offerPropertyIds) {
    const tile = getBoardTile(state.rules.boardMap, tid);
    if (!tile?.price) continue;
    let multiplier = 1.0;
    if (tile.group) {
      const groupTiles = getTilesInGroup(tile.group, state.rules.boardMap);
      const botCount = groupTiles.filter(
        (t) => state.properties[t.id]?.ownerId === bot.id,
      ).length;
      if (botCount === groupTiles.length - 1) multiplier = 1.6;
      else if (botCount > 0) multiplier = 1.25;
    }
    receivingValue += tile.price * multiplier;
  }

  let givingValue = trade.requestCash;
  for (const tid of trade.requestPropertyIds) {
    const tile = getBoardTile(state.rules.boardMap, tid);
    if (!tile?.price) continue;
    let multiplier = 1.05;
    if (tile.group && ownsFullSet(state, bot.id, tile.group)) {
      multiplier = 2.2;
    }
    givingValue += tile.price * multiplier;
  }

  if (receivingValue >= givingValue * 0.95 && bot.cash >= trade.requestCash) {
    return acceptTradeOffer(state, trade.id, bot.id);
  }
  return declineTradeOffer(state, trade.id, bot.id);
}
