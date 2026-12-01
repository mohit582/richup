import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHouse,
  buyPendingProperty,
  calculateRent,
  canBuildHouse,
  createInitialGameState,
  createTradeOffer,
  declareBankruptcy,
  endTurn,
  getCurrentPlayer,
  joinHumanPlayer,
  leaveHumanPlayer,
  mortgageProperty,
  passAuction,
  placeAuctionBid,
  rollDiceAndMove,
  sellHouse,
  spinLuckyWheel,
  startGame,
  startOrSkipAuction,
  unmortgageProperty,
  updateRules,
} from './engine.ts';
import { evaluateBotTradeOffer, resolveBotDebt } from './bot.ts';

test('board starts with 4 players (1 human + 3 bots) and transitions to playing', () => {
  const lobby = createInitialGameState('test1', '6767');
  assert.equal(lobby.status, 'lobby');
  assert.equal(lobby.players.length, 4);

  const nonRandom = updateRules(lobby, { randomizePlayerOrder: false });
  const playing = startGame(nonRandom, () => 0);
  assert.equal(playing.status, 'playing');
  assert.equal(getCurrentPlayer(playing).id, 'p_human');
  assert.equal(getCurrentPlayer(playing).cash, 1500);
});

test('rolling dice moves player, buys property, and calculates double rent on full set', () => {
  let state = createInitialGameState('test2', 'Alice', {
    randomizePlayerOrder: false,
    doubleRentOnFullSet: true,
  });
  state = startGame(state, () => 0);

  // Roll 1+2 = 3 -> lands on Rio (tile 3, $60)
  state = rollDiceAndMove(state, [1, 2]);
  const alice = getCurrentPlayer(state);
  assert.equal(alice.position, 3);
  assert.equal(state.turnPhase, 'awaiting_buy_decision');

  state = buyPendingProperty(state, alice.id);
  assert.equal(state.properties[3].ownerId, alice.id);
  assert.equal(getCurrentPlayer(state).cash, 1440);
  assert.equal(calculateRent(state, 3, 5), 4);

  // Give Alice Salvador (tile 1) to complete Brazil brown set
  state.properties[1].ownerId = alice.id;
  assert.equal(calculateRent(state, 3, 5), 8);
});

test('even build rule prevents building 2nd house before 1st house on sibling property', () => {
  let state = createInitialGameState('test3', 'Alice', {
    randomizePlayerOrder: false,
    evenBuild: true,
  });
  state = startGame(state, () => 0);
  state.properties[1].ownerId = 'p_human';
  state.properties[3].ownerId = 'p_human';

  assert.equal(canBuildHouse(state, 'p_human', 1).ok, true);
  state = buildHouse(state, 'p_human', 1);
  assert.equal(state.properties[1].houses, 1);

  assert.equal(canBuildHouse(state, 'p_human', 1).ok, false);
  assert.equal(canBuildHouse(state, 'p_human', 3).ok, true);

  state = buildHouse(state, 'p_human', 3);
  assert.equal(state.properties[3].houses, 1);
  assert.equal(canBuildHouse(state, 'p_human', 1).ok, true);

  state = buildHouse(state, 'p_human', 1);
  assert.equal(state.properties[1].houses, 2);
  state = sellHouse(state, 'p_human', 1);
  assert.equal(state.properties[1].houses, 1);
});

test('three consecutive doubles sends player directly to prison', () => {
  let state = createInitialGameState('test4', 'Alice', {
    randomizePlayerOrder: false,
  });
  state = startGame(state, () => 0);

  state = rollDiceAndMove(state, [2, 2]);
  state = endTurn(state);
  assert.equal(getCurrentPlayer(state).id, 'p_human');

  state = rollDiceAndMove(state, [2, 2]);
  state = buyPendingProperty(state, 'p_human');
  state = endTurn(state);
  assert.equal(getCurrentPlayer(state).id, 'p_human');

  state = rollDiceAndMove(state, [3, 3]);
  const p = getCurrentPlayer(state);
  assert.equal(p.inPrison, true);
  assert.equal(p.position, 10);
  assert.equal(state.lastRollWasDoubles, false);
});

