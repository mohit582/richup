import { useEffect, useRef, useState } from 'react';
import { GROUP_COLORS, getBoardConfig, getBoardTile, getTileGridPosition } from '../game/board';
import {
  canBuildHouse,
  canMortgageProperty,
  canSellHouse,
  getCurrentPlayer,
  getPlayerById,
  getUnmortgageCost,
} from '../game/engine';
import type { GameState } from '../game/types';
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
  onSelectTile: (tileId: number | null) => void;
  onInspectDeedModal: (tileId: number) => void;
  onBuildHouse: (tileId: number) => void;
  onSellHouse: (tileId: number) => void;
  onMortgage: (tileId: number) => void;
  onUnmortgage: (tileId: number) => void;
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

const CORNER_WEIGHT = 1.5;

function trackCenterPercent(index1toN: number, sideLength: number): number {
  const middleCount = sideLength - 2;
  const totalWeight = CORNER_WEIGHT * 2 + middleCount;
  if (index1toN === 1) return ((CORNER_WEIGHT * 0.5) / totalWeight) * 100;
  if (index1toN === sideLength) {
    return ((CORNER_WEIGHT + middleCount + CORNER_WEIGHT * 0.5) / totalWeight) * 100;
  }
  return ((CORNER_WEIGHT + (index1toN - 2) + 0.5) / totalWeight) * 100;
}

