export default function SparklineSVG({ color = '#C84B31' }: { color?: string }) {
  return (
    <svg
      viewBox="0 0 140 36"
      className="w-36 h-9"
      fill="none"
      aria-hidden="true"
    >
      <line x1="0" y1="32" x2="140" y2="32" stroke="#D8D4CC" strokeWidth="1" />
      <polyline
        points="2,28 22,22 42,25 62,14 82,18 102,9 122,12 138,5"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="138" cy="5" r="2.5" fill={color} />
    </svg>
  );
}
