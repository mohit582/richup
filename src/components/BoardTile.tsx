import { GROUP_COLORS, getTileGridPosition } from '../game/board';
import type { Player, PropertyState, TileDefinition } from '../game/types';
import { CountryFlag, TileSpecialIcon } from './CountryFlag';

interface BoardTileProps {
  tile: TileDefinition;
  sideLength: number;
  startSalary: number;
  propertyState?: PropertyState;
  owner?: Player;
  vacationPot: number;
  vacationCashEnabled: boolean;
  isHighlighted?: boolean;
  isActiveLanding?: boolean;
  onSelect: (tileId: number) => void;
}

function HousePips({ houses }: { houses: number }) {
  if (houses <= 0) return null;
  if (houses === 5) {
    return (
      <span
        className="inline-flex items-center justify-center px-1 py-0.5 rounded bg-rose-600 text-[8px] font-extrabold text-white leading-none shadow"
        title="Hotel"
      >
        H
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5" title={`${houses} house(s)`}>
      {Array.from({ length: houses }).map((_, i) => (
        <span
          key={i}
          className="w-1.5 h-1.5 rounded-[1px] bg-emerald-400 border border-emerald-950/60 shadow-xs"
        />
      ))}
    </span>
  );
}

export function BoardTile({
  tile,
  sideLength,
  startSalary,
  propertyState,
  owner,
  vacationPot,
  vacationCashEnabled,
  isHighlighted,
  isActiveLanding,
  onSelect,
}: BoardTileProps) {
  const { row, col, side } = getTileGridPosition(tile.id, sideLength);
  const isCorner = side === 'corner';
  const isOwned = Boolean(owner);
  const mortgaged = Boolean(propertyState?.mortgaged);
  const houses = propertyState?.houses ?? 0;

  const groupAccent = tile.colorHex ?? (tile.group ? GROUP_COLORS[tile.group] : undefined);
  const isCompactBoard = sideLength >= 13;
  const isWideBoard = sideLength <= 5;

  const priceOrOwnerTag =
    tile.price !== undefined ? (
      <div
        className={`flex items-center justify-center gap-1 w-full ${
          isWideBoard ? 'text-xs py-1' : 'text-[8.5px] sm:text-[10px] py-0.5'
        } font-bold leading-none px-1 transition-colors ${
          isOwned ? 'text-[#13101d]' : 'bg-[#2a233d] text-[#d5d0e8]'
        }`}
        style={
          isOwned && owner
            ? { backgroundColor: owner.color, opacity: mortgaged ? 0.55 : 1 }
            : undefined
        }
      >
        {mortgaged ? (
          <span>M</span>
        ) : houses > 0 ? (
          <HousePips houses={houses} />
        ) : (
          <span className="tabular-nums">${tile.price}</span>
        )}
      </div>
    ) : tile.taxLabel ? (
      <div className="w-full text-center text-[8.5px] sm:text-[10px] font-bold text-amber-300/90 py-0.5 leading-none bg-[#231d34]">
        {tile.taxLabel}
      </div>
    ) : tile.type === 'wheel' ? (
      <div className="w-full text-center text-[8px] sm:text-[9px] font-bold text-emerald-300 py-0.5 leading-none bg-[#172824]">
        SPIN
      </div>
    ) : null;

  const renderCornerContent = () => {
    if (tile.type === 'start') {
      return (
        <div className="flex flex-col items-center justify-start h-full w-full pt-1.5 px-1 text-center">
          <span className="text-[11px] sm:text-sm font-extrabold tracking-tight text-white leading-none">
            START
          </span>
          <div className="flex items-center gap-0.5 text-emerald-400 mt-0.5">
            <span className="text-[9px] font-bold tabular-nums">+${startSalary}</span>
            <svg viewBox="0 0 20 20" className="w-3 h-3" fill="currentColor">
              <path d="M4 10h9.5l-3.2-3.2 1.4-1.4L17.3 11l-5.6 5.6-1.4-1.4 3.2-3.2H4v-2z" />
            </svg>
          </div>
        </div>
      );
    }

    if (tile.type === 'prison') {
      return (
        <div className="flex flex-col items-center justify-start h-full w-full pt-1.5 px-1 text-center">
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 sm:w-5 sm:h-5 text-slate-300"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M8 4v16M12 4v16M16 4v16" />
          </svg>
          <span className="text-[9px] sm:text-[10px] font-bold text-slate-200 mt-0.5 leading-tight">
            In Prison
          </span>
          <span className="text-[8px] text-slate-400 leading-none">Passing by</span>
        </div>
      );
    }

    if (tile.type === 'vacation') {
      return (
        <div className="flex flex-col items-center justify-start h-full w-full pt-1.5 px-1 text-center">
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M12 3c4.5 0 8 2.8 8 6.5H4C4 5.8 7.5 3 12 3z" fill="#38BDF8" fillOpacity="0.3" />
            <path d="M12 9.5V20M8 20h8" strokeLinecap="round" />
          </svg>
          <span className="text-[9px] sm:text-[10px] font-bold text-slate-200 mt-0.5 leading-tight">
            Vacation
          </span>
          {vacationCashEnabled && vacationPot > 0 && (
            <span className="text-[9px] font-bold text-emerald-400 tabular-nums leading-none mt-0.5">
              ${vacationPot}
            </span>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-start h-full w-full pt-1.5 px-1 text-center">
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <circle cx="12" cy="8" r="3.5" />
          <path d="M6 19v-1a6 6 0 0 1 12 0v1" />
          <path d="M9 5h6" strokeWidth="2.2" />
        </svg>
        <span className="text-[9px] sm:text-[10px] font-bold text-slate-200 mt-0.5 leading-tight">
          Go to prison
        </span>
      </div>
    );
  };

  const renderSideContent = () => {
    const iconOrFlag = tile.country ? (
      <CountryFlag
        country={tile.country}
        className={
          isWideBoard
            ? 'w-9 h-6 rounded shadow-sm shrink-0'
            : isCompactBoard
              ? 'w-4 h-3 sm:w-5 sm:h-3.5 rounded-[2px] shadow-xs shrink-0'
              : 'w-5 h-3.5 sm:w-6 sm:h-4 rounded-[2px] shadow-xs shrink-0'
        }
      />
    ) : (
      <TileSpecialIcon type={tile.type} name={tile.name} />
    );

    const nameEl = (
      <span
        className={`${
          isWideBoard
            ? 'text-xs sm:text-sm font-bold leading-tight'
            : isCompactBoard
              ? 'text-[6.5px] sm:text-[7.5px] font-semibold leading-[1.02]'
              : 'text-[8px] sm:text-[9.5px] font-semibold leading-[1.05]'
        } text-[#e8e4f5] text-center line-clamp-2 break-words px-0.5`}
      >
        {tile.name}
      </span>
    );

    if (side === 'top') {
      return (
        <div className="flex flex-col justify-between items-center h-full w-full overflow-hidden">
          {groupAccent && (
            <div className="w-full h-1 shrink-0 opacity-85" style={{ backgroundColor: groupAccent }} />
          )}
          <div className="flex-1 flex flex-col items-center justify-center gap-0.5 px-0.5 min-h-0">
            {nameEl}
            {iconOrFlag}
          </div>
          {priceOrOwnerTag}
        </div>
      );
    }

    if (side === 'bottom') {
      return (
        <div className="flex flex-col justify-between items-center h-full w-full overflow-hidden">
          {priceOrOwnerTag}
          <div className="flex-1 flex flex-col items-center justify-center gap-0.5 px-0.5 min-h-0">
            {iconOrFlag}
            {nameEl}
          </div>
          {groupAccent && (
            <div className="w-full h-1 shrink-0 opacity-85" style={{ backgroundColor: groupAccent }} />
          )}
        </div>
      );
    }

    const sidePriceWidth = isWideBoard ? 'w-11' : 'w-6 sm:w-7';

    if (side === 'left') {
      return (
        <div className="flex items-stretch justify-between h-full w-full overflow-hidden">
          {groupAccent && (
            <div className="w-1 h-full shrink-0 opacity-85" style={{ backgroundColor: groupAccent }} />
          )}
          <div className="flex-1 flex flex-col items-center justify-center gap-0.5 px-0.5 min-w-0">
            {nameEl}
            {iconOrFlag}
          </div>
          {tile.price !== undefined || tile.taxLabel || tile.type === 'wheel' ? (
            <div
              className={`flex items-center justify-center ${sidePriceWidth} shrink-0 text-[8px] sm:text-[9px] font-bold leading-none ${
                isOwned
                  ? 'text-[#13101d]'
                  : tile.type === 'wheel'
                    ? 'bg-[#172824] text-emerald-300'
                    : 'bg-[#2a233d] text-[#d5d0e8]'
              }`}
              style={
                isOwned && owner
                  ? { backgroundColor: owner.color, opacity: mortgaged ? 0.55 : 1 }
                  : undefined
              }
            >
              {mortgaged ? (
                'M'
              ) : houses > 0 ? (
                <HousePips houses={houses} />
              ) : (
                <span className="tabular-nums">
                  {tile.price !== undefined
                    ? `$${tile.price}`
                    : tile.taxLabel ?? 'SPIN'}
                </span>
              )}
            </div>
          ) : null}
        </div>
      );
    }

    return (
      <div className="flex items-stretch justify-between h-full w-full overflow-hidden">
        {tile.price !== undefined || tile.taxLabel || tile.type === 'wheel' ? (
          <div
            className={`flex items-center justify-center ${sidePriceWidth} shrink-0 text-[8px] sm:text-[9px] font-bold leading-none ${
              isOwned
                ? 'text-[#13101d]'
                : tile.type === 'wheel'
                  ? 'bg-[#172824] text-emerald-300'
                  : 'bg-[#2a233d] text-[#d5d0e8]'
            }`}
            style={
              isOwned && owner
                ? { backgroundColor: owner.color, opacity: mortgaged ? 0.55 : 1 }
                : undefined
            }
          >
            {mortgaged ? (
              'M'
            ) : houses > 0 ? (
              <HousePips houses={houses} />
            ) : (
              <span className="tabular-nums">
                {tile.price !== undefined ? `$${tile.price}` : tile.taxLabel ?? 'SPIN'}
              </span>
            )}
          </div>
        ) : null}
        <div className="flex-1 flex flex-col items-center justify-center gap-0.5 px-0.5 min-w-0">
          {nameEl}
          {iconOrFlag}
        </div>
        {groupAccent && (
          <div className="w-1 h-full shrink-0 opacity-85" style={{ backgroundColor: groupAccent }} />
        )}
      </div>
    );
  };

  return (
    <button
      type="button"
      onClick={() => onSelect(tile.id)}
      aria-label={`${tile.name}${tile.price ? ` $${tile.price}` : ''}`}
      style={{ gridRow: row, gridColumn: col }}
      className={`relative flex flex-col items-center justify-center w-full h-full border border-[#2d2644] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7b6cf6] select-none ${
        isActiveLanding
          ? 'bg-[#31284f] ring-1 ring-[#9d92ff]/80 z-10'
          : isCorner
            ? 'bg-[#231d35] hover:bg-[#2a2340]'
            : tile.type === 'wheel'
              ? 'bg-[#192826] hover:bg-[#213430]'
              : 'bg-[#1e192e] hover:bg-[#27213b]'
      } ${isHighlighted ? 'ring-2 ring-[#7b6cf6] z-10' : ''} ${
        mortgaged ? 'opacity-70' : ''
      }`}
    >
      {isCorner ? renderCornerContent() : renderSideContent()}
    </button>
  );
}
