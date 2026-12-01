import {
  ArrowRight,
  Building2,
  Check,
  Coins,
  Dice5,
  Disc3,
  Flag,
  Gavel,
  HandCoins,
  Handshake,
  Home,
  KeyRound,
  Landmark,
  Lock,
  Palmtree,
  Play,
  Sparkles,
} from 'lucide-react';
import { getBoardConfig, getBoardTile, getTileGridPosition } from '../game/board';
import { getCurrentPlayer, getPlayerById } from '../game/engine';
import type { GameLogEntry, GameState } from '../game/types';
import { BoardTile } from './BoardTile';
import { Dice3D } from './Dice3D';

interface MonopolyBoardProps {
  state: GameState;
  humanPlayerId: string;
  isRolling: boolean;
  isAnimating: boolean;
  visualPositions: Record<string, number>;
  movingPlayerId: string | null;
  moveStepTick: number;
  selectedTileId: number | null;
  onSelectTile: (tileId: number) => void;
  onStartGame: () => void;
  onRollDice: () => void;
  onBuyProperty: () => void;
  onAuctionProperty: () => void;
  onOpenWheelModal: () => void;
  onEndTurn: () => void;
  onPayPrisonFine: () => void;
  onUsePrisonCard: () => void;
  onPayDebt: () => void;
  onDeclareBankruptcy: () => void;
  onOpenAuctionModal: () => void;
}

const CORNER_WEIGHT = 1.42;

function trackCenterPercent(index1toN: number, sideLength: number): number {
  const middleCount = sideLength - 2;
  const totalWeight = CORNER_WEIGHT * 2 + middleCount;
  if (index1toN === 1) return ((CORNER_WEIGHT * 0.5) / totalWeight) * 100;
  if (index1toN === sideLength) {
    return ((CORNER_WEIGHT + middleCount + CORNER_WEIGHT * 0.5) / totalWeight) * 100;
  }
  return ((CORNER_WEIGHT + (index1toN - 2) + 0.5) / totalWeight) * 100;
}

function getTileAnchorPercent(
  tileId: number,
  sideLength: number,
): { x: number; y: number } {
  const { row, col, side } = getTileGridPosition(tileId, sideLength);
  let x = trackCenterPercent(col, sideLength);
  let y = trackCenterPercent(row, sideLength);

  const nudgeCorner = sideLength <= 5 ? 3.5 : sideLength >= 13 ? 1.5 : 2.1;
  const nudgeSide = sideLength <= 5 ? 1.4 : sideLength >= 13 ? 0.5 : 0.7;

  if (side === 'corner') {
    y += nudgeCorner;
  } else if (side === 'top') {
    y -= nudgeSide;
  } else if (side === 'bottom') {
    y += nudgeSide;
  } else if (side === 'left') {
    x -= nudgeSide;
  } else if (side === 'right') {
    x += nudgeSide;
  }
  return { x, y };
}

const CLUSTER_OFFSETS: [number, number][] = [
  [-1.15, -0.75],
  [1.15, -0.75],
  [-1.15, 0.95],
  [1.15, 0.95],
  [0, -1.4],
  [0, 1.4],
  [-1.7, 0.1],
  [1.7, 0.1],
];

function LogIcon({ icon }: { icon: GameLogEntry['icon'] }) {
  switch (icon) {
    case 'buy':
      return <Home className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    case 'rent':
      return <HandCoins className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
    case 'tax':
      return <Landmark className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
    case 'prison':
      return <Lock className="w-3.5 h-3.5 text-orange-400 shrink-0" />;
    case 'card':
      return <Sparkles className="w-3.5 h-3.5 text-pink-400 shrink-0" />;
    case 'trade':
      return <Handshake className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
    case 'auction':
      return <Gavel className="w-3.5 h-3.5 text-violet-400 shrink-0" />;
    case 'build':
      return <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    case 'bankrupt':
      return <Flag className="w-3.5 h-3.5 text-rose-500 shrink-0" />;
    case 'vacation':
      return <Palmtree className="w-3.5 h-3.5 text-sky-300 shrink-0" />;
    case 'wheel':
      return <Disc3 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    case 'dice':
      return <Dice5 className="w-3.5 h-3.5 text-[#9d92ff] shrink-0" />;
    default:
      return <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
  }
}

