import { useEffect, useState } from 'react';

interface DieProps {
  value: number;
  rolling: boolean;
}

const PIP_POSITIONS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

function SingleDie({ value, rolling, tiltClass }: DieProps & { tiltClass: string }) {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  return (
    <div
      className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-white via-[#f3f2f8] to-[#dcd8ea] border border-white/80 shadow-[0_10px_24px_rgba(0,0,0,0.55),inset_0_-3px_6px_rgba(120,110,160,0.28)] select-none transition-transform duration-300 ${
        rolling ? 'animate-dice-tumble' : tiltClass
      }`}
    >
      {pips.map(([x, y], idx) => (
        <span
          key={idx}
          className="absolute w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#191528] shadow-[inset_0_1px_1px_rgba(0,0,0,0.65)]"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            transform: 'translate(-50%, -50%)',
          }}
        />
      ))}
    </div>
  );
}

export function Dice3D({
  dice,
  rolling,
}: {
  dice: [number, number];
  rolling: boolean;
}) {
  const [previewDice, setPreviewDice] = useState<[number, number]>(dice);

  useEffect(() => {
    if (!rolling) {
      setPreviewDice(dice);
      return;
    }
    const id = window.setInterval(() => {
      setPreviewDice([
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ]);
    }, 75);
    return () => window.clearInterval(id);
  }, [rolling, dice]);

  const shown = rolling ? previewDice : dice;

  return (
    <div
      className="flex items-center justify-center gap-4 py-1"
      aria-label={`Dice showing ${shown[0]} and ${shown[1]}`}
    >
      <SingleDie value={shown[0]} rolling={rolling} tiltClass="-rotate-6" />
      <SingleDie value={shown[1]} rolling={rolling} tiltClass="rotate-6" />
    </div>
  );
}
