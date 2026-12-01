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

const FACE_ORIENTATIONS: Record<number, [number, number]> = {
  1: [0, 0],
  2: [-90, 0],
  3: [0, -90],
  4: [0, 90],
  5: [90, 0],
  6: [0, 180],
};

const CUBE_FACES: { value: number; transform: string; shade: string }[] = [
  {
    value: 1,
    transform: 'translateZ(var(--die-half))',
    shade: 'bg-gradient-to-br from-white via-[#f7f6fb] to-[#e9e6f3]',
  },
  {
    value: 6,
    transform: 'rotateY(180deg) translateZ(var(--die-half))',
    shade: 'bg-gradient-to-br from-[#f8f7fc] via-[#eeecf6] to-[#dedae9]',
  },
  {
    value: 2,
    transform: 'rotateX(90deg) translateZ(var(--die-half))',
    shade: 'bg-gradient-to-br from-white via-[#f4f2f9] to-[#e4e0ef]',
  },
  {
    value: 5,
    transform: 'rotateX(-90deg) translateZ(var(--die-half))',
    shade: 'bg-gradient-to-br from-[#ece9f5] via-[#e2deee] to-[#d2cce2]',
  },
  {
    value: 3,
    transform: 'rotateY(90deg) translateZ(var(--die-half))',
    shade: 'bg-gradient-to-br from-[#f5f3fa] via-[#e7e4f1] to-[#d8d3e6]',
  },
  {
    value: 4,
    transform: 'rotateY(-90deg) translateZ(var(--die-half))',
    shade: 'bg-gradient-to-br from-[#f5f3fa] via-[#e7e4f1] to-[#d8d3e6]',
  },
];

function DieFace({
  value,
  transform,
  shade,
}: {
  value: number;
  transform: string;
  shade: string;
}) {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  return (
    <div className={`dice-face ${shade}`} style={{ transform }}>
      {pips.map(([x, y], idx) => (
        <span
          key={idx}
          className="absolute w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#1a1628] shadow-[inset_0_1px_2px_rgba(0,0,0,0.75)]"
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

function CubeDie({
  value,
  rolling,
  variant,
}: {
  value: number;
  rolling: boolean;
  variant: 'left' | 'right';
}) {
  const [rx, ry] = FACE_ORIENTATIONS[value] ?? FACE_ORIENTATIONS[1];
  const restTilt =
    variant === 'left'
      ? 'rotateX(-16deg) rotateY(19deg) rotateZ(-8deg)'
      : 'rotateX(-16deg) rotateY(-19deg) rotateZ(8deg)';
  const rollClass = rolling
    ? variant === 'left'
      ? 'animate-dice-cube-a'
      : 'animate-dice-cube-b'
    : '';

  return (
    <div className="dice-scene drop-shadow-[0_14px_22px_rgba(0,0,0,0.65)]">
      <div
        className={`transition-transform duration-300 ease-out ${rollClass}`}
        style={{
          transformStyle: 'preserve-3d',
          transform: rolling ? undefined : restTilt,
        }}
      >
        <div
          className="dice-cube transition-transform duration-350 ease-out"
          style={{
            transform: `rotateX(${rx}deg) rotateY(${ry}deg)`,
          }}
        >
          {CUBE_FACES.map((face) => (
            <DieFace
              key={face.value}
              value={face.value}
              transform={face.transform}
              shade={face.shade}
            />
          ))}
        </div>
      </div>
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
  return (
    <div
      className="flex items-center justify-center gap-5 sm:gap-6 py-2 select-none"
      aria-label={`Dice showing ${dice[0]} and ${dice[1]}`}
    >
      <CubeDie value={dice[0]} rolling={rolling} variant="left" />
      <CubeDie value={dice[1]} rolling={rolling} variant="right" />
    </div>
  );
}
