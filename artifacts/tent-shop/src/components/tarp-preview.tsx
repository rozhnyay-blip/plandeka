/** Scaled top-down drawing of a tarp with eyelets about every metre and dark corners. */
export function TarpPreview({ w, l, maxSize = 200 }: { w: number; l: number; maxSize?: number }) {
  const max = maxSize;
  const k = max / Math.max(w, l);
  const W = w * k, H = l * k;
  const pts: [number, number][] = [];
  const nx = Math.max(1, Math.round(w)), ny = Math.max(1, Math.round(l));
  for (let i = 0; i <= nx; i++) { pts.push([(W * i) / nx, 0], [(W * i) / nx, H]); }
  for (let j = 1; j < ny; j++) { pts.push([0, (H * j) / ny], [W, (H * j) / ny]); }
  return (
    <svg width={W + 20} height={H + 20} viewBox={`-10 -10 ${W + 20} ${H + 20}`} className="transition-all duration-500">
      <rect x="0" y="0" width={W} height={H} fill="hsl(200 6% 72%)" stroke="hsl(200 6% 50%)" />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill="hsl(42 33% 94%)" stroke="hsl(200 6% 35%)" strokeWidth="1.2" />)}
      {[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y], i) => (
        <rect key={i} x={x - 7} y={y - 7} width="14" height="14" fill="hsl(215 28% 13%)" />
      ))}
    </svg>
  );
}
