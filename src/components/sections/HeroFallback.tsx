/**
 * Static SVG fallback of the procedural brain-shaped neural network shown for
 * `prefers-reduced-motion`, unavailable WebGL, or very weak devices.
 */
export function HeroFallback() {
  const nodes: { cx: number; cy: number; r: number; c: string }[] = [
    // Left hemisphere contour
    { cx: 195, cy: 112, r: 3.4, c: '#38e8ff' },
    { cx: 152, cy: 136, r: 3.0, c: '#f8fafc' },
    { cx: 120, cy: 185, r: 3.2, c: '#f8fafc' },
    { cx: 112, cy: 242, r: 3.4, c: '#38e8ff' },
    { cx: 136, cy: 294, r: 3.0, c: '#facc15' },
    { cx: 186, cy: 318, r: 3.0, c: '#f8fafc' },
    // Right hemisphere contour
    { cx: 280, cy: 102, r: 3.5, c: '#f8fafc' },
    { cx: 344, cy: 114, r: 3.2, c: '#38e8ff' },
    { cx: 396, cy: 156, r: 3.4, c: '#f87171' },
    { cx: 416, cy: 214, r: 3.2, c: '#38e8ff' },
    { cx: 398, cy: 274, r: 3.0, c: '#f8fafc' },
    { cx: 346, cy: 314, r: 3.2, c: '#38e8ff' },
    // Interior hidden nodes
    { cx: 222, cy: 170, r: 3.6, c: '#f8fafc' },
    { cx: 282, cy: 162, r: 3.4, c: '#38e8ff' },
    { cx: 332, cy: 196, r: 3.5, c: '#facc15' },
    { cx: 182, cy: 218, r: 3.2, c: '#38e8ff' },
    { cx: 244, cy: 226, r: 3.6, c: '#f8fafc' },
    { cx: 306, cy: 246, r: 3.4, c: '#38e8ff' },
    { cx: 256, cy: 284, r: 3.0, c: '#f87171' },
    // Cerebellum
    { cx: 308, cy: 356, r: 3.2, c: '#38e8ff' },
    { cx: 348, cy: 368, r: 3.0, c: '#f8fafc' },
    { cx: 274, cy: 366, r: 2.8, c: '#38e8ff' },
  ];

  const edges: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5],
    [0, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11],
    [0, 12], [6, 12], [6, 13], [7, 13], [8, 14], [9, 14],
    [1, 15], [2, 15], [3, 15], [12, 15], [12, 16], [13, 16],
    [13, 14], [14, 17], [16, 17], [15, 16], [4, 18], [5, 18],
    [16, 18], [17, 18], [11, 17], [10, 17], [18, 21], [18, 19],
    [11, 19], [19, 20], [19, 21], [10, 20],
  ];

  return (
    <div
      role="img"
      aria-label="Brain-shaped neural network diagram"
      className="flex h-full w-full items-center justify-center"
    >
      <svg viewBox="0 0 520 460" fill="none" className="h-full w-full max-w-[580px]">
        <g stroke="#2563eb" strokeOpacity="0.48" strokeWidth="1">
          {edges.map(([a, b], idx) => (
            <line
              key={idx}
              x1={nodes[a].cx}
              y1={nodes[a].cy}
              x2={nodes[b].cx}
              y2={nodes[b].cy}
            />
          ))}
        </g>
        {nodes.map((n, idx) => (
          <g key={idx}>
            <circle cx={n.cx} cy={n.cy} r={n.r * 2.6} fill={n.c} fillOpacity="0.14" />
            <circle cx={n.cx} cy={n.cy} r={n.r} fill={n.c} />
          </g>
        ))}
      </svg>
    </div>
  );
}
