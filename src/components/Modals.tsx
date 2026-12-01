import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Crown,
  Disc3,
  Flag,
  Gavel,
  Minus,
  Plus,
  RotateCcw,
  Trophy,
  X,
} from 'lucide-react';
import {
  GROUP_COLORS,
  GROUP_LABELS,
  PLAYER_COLORS,
  WHEEL_OUTCOMES,
  getBoardConfig,
  getBoardTile,
} from '../game/board';
import {
  canBuildHouse,
  canMortgageProperty,
  canSellHouse,
  getPlayerById,
  getPlayerNetWorth,
  getPlayerPropertyIds,
  getUnmortgageCost,
  ownsFullSet,
} from '../game/engine';
import type { GameState, TradeOffer } from '../game/types';
import { CountryFlag, TileSpecialIcon } from './CountryFlag';

function ModalBackdrop({
  onClose,
  title,
  children,
  maxWidth = 'max-w-md',
}: {
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} rounded-2xl bg-[#1e192d] border border-[#352c52] shadow-[0_24px_70px_rgba(0,0,0,0.75)] overflow-hidden animate-modal-in`}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#2e2646]">
          <h2 className="text-base font-bold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#2d2544] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* 1. Property Deed & Management Modal */
export function PropertyDeedModal({
  state,
  tileId,
  humanPlayerId,
  onClose,
  onBuildHouse,
  onSellHouse,
  onMortgage,
  onUnmortgage,
}: {
  state: GameState;
  tileId: number;
  humanPlayerId: string;
  onClose: () => void;
  onBuildHouse: (tileId: number) => void;
  onSellHouse: (tileId: number) => void;
  onMortgage: (tileId: number) => void;
  onUnmortgage: (tileId: number) => void;
}) {
  const board = getBoardConfig(state.rules.boardMap);
  const tile = getBoardTile(state.rules.boardMap, tileId);
  if (!tile) return null;

  const prop = state.properties[tileId];
  const owner = prop?.ownerId ? getPlayerById(state, prop.ownerId) : undefined;
  const isOwner = owner?.id === humanPlayerId;
  const accent = tile.colorHex ?? (tile.group ? GROUP_COLORS[tile.group] : '#7b6cf6');
  const buildCheck = canBuildHouse(state, humanPlayerId, tileId);
  const sellCheck = canSellHouse(state, humanPlayerId, tileId);
  const mortgageCheck = canMortgageProperty(state, humanPlayerId, tileId);
  const unmortgageCost = getUnmortgageCost(tileId, state.rules.boardMap);
  const human = getPlayerById(state, humanPlayerId);
  const groupName = tile.groupLabel ?? (tile.group ? GROUP_LABELS[tile.group] : undefined) ?? tile.type;

  return (
    <ModalBackdrop title={tile.name} onClose={onClose} maxWidth="max-w-sm">
      <div className="space-y-4">
        <div className="rounded-xl overflow-hidden border border-[#342c4c] bg-[#161224]">
          <div
            className="px-4 py-3 flex items-center justify-between"
            style={{ backgroundColor: accent }}
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                {groupName}
              </div>
              <div className="text-lg font-extrabold text-white leading-tight">
                {tile.name}
              </div>
            </div>
            {tile.country ? (
              <CountryFlag country={tile.country} className="w-8 h-5 rounded shadow" />
            ) : (
              <TileSpecialIcon type={tile.type} name={tile.name} />
            )}
          </div>

          <div className="p-4 space-y-2 text-xs">
            {tile.price !== undefined && (
              <div className="flex justify-between text-slate-300">
                <span>Purchase price</span>
                <span className="font-bold text-white tabular-nums">${tile.price}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-300">
              <span>Owner</span>
              <span className="font-bold text-white flex items-center gap-1.5">
                {owner ? (
                  <>
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: owner.color }}
                    />
                    {owner.name}
                  </>
                ) : (
                  'Unowned'
                )}
              </span>
            </div>

            {tile.rents && (
              <div className="pt-2 border-t border-[#2a233d] space-y-1.5">
                <div className="flex justify-between text-slate-300">
                  <span>Base rent</span>
                  <span className="font-bold text-white tabular-nums">${tile.rents[0]}</span>
                </div>
                {state.rules.doubleRentOnFullSet && (
                  <div className="flex justify-between text-slate-300">
                    <span>Full set rent (×2)</span>
                    <span className="font-bold text-emerald-400 tabular-nums">
                      ${tile.rents[0] * 2}
                    </span>
                  </div>
                )}
                {[1, 2, 3, 4].map((h) => (
                  <div key={h} className="flex justify-between text-slate-300">
                    <span>With {h} house{h > 1 ? 's' : ''}</span>
                    <span className="font-bold text-white tabular-nums">
                      ${tile.rents![h]}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between text-slate-300">
                  <span>With hotel</span>
                  <span className="font-bold text-amber-300 tabular-nums">
                    ${tile.rents[5]}
                  </span>
                </div>
              </div>
            )}

            {tile.type === 'airport' && (
              <div className="pt-2 border-t border-[#2a233d] space-y-1 text-slate-300">
                <div className="flex justify-between">
                  <span>1 Airport</span>
                  <span className="font-bold text-white tabular-nums">$25</span>
                </div>
                <div className="flex justify-between">
                  <span>2 Airports</span>
                  <span className="font-bold text-white tabular-nums">$50</span>
                </div>
                <div className="flex justify-between">
                  <span>3 Airports</span>
                  <span className="font-bold text-white tabular-nums">$100</span>
                </div>
                <div className="flex justify-between">
                  <span>4 Airports</span>
                  <span className="font-bold text-white tabular-nums">$200</span>
                </div>
              </div>
            )}

            {tile.type === 'utility' && (
              <div className="pt-2 border-t border-[#2a233d] space-y-1 text-slate-300">
                <div className="flex justify-between">
                  <span>1 Utility owned</span>
                  <span className="font-bold text-white">4 × dice roll</span>
                </div>
                <div className="flex justify-between">
                  <span>2 Utilities owned</span>
                  <span className="font-bold text-white">10 × dice roll</span>
                </div>
              </div>
            )}

            {tile.price !== undefined && (
              <div className="pt-2 border-t border-[#2a233d] space-y-1 text-slate-400">
                {tile.houseCost && (
                  <div className="flex justify-between">
                    <span>House / Hotel cost</span>
                    <span className="font-semibold text-slate-200 tabular-nums">
                      ${tile.houseCost}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Mortgage value</span>
                  <span className="font-semibold text-slate-200 tabular-nums">
                    ${Math.floor(tile.price / 2)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {isOwner && prop && (
          <div className="space-y-2">
            {tile.type === 'property' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!buildCheck.ok}
                  title={buildCheck.reason}
                  onClick={() => onBuildHouse(tileId)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {prop.houses === 4 ? 'Build Hotel' : 'Build House'} ($
                    {tile.houseCost})
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!sellCheck.ok}
                  title={sellCheck.reason}
                  onClick={() => onSellHouse(tileId)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#2a233d] hover:bg-[#382f52] disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>Sell Building (+${Math.floor((tile.houseCost ?? 0) / 2)})</span>
                </button>
              </div>
            )}

            {!buildCheck.ok &&
              tile.type === 'property' &&
              tile.group &&
              !board.singleTileSet &&
              !ownsFullSet(state, humanPlayerId, tile.group) && (
                <p className="text-[11px] text-slate-400 text-center">
                  Collect all {groupName} properties to build houses.
                </p>
              )}

            {state.rules.allowMortgage && (
              <div className="pt-1">
                {prop.mortgaged ? (
                  <button
                    type="button"
                    disabled={(human?.cash ?? 0) < unmortgageCost}
                    onClick={() => onUnmortgage(tileId)}
                    className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Unmortgage for ${unmortgageCost}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!mortgageCheck.ok}
                    title={mortgageCheck.reason}
                    onClick={() => onMortgage(tileId)}
                    className="w-full py-2 px-3 rounded-lg bg-[#2a233d] hover:bg-[#382f52] disabled:opacity-40 text-amber-300 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Mortgage (+${Math.floor((tile.price ?? 0) / 2)})
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </ModalBackdrop>
  );
}

/* 2. Interactive Lucky Wheel Modal */
export function LuckyWheelModal({
  state,
  isHumanTurn,
  onSpin,
  onClose,
}: {
  state: GameState;
  isHumanTurn: boolean;
  onSpin: () => void;
  onClose: () => void;
}) {
  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);

  const outcome = state.lastWheelOutcome;

  useEffect(() => {
    if (outcome) {
      const idx = WHEEL_OUTCOMES.findIndex((o) => o.id === outcome.id);
      if (idx >= 0) {
        const sliceDeg = 360 / WHEEL_OUTCOMES.length;
        const targetAngle = 360 * 4 + (360 - (idx * sliceDeg + sliceDeg / 2));
        setSpinning(true);
        setRotationDeg(targetAngle);
        const timer = window.setTimeout(() => setSpinning(false), 1200);
        return () => window.clearTimeout(timer);
      }
    }
  }, [outcome]);

  const handleSpinClick = () => {
    if (spinning || state.turnPhase !== 'awaiting_wheel_spin') return;
    setSpinning(true);
    setRotationDeg((prev) => prev + 720);
    onSpin();
  };

  return (
    <ModalBackdrop title="Lucky Wheel" onClose={onClose} maxWidth="max-w-md">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-64 h-64 flex items-center justify-center">
          {/* Top Pointer */}
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow" />

          {/* Rotating Segmented Wheel */}
          <div
            style={{
              transform: `rotate(${rotationDeg}deg)`,
              transition: 'transform 1150ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="w-60 h-60 rounded-full border-4 border-amber-300/80 shadow-[0_0_40px_rgba(16,185,129,0.25)] overflow-hidden relative"
          >
            <svg viewBox="0 0 200 200" className="w-full h-full">
              {WHEEL_OUTCOMES.map((slice, idx) => {
                const total = WHEEL_OUTCOMES.length;
                const a1 = ((idx * 360) / total - 90) * (Math.PI / 180);
                const a2 = (((idx + 1) * 360) / total - 90) * (Math.PI / 180);
                const x1 = 100 + 100 * Math.cos(a1);
                const y1 = 100 + 100 * Math.sin(a1);
                const x2 = 100 + 100 * Math.cos(a2);
                const y2 = 100 + 100 * Math.sin(a2);
                const midAngle = (idx * 360) / total + 180 / total;
                return (
                  <g key={slice.id}>
                    <path
                      d={`M 100 100 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                      fill={slice.color}
                      stroke="#13101d"
                      strokeWidth="1.5"
                    />
                    <text
                      x="100"
                      y="32"
                      fill="#ffffff"
                      fontSize="8.5"
                      fontWeight="800"
                      textAnchor="middle"
                      transform={`rotate(${midAngle} 100 100)`}
                    >
                      {slice.label}
                    </text>
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="18" fill="#1e192d" stroke="#FACC15" strokeWidth="3" />
            </svg>
          </div>
        </div>

        {outcome && !spinning ? (
          <div className="w-full rounded-xl bg-[#162724] border border-emerald-500/40 p-3 text-center space-y-1">
            <div className="text-sm font-extrabold text-emerald-300">{outcome.label}</div>
            <p className="text-xs text-slate-200">{outcome.description}</p>
          </div>
        ) : (
          <p className="text-xs text-slate-300 text-center">
            Spin the casino wheel to win jackpots, free house upgrades, rival steals, or risk a penalty!
          </p>
        )}

        {state.turnPhase === 'awaiting_wheel_spin' && isHumanTurn ? (
          <button
            type="button"
            disabled={spinning}
            onClick={handleSpinClick}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm shadow transition-colors cursor-pointer"
          >
            <Disc3 className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
            <span>{spinning ? 'Spinning...' : 'Spin Now!'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-5 rounded-xl bg-[#7b6cf6] hover:bg-[#6a5be2] text-white font-bold text-sm transition-colors cursor-pointer"
          >
            Continue
          </button>
        )}
      </div>
    </ModalBackdrop>
  );
}

/* 3. Create Trade Modal */
export function CreateTradeModal({
  state,
  humanPlayerId,
  onClose,
  onSubmitTrade,
}: {
  state: GameState;
  humanPlayerId: string;
  onClose: () => void;
  onSubmitTrade: (offer: {
    toPlayerId: string;
    offerCash: number;
    requestCash: number;
    offerPropertyIds: number[];
    requestPropertyIds: number[];
  }) => void;
}) {
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);

  const human = getPlayerById(state, humanPlayerId)!;
  const partners = state.players.filter(
    (p) => p.id !== humanPlayerId && !p.bankrupt,
  );
  const partner = partnerId ? getPlayerById(state, partnerId) : undefined;

  if (!partner) {
    return (
      <ModalBackdrop title="Create a trade" onClose={onClose} maxWidth="max-w-sm">
        <div className="space-y-3">
          <p className="text-xs text-slate-300 text-center">
            Select a player to trade with:
          </p>
          <div className="space-y-2">
            {partners.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPartnerId(p.id)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#27203b] hover:bg-[#342b4e] border border-[#3a3058] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-4 h-4 rounded-full border-2 border-white shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="text-sm font-bold text-white">{p.name}</span>
                </div>
                <span className="text-xs font-semibold text-slate-300 tabular-nums">
                  ${p.cash.toLocaleString()}
                </span>
              </button>
            ))}
          </div>
        </div>
      </ModalBackdrop>
    );
  }

  const myTradableProps = getPlayerPropertyIds(state, human.id).filter(
    (id) => state.properties[id]?.houses === 0,
  );
  const partnerTradableProps = getPlayerPropertyIds(state, partner.id).filter(
    (id) => state.properties[id]?.houses === 0,
  );

  const toggleProp = (id: number, list: number[], setList: (v: number[]) => void) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const canSend =
    offerCash > 0 ||
    requestCash > 0 ||
    offerProps.length > 0 ||
    requestProps.length > 0;

  return (
    <ModalBackdrop title="Create a trade" onClose={onClose} maxWidth="max-w-xl">
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <div className="rounded-xl bg-[#161224] border border-[#2d2644] p-3.5 space-y-3">
            <div className="flex items-center justify-center gap-2">
              <span
                className="w-4 h-4 rounded-full border-2 border-white"
                style={{ backgroundColor: human.color }}
              />
              <span className="text-sm font-bold text-white">{human.name}</span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="range"
                  min={0}
                  max={human.cash}
                  value={offerCash}
                  onChange={(e) => setOfferCash(Number(e.target.value))}
                  aria-label="Offer cash slider"
                  className="flex-1 accent-[#7b6cf6] cursor-pointer"
                />
                <input
                  type="number"
                  min={0}
                  max={human.cash}
                  value={offerCash}
                  onChange={(e) =>
                    setOfferCash(Math.max(0, Math.min(human.cash, Number(e.target.value) || 0)))
                  }
                  aria-label="Offer cash amount"
                  className="w-20 bg-[#1e192d] border border-[#342c4c] rounded-lg px-2 py-1 text-xs font-bold text-white text-right tabular-nums"
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                <span>$0</span>
                <span>${human.cash.toLocaleString()}</span>
              </div>
            </div>

            <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1 border-t border-[#2a233d]">
              {myTradableProps.length === 0 ? (
                <p className="text-[11px] text-slate-500 text-center py-2">
                  No tradable properties
                </p>
              ) : (
                myTradableProps.map((id) => {
                  const tile = getBoardTile(state.rules.boardMap, id);
                  if (!tile) return null;
                  const selected = offerProps.includes(id);
                  const accent = tile.colorHex ?? (tile.group ? GROUP_COLORS[tile.group] : '#94A3B8');
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleProp(id, offerProps, setOfferProps)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#2f254f] border-[#7b6cf6] text-white'
                          : 'bg-[#1e192d] border-[#2d2644] text-slate-300 hover:bg-[#251f38]'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: accent }}
                        />
                        <span className="truncate font-semibold">{tile.name}</span>
                      </span>
                      <span className="font-bold tabular-nums">${tile.price}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#161224] border border-[#2d2644] p-3.5 space-y-3">
            <div className="flex items-center justify-center gap-2">
              <span
                className="w-4 h-4 rounded-full border-2 border-white"
                style={{ backgroundColor: partner.color }}
              />
              <span className="text-sm font-bold text-white">{partner.name}</span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="range"
                  min={0}
                  max={partner.cash}
                  value={requestCash}
                  onChange={(e) => setRequestCash(Number(e.target.value))}
                  aria-label="Request cash slider"
                  className="flex-1 accent-[#7b6cf6] cursor-pointer"
                />
                <input
                  type="number"
                  min={0}
                  max={partner.cash}
                  value={requestCash}
                  onChange={(e) =>
                    setRequestCash(
                      Math.max(0, Math.min(partner.cash, Number(e.target.value) || 0)),
                    )
                  }
                  aria-label="Request cash amount"
                  className="w-20 bg-[#1e192d] border border-[#342c4c] rounded-lg px-2 py-1 text-xs font-bold text-white text-right tabular-nums"
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                <span>$0</span>
                <span>${partner.cash.toLocaleString()}</span>
              </div>
            </div>

            <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1 border-t border-[#2a233d]">
              {partnerTradableProps.length === 0 ? (
                <p className="text-[11px] text-slate-500 text-center py-2">
                  No tradable properties
                </p>
              ) : (
                partnerTradableProps.map((id) => {
                  const tile = getBoardTile(state.rules.boardMap, id);
                  if (!tile) return null;
                  const selected = requestProps.includes(id);
                  const accent = tile.colorHex ?? (tile.group ? GROUP_COLORS[tile.group] : '#94A3B8');
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleProp(id, requestProps, setRequestProps)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#2f254f] border-[#7b6cf6] text-white'
                          : 'bg-[#1e192d] border-[#2d2644] text-slate-300 hover:bg-[#251f38]'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: accent }}
                        />
                        <span className="truncate font-semibold">{tile.name}</span>
                      </span>
                      <span className="font-bold tabular-nums">${tile.price}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => setPartnerId(null)}
            className="px-4 py-2 rounded-lg bg-[#2a233d] hover:bg-[#352c4d] text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
          >
            Back
          </button>
          <button
            type="button"
            disabled={!canSend}
            onClick={() =>
              onSubmitTrade({
                toPlayerId: partner.id,
                offerCash,
                requestCash,
                offerPropertyIds: offerProps,
                requestPropertyIds: requestProps,
              })
            }
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] disabled:opacity-40 text-white text-xs sm:text-sm font-bold shadow transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>Send trade</span>
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}

/* 4. Inspect Pending Trade Modal */
export function InspectTradeModal({
  state,
  trade,
  humanPlayerId,
  onClose,
  onAccept,
  onDecline,
}: {
  state: GameState;
  trade: TradeOffer;
  humanPlayerId: string;
  onClose: () => void;
  onAccept: (tradeId: string) => void;
  onDecline: (tradeId: string) => void;
}) {
  const from = getPlayerById(state, trade.fromPlayerId);
  const to = getPlayerById(state, trade.toPlayerId);
  const isRecipient = trade.toPlayerId === humanPlayerId;

  return (
    <ModalBackdrop title="Trade Offer" onClose={onClose} maxWidth="max-w-md">
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#161224] border border-[#2d2644] p-3 space-y-2">
            <div className="font-bold text-white flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: from?.color }}
              />
              {from?.name} offers:
            </div>
            <div className="text-emerald-400 font-bold tabular-nums">
              ${trade.offerCash.toLocaleString()}
            </div>
            {trade.offerPropertyIds.map((id) => (
              <div key={id} className="text-slate-200 font-semibold">
                • {getBoardTile(state.rules.boardMap, id)?.name}
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-[#161224] border border-[#2d2644] p-3 space-y-2">
            <div className="font-bold text-white flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: to?.color }}
              />
              {to?.name} gives:
            </div>
            <div className="text-emerald-400 font-bold tabular-nums">
              ${trade.requestCash.toLocaleString()}
            </div>
            {trade.requestPropertyIds.map((id) => (
              <div key={id} className="text-slate-200 font-semibold">
                • {getBoardTile(state.rules.boardMap, id)?.name}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => onDecline(trade.id)}
            className="px-4 py-2 rounded-lg bg-[#2a233d] hover:bg-rose-600/80 text-white font-semibold transition-colors cursor-pointer"
          >
            {isRecipient ? 'Decline' : 'Cancel trade'}
          </button>
          {isRecipient && (
            <button
              type="button"
              onClick={() => onAccept(trade.id)}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors cursor-pointer"
            >
              Accept trade
            </button>
          )}
        </div>
      </div>
    </ModalBackdrop>
  );
}

/* 5. Live Auction Modal */
export function AuctionModal({
  state,
  humanPlayerId,
  onClose,
  onBid,
  onPass,
}: {
  state: GameState;
  humanPlayerId: string;
  onClose: () => void;
  onBid: (amount: number) => void;
  onPass: () => void;
}) {
  const auction = state.auction;
  if (!auction) return null;

  const tile = getBoardTile(state.rules.boardMap, auction.tileId);
  if (!tile) return null;

  const highestBidder = getPlayerById(state, auction.highestBidderId);
  const currentBidder = getPlayerById(state, auction.currentTurnBidderId);
  const human = getPlayerById(state, humanPlayerId);
  const isHumanTurn = auction.currentTurnBidderId === humanPlayerId;
  const bidStep = state.rules.boardMap === 'WorldWonders' ? 50 : 10;
  const minNextBid =
    auction.highestBid === 0 ? bidStep : auction.highestBid + bidStep;

  return (
    <ModalBackdrop title={`Auction: ${tile.name}`} onClose={onClose} maxWidth="max-w-sm">
      <div className="space-y-4">
        <div className="rounded-xl bg-[#161224] border border-[#2d2644] p-4 text-center space-y-2">
          <div className="flex items-center justify-center gap-2">
            <Gavel className="w-5 h-5 text-[#9d92ff]" />
            <span className="text-base font-extrabold text-white">{tile.name}</span>
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            Retail price: ${tile.price}
          </div>
          <div className="pt-2 border-t border-[#2a233d]">
            <div className="text-xs text-slate-400">Current highest bid</div>
            <div className="text-2xl font-extrabold text-emerald-400 tabular-nums mt-0.5">
              ${auction.highestBid}
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {highestBidder ? (
                <span>
                  Leader: <strong className="text-white">{highestBidder.name}</strong>
                </span>
              ) : (
                'No bids yet'
              )}
            </div>
          </div>
        </div>

        <div className="text-xs text-center text-slate-300">
          Current turn:{' '}
          <strong className="text-white">{currentBidder?.name ?? 'Player'}</strong>
        </div>

        {isHumanTurn && human ? (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2">
              {[minNextBid, minNextBid + bidStep * 2, minNextBid + bidStep * 5].map(
                (amt) => (
                  <button
                    key={amt}
                    type="button"
                    disabled={human.cash < amt}
                    onClick={() => onBid(amt)}
                    className="py-2 px-2 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] disabled:opacity-40 text-white text-xs font-bold tabular-nums transition-colors cursor-pointer"
                  >
                    Bid ${amt}
                  </button>
                ),
              )}
            </div>
            <button
              type="button"
              onClick={onPass}
              className="w-full py-2 px-4 rounded-lg bg-[#2a233d] hover:bg-[#382f52] text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              Pass (leave auction)
            </button>
          </div>
        ) : (
          <div className="text-xs text-center text-slate-400 py-2">
            Waiting for {currentBidder?.name} to bid or pass...
          </div>
        )}
      </div>
    </ModalBackdrop>
  );
}

/* 6. Change Appearance Modal */
export function AppearanceModal({
  currentName,
  currentColor,
  onClose,
  onSave,
}: {
  currentName: string;
  currentColor: string;
  onClose: () => void;
  onSave: (name: string, color: string) => void;
}) {
  const [name, setName] = useState(currentName);
  const [color, setColor] = useState(currentColor);

  return (
    <ModalBackdrop title="Change appearance" onClose={onClose} maxWidth="max-w-sm">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(name, color);
          onClose();
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <label htmlFor="player-nickname" className="block text-xs font-semibold text-slate-300">
            Nickname
          </label>
          <input
            id="player-nickname"
            type="text"
            maxLength={20}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-[#141020] border border-[#342c4c] rounded-lg px-3 py-2 text-sm font-semibold text-white focus:outline-none focus:border-[#7b6cf6]"
          />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-300">Token color</div>
          <div className="grid grid-cols-4 gap-2.5">
            {PLAYER_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`Select color ${c}`}
                className={`h-10 rounded-xl flex items-center justify-center border-2 transition-transform cursor-pointer ${
                  color === c
                    ? 'border-white scale-105'
                    : 'border-transparent opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: c }}
              >
                {color === c && <Check className="w-4 h-4 text-[#13101d] stroke-[3]" />}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] text-white text-sm font-bold transition-colors cursor-pointer"
        >
          Save appearance
        </button>
      </form>
    </ModalBackdrop>
  );
}

/* 7. Room Settings Viewer Modal */
export function RoomSettingsModal({
  state,
  onClose,
}: {
  state: GameState;
  onClose: () => void;
}) {
  const board = getBoardConfig(state.rules.boardMap);
  const rows = [
    ['Board map', board.name],
    ['START salary', `$${board.startSalary}`],
    ['Prison bail', `$${board.prisonBail}`],
    ['Starting cash', `$${state.rules.startingCash}`],
    ['x2 rent on full set', state.rules.doubleRentOnFullSet ? 'Enabled' : 'Disabled'],
    ['Vacation cash', state.rules.vacationCash ? 'Enabled' : 'Disabled'],
    ['Auction', state.rules.allowAuction ? 'Enabled' : 'Disabled'],
    ['No rent while in prison', state.rules.dontCollectRentInPrison ? 'Enabled' : 'Disabled'],
    ['Mortgage', state.rules.allowMortgage ? 'Enabled' : 'Disabled'],
    ['Even build', state.rules.evenBuild ? 'Enabled' : 'Disabled'],
  ];

  return (
    <ModalBackdrop title="Room settings" onClose={onClose} maxWidth="max-w-sm">
      <div className="space-y-2">
        {rows.map(([label, val]) => (
          <div
            key={label}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#161224] text-xs"
          >
            <span className="text-slate-300">{label}</span>
            <span className="font-bold text-white">{val}</span>
          </div>
        ))}
      </div>
    </ModalBackdrop>
  );
}

/* 8. How to Play Modal */
export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalBackdrop title="How to play Richup.io" onClose={onClose} maxWidth="max-w-md">
      <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
        <p>
          <strong className="text-white">Goal:</strong> Buy cities, landmarks, and utilities, collect rent from rivals, build houses &amp; hotels, and outlast the table.
        </p>
        <p>
          <strong className="text-white">5 Board Maps:</strong> Play <em>Classic</em> (40 spaces), <em>Mr. Worldwide</em> (48 spaces, $300 START), <em>World Wonders</em> (12 high-stakes spaces with 1-tile sets), <em>Death Valley</em> (32 canyon spaces &amp; 15% Bandit Toll), or <em>Lucky Wheel</em> (interactive Spin Wheel spaces).
        </p>
        <p>
          <strong className="text-white">Live Multiplayer &amp; Trading:</strong> Share your room link with friends to play together in real time, propose cash + property trades, or trigger auctions.
        </p>
      </div>
    </ModalBackdrop>
  );
}

/* 9. Bankrupt Confirmation Modal */
export function BankruptConfirmModal({
  onClose,
  onConfirm,
}: {
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <ModalBackdrop title="Declare bankruptcy?" onClose={onClose} maxWidth="max-w-sm">
      <div className="space-y-4 text-xs text-slate-300">
        <p>
          Declaring bankruptcy will forfeit all your properties and cash and eliminate you from the current match.
        </p>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#2a233d] hover:bg-[#352c4d] text-white font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#e5484d] hover:bg-[#d1393e] text-white font-bold cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Confirm Bankrupt</span>
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}

/* 10. Game Over / Victory Modal */
export function GameOverModal({
  state,
  humanPlayerId,
  isHost,
  onPlayAgain,
}: {
  state: GameState;
  humanPlayerId: string;
  isHost: boolean;
  onPlayAgain: () => void;
}) {
  const winner = getPlayerById(state, state.winnerId);
  const humanWon = winner?.id === humanPlayerId;

  return (
    <ModalBackdrop
      title={humanWon ? 'Victory!' : 'Game Over'}
      onClose={isHost ? onPlayAgain : () => {}}
      maxWidth="max-w-md"
    >
      <div className="space-y-4 text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#2a2244] border border-[#44366e] flex items-center justify-center">
          <Trophy className="w-8 h-8 text-amber-400" />
        </div>
        <div>
          <div className="text-lg font-extrabold text-white">
            {winner ? `${winner.name} wins the economy!` : 'Match Finished'}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Completed in {state.turnNumber} turns
          </p>
        </div>

        <div className="space-y-1.5 text-left">
          {state.players.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#161224] text-xs"
            >
              <span className="flex items-center gap-2 font-bold text-white">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
                {p.name}
                {p.id === winner?.id && <Crown className="w-3.5 h-3.5 text-amber-400" />}
              </span>
              <span className="text-slate-300 tabular-nums">
                {p.bankrupt
                  ? 'Bankrupt'
                  : `Net worth $${getPlayerNetWorth(state, p.id).toLocaleString()}`}
              </span>
            </div>
          ))}
        </div>

        {isHost ? (
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] text-white font-bold text-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Back to Room Lobby</span>
          </button>
        ) : (
          <p className="text-xs text-slate-400">
            Waiting for host to return room to lobby...
          </p>
        )}
      </div>
    </ModalBackdrop>
  );
}
