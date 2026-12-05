// White scalloped SVG edge — the "torn paper" transition out of the hero band.

interface ScallopEdgeProps {
  height?: number;
  color?: string;
  className?: string;
  flip?: boolean;
}

export default function ScallopEdge({
  height = 28,
  color = 'var(--canvas)',
  className = '',
  flip = false,
}: ScallopEdgeProps) {
  const r = height / 2;
  const step = r * 2;
  const width = 1440;
  const bumps = Math.ceil(width / step);

  let d = `M 0 ${r}`;
  for (let i = 0; i < bumps; i++) {
    d += ` a ${r} ${r} 0 0 ${flip ? 1 : 0} ${step} 0`;
  }
  const endX = bumps * step;
  d += ` L ${endX} ${height} L 0 ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block w-full ${className}`}
      style={{ height, display: 'block' }}
    >
      <path d={d} fill={color} />
    </svg>
  );
}
