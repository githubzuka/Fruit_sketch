// Renders saved drawing strokes (e.g. a guest drawing that was tracked after
// sign-up) as a crisp SVG thumbnail — including coloured, rainbow, glitter and
// crayon strokes, matching the live canvas as closely as possible.

const BG = "#ffffff";
const W = 320;
const H = 240;

function rainbowColor(p, i) {
  const t = Math.max(0, Math.min(1, p.x * 0.65 + p.y * 0.35));
  const hue = Math.round(t * 300 + (i || 0) * 8) % 360;
  return `hsl(${hue}, 88%, 56%)`;
}

function renderStroke(stroke, idx) {
  const pts = stroke?.points || [];
  if (!pts.length) return null;
  const tool = stroke.tool || "pen";
  const color = stroke.color || "#263238";
  const size = Number(stroke.size) || 6;

  // Eraser: paint a white halo on top (approximates the white-out effect).
  if (tool === "eraser") {
    const d = pts
      .map((p, i) => `${i === 0 ? "M" : "L"}${(p.x * W).toFixed(1)} ${(p.y * H).toFixed(1)}`)
      .join(" ");
    return (
      <path key={idx} d={d} fill="none" stroke={BG} strokeWidth={size * 1.6} strokeLinecap="round" strokeLinejoin="round" />
    );
  }

  // Single dot (tap without drag)
  if (pts.length === 1) {
    const c = tool === "rainbow" ? rainbowColor(pts[0], idx) : color;
    return (
      <circle
        key={idx}
        cx={(pts[0].x * W).toFixed(1)}
        cy={(pts[0].y * H).toFixed(1)}
        r={(size * 0.5).toFixed(1)}
        fill={c}
        opacity={tool === "highlighter" ? 0.45 : 1}
      />
    );
  }

  if (tool === "rainbow") {
    const segs = [];
    for (let i = 1; i < pts.length; i += 1) {
      segs.push(
        <line
          key={`${idx}-${i}`}
          x1={(pts[i - 1].x * W).toFixed(1)}
          y1={(pts[i - 1].y * H).toFixed(1)}
          x2={(pts[i].x * W).toFixed(1)}
          y2={(pts[i].y * H).toFixed(1)}
          stroke={rainbowColor(pts[i], i)}
          strokeWidth={size}
          strokeLinecap="round"
        />,
      );
    }
    return <g key={idx}>{segs}</g>;
  }

  const d = pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${(p.x * W).toFixed(1)} ${(p.y * H).toFixed(1)}`)
    .join(" ");
  const width = tool === "highlighter" ? size * 1.8 : tool === "crayon" ? size * 0.9 : size * 0.8;
  const opacity = tool === "highlighter" ? 0.45 : tool === "crayon" ? 0.85 : 1;

  return (
    <g key={idx}>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={opacity}
      />
      {tool === "glitter" &&
        pts
          .filter((_, i) => i % 3 === 0)
          .map((p, i) => (
            <circle key={i} cx={(p.x * W).toFixed(1)} cy={(p.y * H).toFixed(1)} r={size * 0.35} fill="#fff8b0" opacity={0.9} />
          ))}
    </g>
  );
}

export default function StrokesPreview({ strokes, title = "Your drawing" }) {
  if (!Array.isArray(strokes) || strokes.length === 0) return null;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={title}
      preserveAspectRatio="xMidYMid meet"
      style={{ width: "100%", height: "100%", display: "block", background: BG }}
    >
      {strokes.map((stroke, idx) => renderStroke(stroke, idx))}
    </svg>
  );
}