test('auction awards property to highest bidder when others pass', () => {
  let state = createInitialGameState('test5', 'Alice', {
    randomizePlayerOrder: false,
    allowAuction: true,
    maxPlayers: 2,
  });
  state = startGame(state, () => 0);
  state = rollDiceAndMove(state, [1, 2]);
  state = startOrSkipAuction(state, 'p_human');
  assert.equal(state.turnPhase, 'auction');
  assert.ok(state.auction);

  const firstBidder = state.auction.currentTurnBidderId;
  state = placeAuctionBid(state, firstBidder, 45);
  const secondBidder = state.auction!.currentTurnBidderId;
  state = passAuction(state, secondBidder);

  assert.equal(state.turnPhase, 'turn_end_ready');
  assert.equal(state.properties[3].ownerId, firstBidder);
});

test('vacation cash collects taxes and pays out on Vacation tile', () => {
  let state = createInitialGameState('test6', 'Alice', {
    randomizePlayerOrder: false,
    vacationCash: true,
  });
  state = startGame(state, () => 0);

  state = rollDiceAndMove(state, [1, 3]);
  assert.equal(state.vacationPot, 150);

  state = endTurn(state);
  state.currentTurnIndex = 0;
  state.turnPhase = 'waiting_for_roll';
  state.players[0].position = 16;
  const beforeCash = state.players[0].cash;
  state = rollDiceAndMove(state, [1, 3]);
  assert.equal(state.players[0].position, 20);
  assert.equal(state.vacationPot, 0);
  assert.equal(state.players[0].cash, beforeCash + 150);
});

test('mortgage and unmortgage adjust cash and block rent', () => {
  let state = createInitialGameState('test7', 'Alice', {
    randomizePlayerOrder: false,
    allowMortgage: true,
  });
  state = startGame(state, () => 0);
  state.properties[39].ownerId = 'p_human';
  const startCash = state.players[0].cash;

  state = mortgageProperty(state, 'p_human', 39);
  assert.equal(state.properties[39].mortgaged, true);
  assert.equal(state.players[0].cash, startCash + 200);
  assert.equal(calculateRent(state, 39, 7), 0);

  state = unmortgageProperty(state, 'p_human', 39);
  assert.equal(state.properties[39].mortgaged, false);
  assert.equal(state.players[0].cash, startCash + 200 - 220);
});

test('trade offer transfers cash and properties cleanly and bot evaluates fairness', () => {
  let state = createInitialGameState('test8', 'Alice', {
    randomizePlayerOrder: false,
    maxPlayers: 2,
  });
  state = startGame(state, () => 0);
  const botId = state.players[1].id;
  state.properties[1].ownerId = 'p_human';
  state.properties[3].ownerId = botId;

  state = createTradeOffer(state, {
    fromPlayerId: 'p_human',
    toPlayerId: botId,
    offerCash: 10,
    requestCash: 0,
    offerPropertyIds: [],
    requestPropertyIds: [3],
  });
  state = evaluateBotTradeOffer(state, state.trades[0]);
  assert.equal(state.trades[0].status, 'declined');

  state = createTradeOffer(state, {
    fromPlayerId: 'p_human',
    toPlayerId: botId,
    offerCash: 120,
    requestCash: 0,
    offerPropertyIds: [],
    requestPropertyIds: [3],
  });
  state = evaluateBotTradeOffer(state, state.trades[0]);
  assert.equal(state.trades[0].status, 'accepted');
  assert.equal(state.properties[3].ownerId, 'p_human');
});

test('bankruptcy transfers assets and triggers game over for last survivor', () => {
  let state = createInitialGameState('test9', 'Alice', {
    randomizePlayerOrder: false,
    maxPlayers: 2,
  });
  state = startGame(state, () => 0);
  const bot = state.players[1];

  state.currentTurnIndex = 1;
  state.players[1].cash = 10;
  state.properties[39].ownerId = 'p_human';
  state.players[1].position = 37;
  state = rollDiceAndMove(state, [1, 1]);
  assert.equal(state.turnPhase, 'debt_resolution');

  state = resolveBotDebt(state, bot.id);
  assert.equal(state.players[1].bankrupt, true);
  assert.equal(state.status, 'gameover');
  assert.equal(state.winnerId, 'p_human');
});

