import type { ProjectItem } from '@/config/profile';

interface ProjectSchematicProps {
  variant: ProjectItem['visualVariant'];
  className?: string;
}

/**
 * Minimal architectural SVG line-art schematics for the three SAMPLE projects.
 * Pure vector geometry — zero invented metrics, charts, or fake screenshots.
 */
export function ProjectSchematic({ variant, className = '' }: ProjectSchematicProps) {
  if (variant === 'classifier') {
    return (
      <svg
        viewBox="0 0 360 150"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={className}
      >
        <g stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.75">
          <line x1="0" y1="75" x2="360" y2="75" strokeDasharray="3 5" />
          <line x1="180" y1="0" x2="180" y2="150" strokeDasharray="3 5" />
        </g>
        {/* Envelope / text block */}
        <g stroke="currentColor" strokeWidth="1" strokeOpacity="0.78">
          <rect x="28" y="45" width="76" height="60" />
          <polyline points="28,45 66,77 104,45" />
        </g>
        {/* Flow lines */}
        <g stroke="currentColor" strokeOpacity="0.5" strokeWidth="0.9">
          <path d="M104 75 H150" />
          <path d="M210 75 L254 45" />
          <path d="M210 75 L254 105" />
        </g>
        {/* Classifier node */}
        <g stroke="currentColor" strokeWidth="1">
          <polygon points="180,45 210,75 180,105 150,75" fill="#000000" />
          <circle cx="180" cy="75" r="5" fill="currentColor" />
        </g>
        {/* Two output classes */}
        <g stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.75">
          <rect x="254" y="29" width="78" height="32" />
          <rect x="254" y="89" width="78" height="32" strokeDasharray="3 3" />
        </g>
        <g
          fill="currentColor"
          fillOpacity="0.72"
          fontSize="9"
          fontFamily="ui-monospace, SFMono-Regular, monospace"
          letterSpacing="1.4"
        >
          <text x="272" y="48">
            CLASS A
          </text>
          <text x="272" y="108">
            CLASS B
          </text>
        </g>
      </svg>
    );
  }

  if (variant === 'digits') {
    const cells = [];
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        // Stylized abstract "3" bitmap pattern for visual line art only
        const active =
          (r === 0 && c >= 1 && c <= 3) ||
          (r === 1 && c === 3) ||
          (r === 2 && c >= 1 && c <= 3) ||
          (r === 3 && c === 3) ||
          (r === 4 && c >= 1 && c <= 3);
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={32 + c * 15}
            y={38 + r * 15}
            width="13"
            height="13"
            fill="currentColor"
            fillOpacity={active ? 0.85 : 0.08}
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="0.6"
          />
        );
      }
    }

    const layerX = [165, 222, 279];
    const layerCounts = [4, 5, 3];
    const nodes: { x: number; y: number }[][] = layerCounts.map((count, li) => {
      const gap = 22;
      const startY = 75 - ((count - 1) * gap) / 2;
      return Array.from({ length: count }, (_, ni) => ({
        x: layerX[li],
        y: startY + ni * gap,
      }));
    });

    return (
      <svg
        viewBox="0 0 360 150"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={className}
      >
        {cells}
        <g stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.7">
          {nodes[0].map((a, i) =>
            nodes[1].map((b, j) => (
              <line key={`01-${i}-${j}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            ))
          )}
          {nodes[1].map((a, i) =>
            nodes[2].map((b, j) => (
              <line key={`12-${i}-${j}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            ))
          )}
        </g>
        <line
          x1="108"
          y1="75"
          x2="155"
          y2="75"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="0.9"
          strokeDasharray="3 3"
        />
        {nodes.flat().map((n, idx) => (
          <circle
            key={idx}
            cx={n.x}
            cy={n.y}
            r="4.2"
            fill="#000000"
            stroke="currentColor"
            strokeOpacity="0.88"
            strokeWidth="1"
          />
        ))}
        <text
          x="306"
          y="78"
          fill="currentColor"
          fillOpacity="0.72"
          fontSize="10"
          fontFamily="ui-monospace, SFMono-Regular, monospace"
          letterSpacing="1"
        >
          0–9
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 360 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Clean unlabelled coordinate frame & abstract regression curve */}
      <g stroke="currentColor" strokeOpacity="0.2" strokeWidth="0.7">
        <line x1="48" y1="30" x2="322" y2="30" />
        <line x1="48" y1="60" x2="322" y2="60" />
        <line x1="48" y1="90" x2="322" y2="90" />
        <line x1="116" y1="22" x2="116" y2="122" />
        <line x1="185" y1="22" x2="185" y2="122" />
        <line x1="254" y1="22" x2="254" y2="122" />
      </g>
      <g stroke="currentColor" strokeOpacity="0.78" strokeWidth="1">
        <line x1="48" y1="22" x2="48" y2="122" />
        <line x1="48" y1="122" x2="322" y2="122" />
      </g>
      <path
        d="M58 112 L310 34"
        stroke="currentColor"
        strokeOpacity="0.9"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      {[
        [72, 108],
        [102, 92],
        [134, 96],
        [164, 74],
        [194, 72],
        [226, 56],
        [258, 52],
        [292, 36],
      ].map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r="3.4"
          fill="#000000"
          stroke="currentColor"
          strokeOpacity="0.9"
          strokeWidth="1.1"
        />
      ))}
    </svg>
  );
}
