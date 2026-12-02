import type { CSSProperties } from 'react';
import { GROUP_COLORS, getTileGridPosition } from '../game/board';
import type { Player, PropertyState, TileDefinition } from '../game/types';
import { getCountryFlagDataUrl, getGroupEmblemDataUrl } from '../utils/flagSvg';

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
  onSelect: (tileId: number, el: HTMLElement) => void;
}

const SPECIAL_ICONS: Record<string, string> = {
  start: '🏁',
  prison: '🔒',
  vacation: '🏝️',
  go_to_prison: '👮',
  treasure: '🎁',
  surprise: '❓',
  tax: '💸',
  airport: '✈️',
  utility: '💡',
  wheel: '🎡',
};

function HouseDots({ houses }: { houses: number }) {
  if (houses <= 0) return null;
  if (houses === 5) {
    return (
      <span
        className="inline-flex items-center justify-center px-1 py-0.5 rounded bg-rose-600 text-[8px] font-extrabold text-white leading-none"
        title="Hotel"
      >
        H
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5" title={`${houses} house(s)`}>
      {Array.from({ length: houses }).map((_, idx) => (
        <span
          key={idx}
          className="w-1.5 h-1.5 rounded-[1px] bg-emerald-400 border border-emerald-950/70"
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
  const isProp = tile.type === 'property';
  const isVerticalSide = side === 'left' || side === 'right';
  const isOwned = Boolean(owner);
  const mortgaged = Boolean(propertyState?.mortgaged);
  const houses = propertyState?.houses ?? 0;

  const groupAccent =
    tile.colorHex ?? (tile.group ? GROUP_COLORS[tile.group] : '#6d3df2');

  const rotationDeg =
    side === 'top'
      ? 180
      : side === 'right'
        ? -90
        : side === 'bottom'
          ? 0
          : side === 'left'
            ? 90
            : 0;

  const flagVar = isProp
    ? tile.country
      ? getCountryFlagDataUrl(tile.country)
      : getGroupEmblemDataUrl(groupAccent)
    : undefined;

  const S = sideLength - 1;
  const cornerRadiusStyle: string | undefined =
    tile.id === 0
      ? '10px 5px 5px 5px'
      : tile.id === S
        ? '5px 10px 5px 5px'
        : tile.id === S * 2
          ? '5px 5px 10px 5px'
          : tile.id === S * 3
            ? '5px 5px 5px 10px'
            : undefined;

  const ownerShadow =
    isOwned && owner
      ? `inset 0 0 0 2px ${owner.color}, 0 0 12px ${owner.color}66`
      : undefined;

  const tileBoxShadow = isHighlighted
    ? ownerShadow
      ? `${ownerShadow}, 0 0 0 2px #fff`
      : 'inset 0 0 0 2px #fff, 0 0 14px rgba(109, 61, 242, 0.7)'
    : isActiveLanding
      ? ownerShadow
        ? `${ownerShadow}, 0 0 14px rgba(157, 146, 255, 0.7)`
        : 'inset 0 0 0 2px #9d92ff, 0 0 12px rgba(157, 146, 255, 0.55)'
      : ownerShadow;

  const tileStyle = {
    gridRow: row,
    gridColumn: col,
    borderRadius: cornerRadiusStyle,
    boxShadow: tileBoxShadow,
    opacity: mortgaged ? 0.65 : undefined,
    ...(flagVar ? { '--fl': flagVar } : {}),
  } as CSSProperties;

  const innerTransform = isVerticalSide
    ? `translate(-50%, -50%) rotate(${rotationDeg}deg)`
    : rotationDeg !== 0
      ? `rotate(${rotationDeg}deg)`
      : undefined;

  const iconEmoji =
    tile.type === 'utility' &&
    (tile.name.includes('Water') || tile.name.includes('Oasis'))
      ? '💧'
      : SPECIAL_ICONS[tile.type] ?? '🏠';

  return (
    <button
      type="button"
      onClick={(e) => onSelect(tile.id, e.currentTarget)}
      aria-label={`${tile.name}${tile.price ? ` $${tile.price}` : ''}`}
      style={tileStyle}
      className={`pt-tile${isProp ? ' prop' : ''}`}
    >
      {isProp && <i className="pt-fbg" aria-hidden="true" />}

      <div
        className={`pt-in${isProp ? ' prop' : ''}${isVerticalSide ? ' side' : ''}${
          tile.type === 'start' ? ' corner-start' : ''
        }`}
        style={innerTransform ? { transform: innerTransform } : undefined}
      >
        {(isProp || tile.type === 'airport' || tile.type === 'utility') && (
          <i
            className="pt-bar"
            style={{ backgroundColor: isOwned && owner ? owner.color : 'transparent' }}
            aria-hidden="true"
          />
        )}

        {isProp ? (
          <>
            <small className="pt-pz">
              <span>${tile.price}</span>
              {mortgaged ? <span>M</span> : <HouseDots houses={houses} />}
            </small>
            <b>{tile.name}</b>
            <i className="pt-fl" aria-hidden="true" />
          </>
        ) : (
          <>
            <span className="ic" aria-hidden="true">
              {iconEmoji}
            </span>
            <b>{tile.name}</b>
            {tile.type === 'start' && (
              <small style={{ color: '#34d399', fontWeight: 700 }}>
                +${startSalary} →
              </small>
            )}
            {tile.type === 'prison' && !isCorner ? null : tile.type === 'prison' ? (
              <small>Passing by</small>
            ) : null}
            {tile.type === 'vacation' && vacationCashEnabled && vacationPot > 0 && (
              <small style={{ color: '#34d399', fontWeight: 700 }}>
                ${vacationPot} on hold
              </small>
            )}
            {tile.type === 'wheel' && (
              <small style={{ color: '#34d399', fontWeight: 700 }}>SPIN</small>
            )}
            {tile.taxLabel && <small>{tile.taxLabel}</small>}
            {tile.price !== undefined && (
              <small>
                ${tile.price}
                {mortgaged ? ' · M' : ''}
              </small>
            )}
          </>
        )}
      </div>
    </button>
  );
}
