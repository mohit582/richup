import {
  BOARD_MAP_LIST,
  GROUP_COLORS,
  getBoardConfig,
  getBoardTile,
} from '../game/board';
import { getCurrentPlayer, getPlayerById, getPlayerPropertyIds } from '../game/engine';
import type { BoardMapId, GameRules, GameState } from '../game/types';

interface RightSidebarProps {
  state: GameState;
  humanPlayerId: string;
  cashDeltas: Record<string, number>;
  onUpdateRules: (patch: Partial<GameRules>) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onKickPlayer: (playerId: string) => void;
  onOpenAppearance: () => void;
  onBankruptClick: () => void;
  onCreateTradeClick: () => void;
  onInspectTrade: (tradeId: string) => void;
  onInspectProperty: (tileId: number) => void;
}

function ToggleButton({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      disabled={disabled}
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`pt-tg${checked ? ' on' : ''}`}
    />
  );
}

export function RightSidebar({
  state,
  humanPlayerId,
  cashDeltas,
  onUpdateRules,
  onAddBot,
  onRemoveBot,
  onKickPlayer,
  onOpenAppearance,
  onBankruptClick,
  onCreateTradeClick,
  onInspectTrade,
  onInspectProperty,
}: RightSidebarProps) {
  const humanPlayer = getPlayerById(state, humanPlayerId);
  const isHost = Boolean(humanPlayer?.isHost);
  const currentPlayer = getCurrentPlayer(state);
  const humanProperties = getPlayerPropertyIds(state, humanPlayerId);
  const pendingTrades = state.trades.filter((t) => t.status === 'pending');
  const activeBoard = getBoardConfig(state.rules.boardMap);

  if (state.status === 'lobby') {
    const startingCashOptions = Array.from(
      new Set([500, 1000, 1500, 2000, 2500, 3000, 5000, 7500, state.rules.startingCash]),
    ).sort((a, b) => a - b);

    return (
      <aside className="pt-aside pt-aside-right">
        {/* Roster Card */}
        <div className="pt-card space-y-1">
          {humanPlayer ? (
            <div className="pt-pr">
              <i className="pt-dot" style={{ backgroundColor: humanPlayer.color }} />
              <span className="font-semibold truncate">{humanPlayer.name}</span>
              {humanPlayer.isHost && <span className="pt-badge shrink-0">👑 Host</span>}
              <button
                type="button"
                onClick={onOpenAppearance}
                className="pt-btn ml-auto text-[11px] py-1 px-2 shrink-0"
              >
                Appearance
              </button>
            </div>
          ) : (
            <div className="text-xs text-[var(--mt)]">
              Players ({state.players.length}/{state.rules.maxPlayers})
            </div>
          )}

          {state.players
            .filter((p) => p.id !== humanPlayerId)
            .map((player) => (
              <div key={player.id} className="pt-pr">
                <i className="pt-dot" style={{ backgroundColor: player.color }} />
                <span className="truncate">{player.name}</span>
                {player.isHost && <span className="pt-badge shrink-0">👑</span>}
                {!player.isBot && (
                  <span className="pt-badge text-emerald-300 shrink-0">Player</span>
                )}
                {isHost && player.isBot && (
                  <button
                    type="button"
                    onClick={() => onRemoveBot(player.id)}
                    aria-label={`Remove ${player.name}`}
                    className="pt-btn ml-auto py-0 px-2 text-xs shrink-0"
                  >
                    ✕
                  </button>
                )}
                {isHost && !player.isBot && (
                  <button
                    type="button"
                    onClick={() => onKickPlayer(player.id)}
                    aria-label={`Kick ${player.name}`}
                    title={`Kick ${player.name} from room`}
                    className="pt-btn ml-auto py-0 px-2 text-xs text-rose-300 shrink-0"
                  >
                    Kick
                  </button>
                )}
              </div>
            ))}

          {isHost && state.players.length < state.rules.maxPlayers && (
            <div className="pt-1.5">
              <button type="button" onClick={onAddBot} className="pt-btn text-xs">
                + Add bot ({state.players.length}/{state.rules.maxPlayers})
              </button>
            </div>
          )}
        </div>

        {/* Game Settings & Gameplay Rules Card */}
        <div className="pt-card">
          <h4 className="pt-card-title">Game settings</h4>

          <div className="pt-set">
            <div>
              <div>Maximum players</div>
              <small>How many players can join</small>
            </div>
            <select
              aria-label="Maximum players"
              disabled={!isHost}
              value={state.rules.maxPlayers}
              onChange={(e) => onUpdateRules({ maxPlayers: Number(e.target.value) })}
              className="pt-select text-xs"
            >
              {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-set">
            <div>
              <div>Private room</div>
              <small>Only reachable by the room link</small>
            </div>
            <ToggleButton
              label="Private room"
              disabled={!isHost}
              checked={state.rules.privateRoom}
              onChange={(v) => onUpdateRules({ privateRoom: v })}
            />
          </div>

          <div className="pt-set">
            <div>
              <div>
                Allow bots to join <span className="pt-badge">Beta</span>
              </div>
              <small>Bots fill empty seats on start</small>
            </div>
            <ToggleButton
              label="Allow bots to join"
              disabled={!isHost}
              checked={state.rules.allowBots}
              onChange={(v) => onUpdateRules({ allowBots: v })}
            />
          </div>

          <div className="pt-set">
            <div className="min-w-0">
              <div>Board map</div>
              <small className="truncate">{activeBoard.subtitle}</small>
            </div>
            <select
              aria-label="Board map"
              disabled={!isHost}
              value={state.rules.boardMap}
              onChange={(e) => onUpdateRules({ boardMap: e.target.value as BoardMapId })}
              className="pt-select text-xs font-semibold"
            >
              {BOARD_MAP_LIST.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <h4 className="pt-card-title mt-3.5">Gameplay rules</h4>

          <div className="pt-set">
            <div>
              <div>x2 rent on full-set properties</div>
              <small>If a player owns a full set, base rent is doubled</small>
            </div>
            <ToggleButton
              label="x2 rent on full-set properties"
              disabled={!isHost}
              checked={state.rules.doubleRentOnFullSet}
              onChange={(v) => onUpdateRules({ doubleRentOnFullSet: v })}
            />
          </div>

          <div className="pt-set">
            <div>
              <div>Vacation cash</div>
              <small>Taxes go to Vacation; whoever lands there collects them</small>
            </div>
            <ToggleButton
              label="Vacation cash"
              disabled={!isHost}
              checked={state.rules.vacationCash}
              onChange={(v) => onUpdateRules({ vacationCash: v })}
            />
          </div>

          <div className="pt-set">
            <div>
              <div>Auction</div>
              <small>Skipped properties go to live auction</small>
            </div>
            <ToggleButton
              label="Auction"
              disabled={!isHost}
              checked={state.rules.allowAuction}
              onChange={(v) => onUpdateRules({ allowAuction: v })}
            />
          </div>

          <div className="pt-set">
            <div>
              <div>Don’t collect rent while in prison</div>
              <small>Rent isn’t collected from owners in prison</small>
            </div>
            <ToggleButton
              label="Don't collect rent while in prison"
              disabled={!isHost}
              checked={state.rules.dontCollectRentInPrison}
              onChange={(v) => onUpdateRules({ dontCollectRentInPrison: v })}
            />
          </div>

          <div className="pt-set">
            <div>
              <div>Mortgage</div>
              <small>Mortgage properties for 50% of their cost</small>
            </div>
            <ToggleButton
              label="Mortgage"
              disabled={!isHost}
              checked={state.rules.allowMortgage}
              onChange={(v) => onUpdateRules({ allowMortgage: v })}
            />
          </div>

          <div className="pt-set">
            <div>
              <div>Even build</div>
              <small>Houses must be built evenly within a set</small>
            </div>
            <ToggleButton
              label="Even build"
              disabled={!isHost}
              checked={state.rules.evenBuild}
              onChange={(v) => onUpdateRules({ evenBuild: v })}
            />
          </div>

          <div className="pt-set">
            <div>
              <div>Starting cash</div>
              <small>Money each player starts with</small>
            </div>
            <select
              aria-label="Starting cash"
              disabled={!isHost}
              value={state.rules.startingCash}
              onChange={(e) => onUpdateRules({ startingCash: Number(e.target.value) })}
              className="pt-select text-xs tabular-nums"
            >
              {startingCashOptions.map((amt) => (
                <option key={amt} value={amt}>
                  ${amt}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-set">
            <div>
              <div>Randomize player order</div>
              <small>Shuffle turn order at the start</small>
            </div>
            <ToggleButton
              label="Randomize player order"
              disabled={!isHost}
              checked={state.rules.randomizePlayerOrder}
              onChange={(v) => onUpdateRules({ randomizePlayerOrder: v })}
            />
          </div>
        </div>
      </aside>
    );
  }

  // Active Playing / Game Over Sidebar
  const orderedPlayers = state.turnOrder
    .map((id) => getPlayerById(state, id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <aside className="pt-aside pt-aside-right">
      {/* Players + Bankrupt + Trades */}
      <div className="pt-card space-y-1">
        {orderedPlayers.map((player) => {
          const isTurn = currentPlayer?.id === player.id && state.status === 'playing';
          const isYou = player.id === humanPlayerId;
          return (
            <div
              key={player.id}
              className={`pt-pr${isTurn ? ' act' : ''}${player.bankrupt ? ' dead' : ''}`}
            >
              <i className="pt-dot" style={{ backgroundColor: player.color }} />
              <span className="truncate font-semibold">{player.name}</span>
              {isYou && <span className="pt-badge text-[10px]">You</span>}
              {player.inPrison && !player.bankrupt && <span title="In Prison">🔒</span>}
              <span className="ml-auto flex items-center gap-1.5 shrink-0 tabular-nums">
                {cashDeltas[player.id] !== undefined && cashDeltas[player.id] !== 0 && (
                  <span
                    className={`text-[11px] font-bold animate-cash-delta ${
                      cashDeltas[player.id] > 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {cashDeltas[player.id] > 0
                      ? `+$${cashDeltas[player.id]}`
                      : `-$${Math.abs(cashDeltas[player.id])}`}
                  </span>
                )}
                <span>{player.bankrupt ? 'Out' : `$${player.cash.toLocaleString()}`}</span>
                {isHost && !isYou && state.status === 'playing' && (
                  <button
                    type="button"
                    onClick={() => onKickPlayer(player.id)}
                    aria-label={`Kick ${player.name}`}
                    title={`Kick ${player.name}`}
                    className="pt-btn py-0 px-1.5 text-[10px] text-rose-300"
                  >
                    ✕
                  </button>
                )}
              </span>
            </div>
          );
        })}

        {state.status === 'playing' && humanPlayer && !humanPlayer.bankrupt && (
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onBankruptClick}
              className="pt-btn pt-btn-danger text-xs"
            >
              ⚑ Bankrupt
            </button>
          </div>
        )}

        <div className="flex items-center justify-between pt-2.5 mt-2 text-[var(--mt)]">
          <span>Trades</span>
          {state.status === 'playing' && humanPlayer && !humanPlayer.bankrupt && (
            <button
              type="button"
              onClick={onCreateTradeClick}
              className="pt-btn pt-btn-pri text-xs py-1 px-2.5"
            >
              ＋ Create
            </button>
          )}
        </div>

        {pendingTrades.length > 0 && (
          <div className="space-y-1 pt-1">
            {pendingTrades.map((trade) => {
              const from = getPlayerById(state, trade.fromPlayerId);
              const to = getPlayerById(state, trade.toPlayerId);
              return (
                <button
                  key={trade.id}
                  type="button"
                  onClick={() => onInspectTrade(trade.id)}
                  className="pt-btn w-full flex items-center justify-between text-xs py-1.5"
                >
                  <span className="truncate">
                    {from?.name} ↔ {to?.name}
                  </span>
                  <span className="text-[11px] text-[#a99eff]">View</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* My Properties */}
      <div className="pt-card flex-1 min-h-[140px] flex flex-col">
        <div className="flex items-center justify-between mb-1.5 text-[var(--mt)]">
          <span>My properties ({humanProperties.length})</span>
          {humanPlayer && humanPlayer.getOutOfPrisonCards > 0 && (
            <span className="text-[11px] text-emerald-400 font-semibold">
              {humanPlayer.getOutOfPrisonCards} Free Card
            </span>
          )}
        </div>

        {humanProperties.length === 0 ? (
          <div className="text-xs text-[var(--mt)] text-center py-4">
            No properties owned yet
          </div>
        ) : (
          <div className="space-y-0.5 overflow-y-auto">
            {humanProperties.map((tileId) => {
              const tile = getBoardTile(state.rules.boardMap, tileId);
              const prop = state.properties[tileId];
              if (!tile || !prop) return null;
              const accent =
                tile.colorHex ?? (tile.group ? GROUP_COLORS[tile.group] : '#94a3b8');
              return (
                <button
                  key={tileId}
                  type="button"
                  onClick={() => onInspectProperty(tileId)}
                  className="pt-pr w-full text-left bg-transparent border-0 hover:bg-[var(--pn2)] cursor-pointer text-[var(--tx)]"
                >
                  <i className="pt-dot" style={{ backgroundColor: accent }} />
                  <span
                    className={`truncate ${
                      prop.mortgaged ? 'line-through text-[var(--mt)]' : ''
                    }`}
                  >
                    {tile.name}
                  </span>
                  <span className="ml-auto text-xs text-[var(--mt)] tabular-nums">
                    {prop.houses > 0
                      ? prop.houses === 5
                        ? 'H · '
                        : `${prop.houses}h · `
                      : ''}
                    ${tile.price}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
