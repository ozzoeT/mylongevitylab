// Slightly off-centre rings, like the growth rings of a tree.
const RINGS = [26, 58, 94, 134, 178, 226, 278, 334].map((r, i) => ({ r, cx: 200 + i * 4, cy: 300 - i * 9 }));

/** Growth rings used as a graphic motif (a nod to longevity) in place of stock photos. */
export function GrowthRings({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 520" className={className} fill="none" aria-hidden preserveAspectRatio="xMidYMid slice">
      <g stroke="currentColor" strokeWidth="2.5">
        {RINGS.map(({ r, cx, cy }) => (
          <circle key={r} cx={cx} cy={cy} r={r} />
        ))}
        <line x1="14" y1="300" x2="386" y2="300" strokeDasharray="4 6" />
      </g>
    </svg>
  );
}

const TONES = [
  "bg-clay text-paper",
  "bg-forest text-cream",
  "bg-sage text-paper",
  "bg-sand text-forest",
  "bg-clay-dark text-paper",
];

/** Editorial poster used as a video thumbnail until real cover images exist. */
export function VideoPoster({
  index,
  label,
  minutes,
  tone = 0,
  done = false,
}: {
  index: number;
  label: string;
  minutes: number;
  tone?: number;
  done?: boolean;
}) {
  return (
    <div className={`relative aspect-[4/3] overflow-hidden ${TONES[tone % TONES.length]}`}>
      <GrowthRings className="absolute -right-10 -top-6 h-[140%] opacity-15" />
      <div className="absolute inset-0 p-4 flex flex-col justify-between">
        <span className="text-[0.68rem] font-bold uppercase tracking-[0.2em] opacity-80">{label}</span>
        <div className="flex items-end justify-between">
          <span className="font-serif text-5xl leading-none">{String(index).padStart(2, "0")}</span>
          <span className="text-xs font-semibold">{minutes} min</span>
        </div>
      </div>
      {done && (
        <span className="absolute top-3 right-3 bg-paper text-forest text-[0.68rem] font-bold uppercase tracking-wider px-2 py-1">
          Fatto
        </span>
      )}
    </div>
  );
}