export function MonopolyBoard({
  state,
  humanPlayerId,
  isRolling,
  isAnimating,
  visualPositions,
  movingPlayerId,
  moveStepTick,
  selectedTileId,
  onSelectTile,
  onStartGame,
  onRollDice,
  onBuyProperty,
  onAuctionProperty,
  onOpenWheelModal,
  onEndTurn,
  onPayPrisonFine,
  onUsePrisonCard,
  onPayDebt,
  onDeclareBankruptcy,
  onOpenAuctionModal,
}: MonopolyBoardProps) {
  const board = getBoardConfig(state.rules.boardMap);
  const sideLength = board.sideLength;
  const middleTracks = sideLength - 2;
  const currentPlayer = getCurrentPlayer(state);
  const humanPlayer = getPlayerById(state, humanPlayerId);
  const isHost = Boolean(humanPlayer?.isHost);
  const isHumanTurn = currentPlayer?.id === humanPlayerId;
  const pendingTile =
    state.pendingTileId !== null
      ? getBoardTile(state.rules.boardMap, state.pendingTileId)
      : undefined;
  const canAffordPending =
    pendingTile?.price !== undefined && currentPlayer.cash >= pendingTile.price;
  const canPayDebt = currentPlayer.cash >= state.debtAmount;

  const activePlayers = state.players.filter((p) => !p.bankrupt);

  const tileBuckets = new Map<number, string[]>();
  for (const p of activePlayers) {
    const pos = visualPositions[p.id] ?? p.position;
    const list = tileBuckets.get(pos) ?? [];
    list.push(p.id);
    tileBuckets.set(pos, list);
  }

  const activeLandingTileId =
    movingPlayerId !== null ? visualPositions[movingPlayerId] : undefined;

  const auctionTile = state.auction
    ? getBoardTile(state.rules.boardMap, state.auction.tileId)
    : undefined;

  return (
    <div className="flex items-center justify-center w-full h-full min-h-0 p-1 sm:p-2">
      <div
        data-testid="monopoly-board"
        style={{
          gridTemplateColumns: `1.42fr repeat(${middleTracks}, 1fr) 1.42fr`,
          gridTemplateRows: `1.42fr repeat(${middleTracks}, 1fr) 1.42fr`,
        }}
        className="relative grid gap-[1px] bg-[#2a2340] rounded-xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.65)] border border-[#322b4d] aspect-square w-full max-w-[min(calc(100vh-20px),860px)] max-h-[min(calc(100vh-20px),860px)]"
      >
        {/* Render all perimeter tiles for active board map */}
        {board.tiles.map((tile) => {
          const propState = state.properties[tile.id];
          const owner = propState?.ownerId
            ? getPlayerById(state, propState.ownerId)
            : undefined;
          return (
            <BoardTile
              key={tile.id}
              tile={tile}
              sideLength={sideLength}
              startSalary={board.startSalary}
              propertyState={propState}
              owner={owner}
              vacationPot={state.vacationPot}
              vacationCashEnabled={state.rules.vacationCash}
              isHighlighted={selectedTileId === tile.id}
              isActiveLanding={activeLandingTileId === tile.id}
              onSelect={onSelectTile}
            />
          );
        })}

        {/* Smooth Animated Player Tokens Overlay */}
        {activePlayers.length > 0 && (
          <div className="absolute inset-0 pointer-events-none z-30">
            {activePlayers.map((player) => {
              const pos = visualPositions[player.id] ?? player.position;
              const anchor = getTileAnchorPercent(pos, sideLength);
              const bucket = tileBuckets.get(pos) ?? [player.id];
              const idxInBucket = bucket.indexOf(player.id);
              const [dx, dy] =
                bucket.length > 1
                  ? CLUSTER_OFFSETS[idxInBucket % CLUSTER_OFFSETS.length]
                  : [0, 0];
              const isMoving = movingPlayerId === player.id;
              const isTurn = state.status === 'playing' && currentPlayer.id === player.id;

              return (
                <div
                  key={player.id}
                  title={player.name}
                  style={{
                    left: `${anchor.x + dx}%`,
                    top: `${anchor.y + dy}%`,
                    transform: 'translate(-50%, -50%)',
                    transition:
                      'left 140ms cubic-bezier(0.22, 1, 0.36, 1), top 140ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                  className={`absolute flex flex-col items-center justify-center ${
                    isMoving ? 'z-40' : isTurn ? 'z-30' : 'z-20'
                  }`}
                >
                  <div
                    key={isMoving ? `step_${moveStepTick}` : 'idle'}
                    style={{ backgroundColor: player.color }}
                    className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 border-white shadow-[0_4px_12px_rgba(0,0,0,0.85),inset_0_2px_3px_rgba(255,255,255,0.45)] flex items-center justify-center transition-transform duration-150 ${
                      isMoving
                        ? 'animate-token-hop ring-4 ring-white/45'
                        : isTurn
                          ? 'scale-110 ring-2 ring-white/55'
                          : ''
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white/85" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Center Board Arena */}
        <div
          style={{
            gridColumn: `2 / ${sideLength}`,
            gridRow: `2 / ${sideLength}`,
            backgroundColor: board.boardBg,
          }}
          className="flex flex-col items-center justify-center gap-3 sm:gap-4 p-3 sm:p-6 overflow-hidden relative"
        >
          {/* Active Board Subtitle */}
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400 select-none">
            {board.name} · {board.tileCount} Spaces
          </div>

          <div className="flex flex-col items-center justify-center gap-3 w-full">
            <Dice3D dice={state.dice} rolling={isRolling} />

            {/* Lobby Start CTA */}
            {state.status === 'lobby' && (
              <div className="flex flex-col items-center gap-2 text-center">
                {isHost ? (
                  <button
                    type="button"
                    data-start="true"
                    disabled={state.players.length < 2}
                    onClick={onStartGame}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] active:scale-[0.98] disabled:opacity-40 text-white font-bold text-sm sm:text-base shadow-[0_6px_24px_rgba(123,108,246,0.45)] transition-all cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Game</span>
                  </button>
                ) : (
                  <div className="px-4 py-2 rounded-lg bg-[#201b32] border border-[#32294d] text-xs font-semibold text-slate-200">
                    Waiting for host to start the game...
                  </div>
                )}
                <p className="text-[11px] text-slate-400 max-w-xs">{board.mechanicSummary}</p>
                {isHost && state.players.length < 2 && (
                  <p className="text-xs text-amber-300">
                    Add at least 1 bot or invite another player to start
                  </p>
                )}
              </div>
            )}

            {/* Active Playing Turn Controls */}
            {state.status === 'playing' && (
              <div className="flex flex-col items-center gap-2.5 w-full max-w-md">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-200">
                  <span
                    className={`w-3 h-3 rounded-full border border-white/80 shrink-0 ${
                      isRolling || isAnimating ? 'animate-pulse' : ''
                    }`}
                    style={{ backgroundColor: currentPlayer.color }}
                  />
                  <span>
                    {currentPlayer.name} is{' '}
                    {isRolling
                      ? 'rolling...'
                      : isAnimating
                        ? 'moving...'
                        : 'playing...'}
                    {!isRolling &&
                    !isAnimating &&
                    state.lastRollWasDoubles &&
                    state.turnPhase === 'turn_end_ready'
                      ? ' (Doubles!)'
                      : ''}
                  </span>
                </div>

                {/* Human Controls */}
                {isHumanTurn && !isRolling && !isAnimating && (
                  <div className="flex flex-wrap items-center justify-center gap-2 animate-pop-in">
                    {state.turnPhase === 'waiting_for_roll' && (
                      <>
                        <button
                          type="button"
                          onClick={onRollDice}
                          className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] active:scale-[0.98] text-white font-bold text-sm shadow-[0_6px_20px_rgba(123,108,246,0.4)] transition-all cursor-pointer"
                        >
                          <Dice5 className="w-4 h-4" />
                          <span>
                            {currentPlayer.inPrison ? 'Roll for doubles' : 'Roll the dice'}
                          </span>
                        </button>
                        {currentPlayer.inPrison && currentPlayer.cash >= board.prisonBail && (
                          <button
                            type="button"
                            onClick={onPayPrisonFine}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2a233d] hover:bg-[#362d4e] text-slate-100 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                          >
                            <Coins className="w-4 h-4 text-amber-400" />
                            <span>Pay ${board.prisonBail}</span>
                          </button>
                        )}
                        {currentPlayer.inPrison && currentPlayer.getOutOfPrisonCards > 0 && (
                          <button
                            type="button"
                            onClick={onUsePrisonCard}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                          >
                            <KeyRound className="w-4 h-4" />
                            <span>Use Free Card</span>
                          </button>
                        )}
                      </>
                    )}

                    {state.turnPhase === 'awaiting_buy_decision' && pendingTile && (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={onAuctionProperty}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2a233d] hover:bg-[#382f52] text-slate-100 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                        >
                          <Gavel className="w-4 h-4 text-[#9d92ff]" />
                          <span>{state.rules.allowAuction ? 'Auction' : 'Skip'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={!canAffordPending}
                          onClick={onBuyProperty}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] disabled:opacity-40 text-white font-bold text-xs sm:text-sm shadow-[0_6px_20px_rgba(123,108,246,0.4)] transition-all cursor-pointer"
                        >
                          <span>Buy for ${pendingTile.price}</span>
                        </button>
                      </div>
                    )}

                    {state.turnPhase === 'awaiting_wheel_spin' && (
                      <button
                        type="button"
                        onClick={onOpenWheelModal}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-sm shadow-[0_6px_22px_rgba(16,185,129,0.45)] transition-all cursor-pointer"
                      >
                        <Disc3 className="w-4 h-4 animate-spin" />
                        <span>Spin Lucky Wheel!</span>
                      </button>
                    )}

                    {state.turnPhase === 'debt_resolution' && (
                      <div className="flex flex-col items-center gap-1.5">
                        <p className="text-xs text-rose-300 font-medium text-center">
                          You owe ${state.debtAmount}. Sell buildings, mortgage properties, or declare bankruptcy.
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!canPayDebt}
                            onClick={onPayDebt}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            <span>Pay ${state.debtAmount}</span>
                          </button>
                          <button
                            type="button"
                            onClick={onDeclareBankruptcy}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                          >
                            <Flag className="w-4 h-4" />
                            <span>Bankrupt</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {state.turnPhase === 'turn_end_ready' && (
                      <button
                        type="button"
                        onClick={onEndTurn}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] active:scale-[0.98] text-white font-bold text-sm shadow-[0_6px_20px_rgba(123,108,246,0.4)] transition-all cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>
                          {state.lastRollWasDoubles && !currentPlayer.inPrison
                            ? 'Roll doubles again'
                            : 'End turn'}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {state.turnPhase === 'auction' && state.auction && auctionTile && (
                  <button
                    type="button"
                    onClick={onOpenAuctionModal}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#13101d] font-bold text-xs sm:text-sm shadow transition-colors cursor-pointer"
                  >
                    <Gavel className="w-4 h-4" />
                    <span>
                      Auction Live: {auctionTile.name} (${state.auction.highestBid})
                    </span>
                  </button>
                )}

                {/* Drawn Card Banner */}
                {state.lastDrawnCard && !isRolling && (
                  <div className="w-full max-w-sm rounded-lg bg-[#211b33] border border-[#382f54] px-3 py-2 text-center">
                    <div className="text-[11px] font-bold text-[#a99eff] uppercase tracking-wider">
                      {state.lastDrawnCard.deck === 'surprise' ? 'Surprise' : 'Treasure'} ·{' '}
                      {state.lastDrawnCard.title}
                    </div>
                    <div className="text-xs text-slate-200 mt-0.5">
                      {state.lastDrawnCard.description}
                    </div>
                  </div>
                )}

                {/* Wheel Outcome Banner */}
                {state.lastWheelOutcome && !isRolling && (
                  <div className="w-full max-w-sm rounded-lg bg-[#162724] border border-emerald-500/40 px-3 py-2 text-center">
                    <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                      Lucky Wheel · {state.lastWheelOutcome.label}
                    </div>
                    <div className="text-xs text-slate-200 mt-0.5">
                      {state.lastWheelOutcome.description}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Center Scrollable Action Log Feed */}
          {sideLength >= 9 && (
            <div className="w-full max-w-md min-h-0 flex flex-col justify-start overflow-hidden">
              {state.rules.vacationCash && state.vacationPot > 0 && (
                <div className="mb-2 mx-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#201b30] border border-[#322a4a] text-xs font-semibold text-emerald-400 tabular-nums">
                  <Palmtree className="w-3.5 h-3.5" />
                  <span>Vacation cash pot: ${state.vacationPot}</span>
                </div>
              )}

              <div
                data-testid="game-log"
                className="w-full max-h-[145px] sm:max-h-[180px] overflow-y-auto px-2 py-1 space-y-1.5 text-center"
              >
                {state.logs.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-center gap-1.5 text-xs text-slate-300 leading-snug ${
                      idx === 0 ? 'animate-log-entry' : ''
                    }`}
                  >
                    <LogIcon icon={entry.icon} />
                    <span>
                      {entry.playerName && (
                        <strong className="font-bold text-white mr-1">
                          {entry.playerName}
                        </strong>
                      )}
                      <span className="text-slate-300">{entry.text}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