const SPECIAL_POP_DESC: Record<string, string> = {
  start: 'Collect your salary every time you pass.',
  prison: 'Just visiting, or serving a skipped turn.',
  vacation: 'A quiet rest stop. With Vacation cash on, taxes pile up here.',
  go_to_prison: 'Go directly to prison and skip turns until free.',
  treasure: 'Draw a treasure chest card for bonuses or surprises.',
  surprise: 'Surprise! It could be a prize, a fee, movement, or prison.',
  wheel: 'Spin the Lucky Wheel for jackpots, free upgrades, or twists!',
};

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
  onInspectDeedModal,
  onBuildHouse,
  onSellHouse,
  onMortgage,
  onUnmortgage,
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

  // Floating #pop popover anchored next to clicked tile
  const [popPos, setPopPos] = useState<{ left: number; top: number } | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (selectedTileId === null) {
      setPopPos(null);
    }
  }, [selectedTileId]);

  useEffect(() => {
    if (selectedTileId === null) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('.pt-pop') || target.closest('.pt-tile')) return;
      onSelectTile(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSelectTile(null);
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedTileId, onSelectTile]);

  const handleTileClick = (tileId: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const popW = 224;
    const popH = 220;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const left =
      rect.right + 10 + popW < vw
        ? rect.right + 10
        : Math.max(8, rect.left - 10 - popW);
    const top = Math.min(Math.max(8, rect.top + rect.height / 2 - popH / 2), vh - popH - 8);
    setPopPos({ left, top });
    onSelectTile(tileId);
  };

  const selectedTile =
    selectedTileId !== null
      ? getBoardTile(state.rules.boardMap, selectedTileId)
      : undefined;
  const selectedProp =
    selectedTile && state.properties[selectedTile.id]
      ? state.properties[selectedTile.id]
      : undefined;
  const selectedOwner = selectedProp?.ownerId
    ? getPlayerById(state, selectedProp.ownerId)
    : undefined;
  const selectedAccent = selectedTile
    ? selectedOwner?.color ??
      selectedTile.colorHex ??
      (selectedTile.group ? GROUP_COLORS[selectedTile.group] : 'var(--ln)')
    : 'var(--ln)';

  const density =
    sideLength >= 13 ? 'compact' : sideLength <= 5 ? 'wide' : 'normal';

  return (
    <div className="w-full h-full flex items-center justify-center min-h-0 min-w-0">
      <div
        data-testid="monopoly-board"
        data-density={density}
        style={{
          gridTemplateColumns: `minmax(0, 1.5fr) repeat(${middleTracks}, minmax(0, 1fr)) minmax(0, 1.5fr)`,
          gridTemplateRows: `minmax(0, 1.5fr) repeat(${middleTracks}, minmax(0, 1fr)) minmax(0, 1.5fr)`,
        }}
        className="pt-board"
      >
        {/* All Perimeter Tiles */}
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
              onSelect={handleTileClick}
            />
          );
        })}

        {/* Persistent Smooth-Transition Player Tokens (.tk) */}
        {activePlayers.map((player) => {
          const pos = visualPositions[player.id] ?? player.position;
          const { row, col } = getTileGridPosition(pos, sideLength);
          const bucket = tileBuckets.get(pos) ?? [player.id];
          const j = bucket.indexOf(player.id);
          const m = bucket.length;
          const dx = m > 1 ? (j % 2 ? 7 : -7) : 0;
          const dy = m > 2 ? (j > 1 ? 7 : -7) : 0;
          const cornerYOffset = pos === 0 ? (sideLength <= 5 ? 3.2 : 1.8) : 0;
          const isMoving = movingPlayerId === player.id;
          const isTurn =
            state.status === 'playing' &&
            currentPlayer.id === player.id &&
            state.turnPhase !== 'game_over';

          return (
            <span
              key={player.id}
              title={player.name}
              style={{
                left: `${trackCenterPercent(col, sideLength)}%`,
                top: `${trackCenterPercent(row, sideLength) + cornerYOffset}%`,
                marginLeft: `calc(var(--s) / -2 + ${dx}px)`,
                marginTop: `calc(var(--s) / -2 + ${dy}px)`,
                backgroundColor: player.color,
                color: player.color,
              }}
              className={`pt-tk${isTurn ? ' act' : ''}${
                isMoving ? ' hop' : ''
              }`}
              data-step={isMoving ? moveStepTick : undefined}
            />
          );
        })}

        {/* Center Board Arena (#mid) */}
        <div
          style={{
            gridArea: `2 / 2 / ${sideLength} / ${sideLength}`,
          }}
          className="pt-mid"
        >
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--mt)] select-none">
            {board.name} · {board.tileCount} Spaces
          </div>

          <Dice3D dice={state.dice} rolling={isRolling} />

          <div className="flex flex-col items-center gap-2.5 w-full max-w-md">
            {state.status === 'lobby' && (
              <>
                {isHost ? (
                  <button
                    type="button"
                    data-start="true"
                    disabled={state.players.length < 2}
                    onClick={onStartGame}
                    className="pt-btn pt-btn-pri text-sm px-5 py-2 animate-pop-in"
                  >
                    ▶ Start Game
                  </button>
                ) : (
                  <div className="pt-badge px-3 py-1.5 text-xs">
                    Waiting for host to start the game…
                  </div>
                )}
                <div className="text-[11px] text-[var(--mt)] max-w-xs">
                  {board.mechanicSummary}
                </div>
                {isHost && state.players.length < 2 && (
                  <div className="text-[11px] text-amber-300">
                    Add at least 1 bot or invite another player to start
                  </div>
                )}
              </>
            )}

            {state.status === 'playing' && (
              <>
                <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold">
                  <i
                    className="pt-dot"
                    style={{ backgroundColor: currentPlayer.color }}
                  />
                  <span>
                    {currentPlayer.name} is{' '}
                    {isRolling
                      ? 'rolling…'
                      : isAnimating
                        ? 'moving…'
                        : 'playing…'}
                    {!isRolling &&
                    !isAnimating &&
                    state.lastRollWasDoubles &&
                    state.turnPhase === 'turn_end_ready'
                      ? ' (Doubles!)'
                      : ''}
                  </span>
                </div>

                {isHumanTurn && !isRolling && !isAnimating && (
                  <div className="flex flex-wrap items-center justify-center gap-2 animate-pop-in">
                    {state.turnPhase === 'waiting_for_roll' && (
                      <>
                        <button
                          type="button"
                          onClick={onRollDice}
                          className="pt-btn pt-btn-pri"
                        >
                          🎲{' '}
                          {currentPlayer.inPrison
                            ? 'Roll for doubles'
                            : 'Roll the dice'}
                        </button>
                        {currentPlayer.inPrison &&
                          currentPlayer.cash >= board.prisonBail && (
                            <button
                              type="button"
                              onClick={onPayPrisonFine}
                              className="pt-btn"
                            >
                              Pay ${board.prisonBail}
                            </button>
                          )}
                        {currentPlayer.inPrison &&
                          currentPlayer.getOutOfPrisonCards > 0 && (
                            <button
                              type="button"
                              onClick={onUsePrisonCard}
                              className="pt-btn pt-btn-pri"
                            >
                              Use Free Card
                            </button>
                          )}
                      </>
                    )}

                    {state.turnPhase === 'awaiting_buy_decision' && pendingTile && (
                      <>
                        <button
                          type="button"
                          disabled={!canAffordPending}
                          onClick={onBuyProperty}
                          className="pt-btn pt-btn-pri"
                        >
                          Buy {pendingTile.name} · ${pendingTile.price}
                        </button>
                        <button
                          type="button"
                          onClick={onAuctionProperty}
                          className="pt-btn"
                        >
                          {state.rules.allowAuction ? 'Auction' : 'Skip'}
                        </button>
                      </>
                    )}

                    {state.turnPhase === 'awaiting_wheel_spin' && (
                      <button
                        type="button"
                        onClick={onOpenWheelModal}
                        className="pt-btn pt-btn-pri"
                      >
                        🎡 Spin Lucky Wheel!
                      </button>
                    )}

                    {state.turnPhase === 'debt_resolution' && (
                      <div className="flex flex-col items-center gap-1.5">
                        <div className="text-xs text-rose-300">
                          You owe ${state.debtAmount}. Sell houses, mortgage, or declare bankruptcy.
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!canPayDebt}
                            onClick={onPayDebt}
                            className="pt-btn pt-btn-pri"
                          >
                            Pay ${state.debtAmount}
                          </button>
                          <button
                            type="button"
                            onClick={onDeclareBankruptcy}
                            className="pt-btn pt-btn-danger"
                          >
                            Bankrupt
                          </button>
                        </div>
                      </div>
                    )}

                    {state.turnPhase === 'turn_end_ready' && (
                      <button
                        type="button"
                        onClick={onEndTurn}
                        className="pt-btn pt-btn-pri"
                      >
                        ✓{' '}
                        {state.lastRollWasDoubles && !currentPlayer.inPrison
                          ? 'Roll doubles again'
                          : 'End turn'}
                      </button>
                    )}
                  </div>
                )}

                {state.turnPhase === 'auction' && state.auction && auctionTile && (
                  <button
                    type="button"
                    onClick={onOpenAuctionModal}
                    className="pt-btn pt-btn-pri animate-pop-in"
                  >
                    Auction: {auctionTile.name} (${state.auction.highestBid})
                  </button>
                )}

                {state.lastDrawnCard && !isRolling && (
                  <div className="pt-card py-2 px-3 max-w-xs text-center">
                    <div className="text-[11px] font-bold uppercase text-[#a99eff]">
                      {state.lastDrawnCard.deck === 'surprise'
                        ? 'Surprise'
                        : 'Treasure'}{' '}
                      · {state.lastDrawnCard.title}
                    </div>
                    <div className="text-[11px] text-[var(--tx)] mt-0.5">
                      {state.lastDrawnCard.description}
                    </div>
                  </div>
                )}

                {state.lastWheelOutcome && !isRolling && (
                  <div className="pt-card py-2 px-3 max-w-xs text-center">
                    <div className="text-[11px] font-bold uppercase text-emerald-400">
                      Lucky Wheel · {state.lastWheelOutcome.label}
                    </div>
                    <div className="text-[11px] text-[var(--tx)] mt-0.5">
                      {state.lastWheelOutcome.description}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Center Scrollable Action Log (#log) */}
          {sideLength >= 9 && (
            <div className="w-full max-w-md min-h-0 flex flex-col items-center overflow-hidden">
              {state.rules.vacationCash && state.vacationPot > 0 && (
                <div className="pt-badge mb-1.5 text-emerald-300 font-semibold tabular-nums">
                  🏝️ Vacation cash pot: ${state.vacationPot}
                </div>
              )}

              <div
                data-testid="game-log"
                className="w-full max-h-[135px] sm:max-h-[165px] overflow-y-auto px-2 text-[11px] text-[var(--mt)] space-y-0.5"
              >
                {state.logs.map((entry, idx) => (
                  <div
                    key={entry.id}
                    style={{ opacity: Math.max(0.28, 1 - idx * 0.11) }}
                    className={idx === 0 ? 'animate-log-entry' : ''}
                  >
                    {entry.playerName && (
                      <strong className="text-[var(--tx)] mr-1">
                        {entry.playerName}
                      </strong>
                    )}
                    <span>{entry.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Tile Info Popover (#pop) beside clicked tile */}
      {selectedTile && popPos && (
        <div
          ref={popRef}
          id="pop"
          role="dialog"
          aria-label={selectedTile.name}
          style={{ left: `${popPos.left}px`, top: `${popPos.top}px` }}
          className="pt-pop"
        >
          <i
            className="pt-pop-bar"
            style={{ backgroundColor: selectedAccent }}
          />
          <div className="pt-pop-body">
            <h5>{selectedTile.name}</h5>

            {selectedTile.price !== undefined ? (
              <>
                <div className="pt-kv">
                  <span>Price</span>
                  <b>${selectedTile.price}</b>
                </div>
                <div className="pt-kv">
                  <span>Rent</span>
                  <b>
                    {selectedTile.type === 'airport'
                      ? '$25 × airports'
                      : selectedTile.type === 'utility'
                        ? '4× dice (10× both)'
                        : selectedTile.rents
                          ? `$${selectedTile.rents[0]}${
                              state.rules.doubleRentOnFullSet
                                ? ` · $${selectedTile.rents[0] * 2} set`
                                : ''
                            }`
                          : '—'}
                  </b>
                </div>
                <div className="pt-kv">
                  <span>Owner</span>
                  <b>{selectedOwner ? selectedOwner.name : 'Bank'}</b>
                </div>
                {selectedProp && selectedProp.houses > 0 && (
                  <div className="pt-kv">
                    <span>Buildings</span>
                    <b>
                      {selectedProp.houses === 5
                        ? 'Hotel'
                        : `${selectedProp.houses} house(s)`}
                    </b>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {selectedOwner?.id === humanPlayerId &&
                    selectedTile.type === 'property' && (
                      <>
                        {canBuildHouse(state, humanPlayerId, selectedTile.id).ok && (
                          <button
                            type="button"
                            onClick={() => onBuildHouse(selectedTile.id)}
                            className="pt-btn pt-btn-pri text-[11px] py-1 px-2"
                          >
                            + Build (${selectedTile.houseCost})
                          </button>
                        )}
                        {canSellHouse(state, humanPlayerId, selectedTile.id).ok && (
                          <button
                            type="button"
                            onClick={() => onSellHouse(selectedTile.id)}
                            className="pt-btn text-[11px] py-1 px-2"
                          >
                            - Sell
                          </button>
                        )}
                      </>
                    )}

                  {selectedOwner?.id === humanPlayerId &&
                    state.rules.allowMortgage &&
                    selectedProp &&
                    (selectedProp.mortgaged ? (
                      <button
                        type="button"
                        disabled={
                          (humanPlayer?.cash ?? 0) <
                          getUnmortgageCost(selectedTile.id, state.rules.boardMap)
                        }
                        onClick={() => onUnmortgage(selectedTile.id)}
                        className="pt-btn text-[11px] py-1 px-2"
                      >
                        Unmortgage
                      </button>
                    ) : canMortgageProperty(state, humanPlayerId, selectedTile.id)
                        .ok ? (
                      <button
                        type="button"
                        onClick={() => onMortgage(selectedTile.id)}
                        className="pt-btn text-[11px] py-1 px-2"
                      >
                        Mortgage
                      </button>
                    ) : null)}

                  <button
                    type="button"
                    onClick={() => {
                      const tid = selectedTile.id;
                      onSelectTile(null);
                      onInspectDeedModal(tid);
                    }}
                    className="pt-btn text-[11px] py-1 px-2 ml-auto"
                  >
                    Deed
                  </button>
                </div>
              </>
            ) : (
              <p>
                {selectedTile.type === 'tax'
                  ? selectedTile.taxRate
                    ? `Pay ${Math.round(selectedTile.taxRate * 100)}% of your cash.`
                    : `Pay $${selectedTile.taxFlat ?? 75}.`
                  : selectedTile.type === 'start'
                    ? `Collect $${board.startSalary} every time you pass.`
                    : SPECIAL_POP_DESC[selectedTile.type] ?? selectedTile.name}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
