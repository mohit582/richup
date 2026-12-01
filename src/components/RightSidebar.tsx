import {
  Bot,
  Crown,
  Flag,
  Handshake,
  Home,
  Lock,
  Plus,
  Sparkles,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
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

function ToggleSwitch({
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
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        checked ? 'bg-[#7b6cf6]' : 'bg-[#342c4c]'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-4.5' : 'translate-x-1'
        }`}
      />
    </button>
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
      <aside className="flex flex-col gap-3 w-full lg:w-[320px] xl:w-[345px] shrink-0 h-full min-h-0 overflow-y-auto pr-0.5">
        {/* Top Lobby Roster + Change Appearance */}
        <div className="rounded-xl bg-[#1e192d] border border-[#2c2542] p-3 space-y-2.5">
          {humanPlayer ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-4 h-4 rounded-full border-2 border-white shrink-0"
                  style={{ backgroundColor: humanPlayer.color }}
                />
                <span className="text-sm font-bold text-white truncate">
                  {humanPlayer.name}
                </span>
                {humanPlayer.isHost && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 shrink-0">
                    <Crown className="w-3 h-3" /> Host
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenAppearance}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#2a233d] hover:bg-[#362d4e] text-xs font-semibold text-slate-200 transition-colors cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#9d92ff]" />
                <span>Change appearance</span>
              </button>
            </div>
          ) : (
            <div className="text-xs font-semibold text-slate-300">
              Room players ({state.players.length}/{state.rules.maxPlayers})
            </div>
          )}

          <div className="space-y-1.5 pt-1 border-t border-[#2c2542]">
            {state.players
              .filter((p) => p.id !== humanPlayerId)
              .map((player) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#161224] border border-[#27203a]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/80 shrink-0"
                      style={{ backgroundColor: player.color }}
                    />
                    <span className="text-xs font-semibold text-slate-200 truncate">
                      {player.name}
                    </span>
                    {player.isHost && (
                      <Crown className="w-3 h-3 text-amber-400 shrink-0" aria-label="Host" />
                    )}
                    {player.isBot ? (
                      <Bot className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-label="Bot" />
                    ) : (
                      <span className="text-[10px] font-semibold text-emerald-400 shrink-0">
                        Player
                      </span>
                    )}
                  </div>
                  {isHost && player.isBot && (
                    <button
                      type="button"
                      onClick={() => onRemoveBot(player.id)}
                      aria-label={`Remove ${player.name}`}
                      className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-[#2a233d] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {isHost && !player.isBot && (
                    <button
                      type="button"
                      onClick={() => onKickPlayer(player.id)}
                      aria-label={`Kick ${player.name}`}
                      title={`Kick ${player.name} from room`}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 hover:text-white text-[11px] font-bold transition-colors cursor-pointer shrink-0"
                    >
                      <UserX className="w-3 h-3" />
                      <span>Kick</span>
                    </button>
                  )}
                </div>
              ))}

            {isHost && state.players.length < state.rules.maxPlayers && (
              <button
                type="button"
                onClick={onAddBot}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#241e37] hover:bg-[#2f2747] text-xs font-semibold text-[#a99eff] transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add Bot ({state.players.length}/{state.rules.maxPlayers})</span>
              </button>
            )}
          </div>
        </div>

        {/* Game Settings Card */}
        <div className="rounded-xl bg-[#1e192d] border border-[#2c2542] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-200">Game settings</h2>
            {!isHost && (
              <span className="text-[10px] text-slate-400">Host controls</span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Maximum players</div>
              <div className="text-[11px] text-slate-400">
                How many players can join the game
              </div>
            </div>
            <select
              aria-label="Maximum players"
              disabled={!isHost}
              value={state.rules.maxPlayers}
              onChange={(e) => onUpdateRules({ maxPlayers: Number(e.target.value) })}
              className="bg-[#141020] border border-[#2d2644] rounded-lg px-2.5 py-1 text-xs font-bold text-white focus:outline-none focus:border-[#7b6cf6] cursor-pointer disabled:opacity-50"
            >
              {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Private room</div>
              <div className="text-[11px] text-slate-400">
                Private rooms can be accessed via room URL only
              </div>
            </div>
            <ToggleSwitch
              label="Private room"
              disabled={!isHost}
              checked={state.rules.privateRoom}
              onChange={(v) => onUpdateRules({ privateRoom: v })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Allow bots to join</div>
              <div className="text-[11px] text-slate-400">
                Bots fill empty seats when enabled
              </div>
            </div>
            <ToggleSwitch
              label="Allow bots to join"
              disabled={!isHost}
              checked={state.rules.allowBots}
              onChange={(v) => onUpdateRules({ allowBots: v })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white">Board map</div>
              <div className="text-[11px] text-slate-400 truncate">
                {activeBoard.subtitle}
              </div>
            </div>
            <select
              aria-label="Board map"
              disabled={!isHost}
              value={state.rules.boardMap}
              onChange={(e) => onUpdateRules({ boardMap: e.target.value as BoardMapId })}
              className="bg-[#141020] border border-[#2d2644] rounded-lg px-2 py-1 text-xs font-bold text-[#a99eff] focus:outline-none focus:border-[#7b6cf6] cursor-pointer disabled:opacity-60"
            >
              {BOARD_MAP_LIST.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Gameplay Rules Card */}
        <div className="rounded-xl bg-[#1e192d] border border-[#2c2542] p-3.5 space-y-3">
          <h2 className="text-xs font-bold text-slate-200 text-center">Gameplay rules</h2>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">
                x2 rent on full-set properties
              </div>
              <div className="text-[11px] text-slate-400">
                Double base rent when owning a full color set
              </div>
            </div>
            <ToggleSwitch
              label="x2 rent on full-set properties"
              disabled={!isHost}
              checked={state.rules.doubleRentOnFullSet}
              onChange={(v) => onUpdateRules({ doubleRentOnFullSet: v })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Vacation cash</div>
              <div className="text-[11px] text-slate-400">
                Landing on Vacation collects all tax &amp; bank fees
              </div>
            </div>
            <ToggleSwitch
              label="Vacation cash"
              disabled={!isHost}
              checked={state.rules.vacationCash}
              onChange={(v) => onUpdateRules({ vacationCash: v })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Auction</div>
              <div className="text-[11px] text-slate-400">
                Skipped unowned properties go to live auction
              </div>
            </div>
            <ToggleSwitch
              label="Auction"
              disabled={!isHost}
              checked={state.rules.allowAuction}
              onChange={(v) => onUpdateRules({ allowAuction: v })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">
                Don&apos;t collect rent while in prison
              </div>
              <div className="text-[11px] text-slate-400">
                Owners in prison skip rent collection
              </div>
            </div>
            <ToggleSwitch
              label="Don't collect rent while in prison"
              disabled={!isHost}
              checked={state.rules.dontCollectRentInPrison}
              onChange={(v) => onUpdateRules({ dontCollectRentInPrison: v })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Mortgage</div>
              <div className="text-[11px] text-slate-400">
                Mortgage properties to earn 50% of their cost
              </div>
            </div>
            <ToggleSwitch
              label="Mortgage"
              disabled={!isHost}
              checked={state.rules.allowMortgage}
              onChange={(v) => onUpdateRules({ allowMortgage: v })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Even build</div>
              <div className="text-[11px] text-slate-400">
                Houses and hotels must be built and sold evenly
              </div>
            </div>
            <ToggleSwitch
              label="Even build"
              disabled={!isHost}
              checked={state.rules.evenBuild}
              onChange={(v) => onUpdateRules({ evenBuild: v })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Starting cash</div>
              <div className="text-[11px] text-slate-400">
                How much money players start the game with
              </div>
            </div>
            <select
              aria-label="Starting cash"
              disabled={!isHost}
              value={state.rules.startingCash}
              onChange={(e) => onUpdateRules({ startingCash: Number(e.target.value) })}
              className="bg-[#141020] border border-[#2d2644] rounded-lg px-2 py-1 text-xs font-bold text-white tabular-nums focus:outline-none focus:border-[#7b6cf6] cursor-pointer disabled:opacity-50"
            >
              {startingCashOptions.map((amt) => (
                <option key={amt} value={amt}>
                  ${amt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Randomize player order</div>
              <div className="text-[11px] text-slate-400">
                Randomly reorder players at start of game
              </div>
            </div>
            <ToggleSwitch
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
    <aside className="flex flex-col gap-3 w-full lg:w-[320px] xl:w-[345px] shrink-0 h-full min-h-0 overflow-y-auto pr-0.5">
      <div className="rounded-xl bg-[#1e192d] border border-[#2c2542] p-2.5 space-y-1.5">
        {orderedPlayers.map((player) => {
          const isTurn = currentPlayer?.id === player.id && state.status === 'playing';
          const isYou = player.id === humanPlayerId;
          return (
            <div
              key={player.id}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg transition-colors ${
                player.bankrupt
                  ? 'bg-[#171324] opacity-45'
                  : isTurn
                    ? 'bg-[#2b2442] ring-1 ring-[#7b6cf6]/70'
                    : 'bg-[#171324]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-4 h-4 rounded-full border-2 border-white shrink-0 shadow"
                  style={{ backgroundColor: player.color }}
                />
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`text-xs sm:text-sm font-bold truncate ${
                      player.bankrupt ? 'line-through text-slate-400' : 'text-white'
                    }`}
                  >
                    {player.name}
                  </span>
                  {isYou && (
                    <span className="text-[10px] font-semibold text-[#a99eff] shrink-0">
                      (You)
                    </span>
                  )}
                  {player.inPrison && !player.bankrupt && (
                    <Lock className="w-3 h-3 text-amber-400 shrink-0" aria-label="In Prison" />
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {cashDeltas[player.id] !== undefined && cashDeltas[player.id] !== 0 && (
                  <span
                    className={`text-[11px] font-extrabold tabular-nums animate-cash-delta ${
                      cashDeltas[player.id] > 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {cashDeltas[player.id] > 0
                      ? `+$${cashDeltas[player.id]}`
                      : `-$${Math.abs(cashDeltas[player.id])}`}
                  </span>
                )}
                <span className="text-xs sm:text-sm font-bold text-white tabular-nums">
                  {player.bankrupt ? 'Bankrupt' : `$${player.cash.toLocaleString()}`}
                </span>
                {isHost && !isYou && state.status === 'playing' && (
                  <button
                    type="button"
                    onClick={() => onKickPlayer(player.id)}
                    aria-label={`Kick ${player.name}`}
                    title={`Kick ${player.name}`}
                    className="p-1 rounded-md text-slate-400 hover:text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer"
                  >
                    <UserX className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {state.status === 'playing' && humanPlayer && !humanPlayer.bankrupt && (
        <button
          type="button"
          onClick={onBankruptClick}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#e5484d] hover:bg-[#d1393e] text-white font-bold text-sm shadow transition-colors cursor-pointer"
        >
          <Flag className="w-4 h-4 fill-current" />
          <span>Bankrupt</span>
        </button>
      )}

      {/* Trades Panel */}
      <div className="rounded-xl bg-[#1e192d] border border-[#2c2542] p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-200">Trades</h2>
          {state.status === 'playing' && humanPlayer && !humanPlayer.bankrupt && (
            <button
              type="button"
              onClick={onCreateTradeClick}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create</span>
            </button>
          )}
        </div>

        {pendingTrades.length === 0 ? (
          <p className="text-[11px] text-slate-500">No active trades</p>
        ) : (
          <div className="space-y-1.5">
            {pendingTrades.map((trade) => {
              const from = getPlayerById(state, trade.fromPlayerId);
              const to = getPlayerById(state, trade.toPlayerId);
              return (
                <button
                  key={trade.id}
                  type="button"
                  onClick={() => onInspectTrade(trade.id)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#161224] hover:bg-[#261f3b] border border-[#2d2644] text-xs transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: from?.color }}
                    />
                    <span className="font-bold text-white truncate">{from?.name}</span>
                    <Handshake className="w-3.5 h-3.5 text-[#9d92ff] shrink-0" />
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: to?.color }}
                    />
                    <span className="font-bold text-white truncate">{to?.name}</span>
                  </div>
                  <span className="text-[11px] text-[#a99eff] font-semibold shrink-0">
                    View
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* My Properties List */}
      <div className="flex-1 min-h-[140px] rounded-xl bg-[#1e192d] border border-[#2c2542] p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-200">
            My properties ({humanProperties.length})
          </h2>
          {humanPlayer && humanPlayer.getOutOfPrisonCards > 0 && (
            <span className="text-[11px] font-semibold text-emerald-400">
              {humanPlayer.getOutOfPrisonCards} Free Card
            </span>
          )}
        </div>

        {humanProperties.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-xs text-slate-500 py-4">
            No properties owned yet
          </div>
        ) : (
          <div className="space-y-1.5 overflow-y-auto pr-0.5">
            {humanProperties.map((tileId) => {
              const tile = getBoardTile(state.rules.boardMap, tileId);
              const prop = state.properties[tileId];
              if (!tile || !prop) return null;
              const accent = tile.colorHex ?? (tile.group ? GROUP_COLORS[tile.group] : '#94A3B8');
              return (
                <button
                  key={tileId}
                  type="button"
                  onClick={() => onInspectProperty(tileId)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#161224] hover:bg-[#261f3b] border border-[#2d2644] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-white/25"
                      style={{ backgroundColor: accent }}
                    />
                    <span
                      className={`text-xs font-semibold truncate ${
                        prop.mortgaged ? 'text-slate-400 line-through' : 'text-white'
                      }`}
                    >
                      {tile.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {prop.houses > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-emerald-400">
                        <Home className="w-3 h-3" />
                        {prop.houses === 5 ? 'H' : prop.houses}
                      </span>
                    )}
                    {prop.mortgaged && (
                      <span className="text-[10px] font-bold text-amber-400">M</span>
                    )}
                    <span className="text-xs font-bold text-slate-300 tabular-nums">
                      ${tile.price}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