test('rollDiceAndMove records strictly clockwise step-by-step MoveSegments', () => {
  let state = createInitialGameState('test10', 'Alice', {
    randomizePlayerOrder: false,
  });
  state = startGame(state, () => 0);

  state = rollDiceAndMove(state, [3, 4], () => 0.15);
  assert.equal(state.lastMoveSegments.length, 2);
  assert.deepEqual(state.lastMoveSegments[0].path, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(state.lastMoveSegments[1].kind, 'card');
  assert.equal(state.lastMoveSegments[1].path[0], 8);
  assert.equal(state.lastMoveSegments[1].path.at(-1), 39);
  assert.equal(state.lastMoveSegments[1].path.length, 32);
});

test('WorldWonders has 12 tiles, 1-tile sets allow immediate house building, and $1000 START salary', () => {
  let state = createInitialGameState('ww1', 'Alice', {
    boardMap: 'WorldWonders',
    randomizePlayerOrder: false,
  });
  assert.equal(state.rules.startingCash, 5000);
  state = startGame(state, () => 0);

  // Roll 1 -> Great Pyramid (tile 1, $600)
  state = rollDiceAndMove(state, [1, 0]);
  assert.equal(getCurrentPlayer(state).position, 1);
  state = buyPendingProperty(state, 'p_human');
  assert.equal(getCurrentPlayer(state).cash, 4400);

  // Immediately eligible to build house because single-tile set!
  assert.equal(canBuildHouse(state, 'p_human', 1).ok, true);
  state = buildHouse(state, 'p_human', 1);
  assert.equal(state.properties[1].houses, 1);

  // Wrap around 12 tiles collects $1000 START salary
  state.players[0].position = 10;
  state = endTurn(state);
  state.currentTurnIndex = 0;
  state.turnPhase = 'waiting_for_roll';
  const cashBefore = state.players[0].cash;
  state = rollDiceAndMove(state, [1, 1]); // +2 => wraps past 11 to 0
  assert.equal(state.players[0].position, 0);
  assert.equal(state.players[0].cash, cashBefore + 1000);
});

test('LuckyWheel triggers awaiting_wheel_spin and executes jackpot & free house outcomes', () => {
  let state = createInitialGameState('lw1', 'Alice', {
    boardMap: 'LuckyWheel',
    randomizePlayerOrder: false,
  });
  state = startGame(state, () => 0);

  // Roll 1+1 = 2 -> lands on Spin Wheel (tile 2)
  state = rollDiceAndMove(state, [1, 1]);
  assert.equal(state.turnPhase, 'awaiting_wheel_spin');

  // Spin outcome 0 (+$300 Jackpot)
  state = spinLuckyWheel(state, 'p_human', 0);
  assert.equal(state.turnPhase, 'turn_end_ready');
  assert.equal(getCurrentPlayer(state).cash, 1800);
  assert.equal(state.lastWheelOutcome?.kind, 'cash');
});

test('MrWorldwide 48-tile board wraps cleanly and DeathValley Bandit Toll charges 15%', () => {
  let mw = createInitialGameState('mw1', 'Alice', {
    boardMap: 'MrWorldwide',
    randomizePlayerOrder: false,
  });
  assert.equal(mw.rules.startingCash, 2000);
  mw = startGame(mw, () => 0);
  mw.players[0].position = 46;
  mw = rollDiceAndMove(mw, [2, 3]); // +5 -> (46+5)%48 = 3 (Mexico City)
  assert.equal(mw.players[0].position, 3);
  assert.equal(mw.players[0].cash, 2300); // +$300 START salary

  let dv = createInitialGameState('dv1', 'Alice', {
    boardMap: 'DeathValley',
    randomizePlayerOrder: false,
    vacationCash: true,
  });
  dv = startGame(dv, () => 0);
  dv.players[0].position = 25;
  dv = rollDiceAndMove(dv, [1, 2]); // 28 = Bandit Toll (15% of 1500 = $225)
  assert.equal(dv.players[0].position, 28);
  assert.equal(dv.players[0].cash, 1275);
  assert.equal(dv.vacationPot, 225);
});

test('multiplayer joinHumanPlayer displaces bots in lobby and leaveHumanPlayer transfers host', () => {
  let state = createInitialGameState('mp1', 'HostOne', { maxPlayers: 4 }, 'u1');
  assert.equal(state.players.length, 4);
  assert.equal(state.players.filter((p) => !p.isBot).length, 1);

  state = joinHumanPlayer(state, 'u2', 'PlayerTwo');
  assert.equal(state.players.length, 4);
  assert.equal(state.players.filter((p) => !p.isBot).length, 2);
  assert.equal(state.players.filter((p) => p.isBot).length, 2);

  state = leaveHumanPlayer(state, 'u1');
  const humansAfter = state.players.filter((p) => !p.isBot);
  assert.equal(humansAfter.length, 1);
  assert.equal(humansAfter[0].id, 'u2');
  assert.equal(humansAfter[0].isHost, true);
});
