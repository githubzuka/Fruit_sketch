// Shared kid-friendly drawing toolbar used by every canvas.
// Includes 9 fun tools: Pencil, Brush, Crayon, Marker, Highlighter, Rainbow,
// Glitter, Spray and Eraser + 14 cheerful colours + custom picker + Undo/Redo/Clear.

import {
  PencilIcon,
  EraserIcon,
  BrushIcon,
  TrashIcon,
  UndoIcon,
} from "./Icons";

export const PALETTE = [
  { value: "#263238", name: "Ink" },
  { value: "#111111", name: "Black" },
  { value: "#e2574c", name: "Red" },
  { value: "#ff7043", name: "Orange" },
  { value: "#f1b643", name: "Yellow" },
  { value: "#a3d977", name: "Lime" },
  { value: "#3d8f6c", name: "Green" },
  { value: "#00bcd4", name: "Cyan" },
  { value: "#4a90d6", name: "Blue" },
  { value: "#5a4db4", name: "Purple" },
  { value: "#d9548a", name: "Pink" },
  { value: "#8d5a3a", name: "Brown" },
  { value: "#f5c2d1", name: "Peach" },
  { value: "#ffffff", name: "White" },
];

const P = { width: "1em", height: "1em", viewBox: "0 0 16 16", fill: "currentColor", "aria-hidden": "true" };

export function CrayonIcon(props) {
  return (
    <svg {...P} {...props}>
      <path d="M12.1 1.5a1.5 1.5 0 0 1 2.12 0l.28.28a1.5 1.5 0 0 1 0 2.12L6.2 12.2l-3.9 1.3a.5.5 0 0 1-.63-.63l1.3-3.9z" />
      <path d="m4.5 7.5 4 4" stroke="currentColor" strokeWidth="1.2" fill="none" opacity="0.5" />
    </svg>
  );
}

export function MarkerIcon(props) {
  return (
    <svg {...P} {...props}>
      <path d="M11.75 3.45 12.55 4.25c.55.55.55 1.45 0 2L8.1 10.7l-2.8-2.8 4.45-4.45c.55-.55 1.45-.55 2 0z" />
      <path d="M4.6 8.6 1.9 11.3l2.8 2.8 2.7-2.7z" />
      <path d="M1.4 15h4.2" />
    </svg>
  );
}

export function HighlighterIcon(props) {
  return (
    <svg {...P} {...props}>
      <rect x="2" y="5" width="12" height="6" rx="2" opacity="0.55" />
      <path d="M1 12.5h14v1.5H1z" />
    </svg>
  );
}

export function RainbowIcon(props) {
  return (
    <svg {...P} {...props}>
      <path d="M2 12a6 6 0 0 1 12 0" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M4.8 12a3.2 3.2 0 0 1 6.4 0" fill="none" stroke="currentColor" strokeWidth="1.6" opacity="0.7" />
    </svg>
  );
}

export function GlitterIcon(props) {
  return (
    <svg {...P} {...props}>
      <path d="M8 1l1.4 3.6L13 6l-3.6 1.4L8 11 6.6 7.4 3 6l3.6-1.4z" />
      <circle cx="13" cy="12" r="1.2" />
      <circle cx="3" cy="12.5" r="1" />
    </svg>
  );
}

export function SprayIcon(props) {
  return (
    <svg {...P} {...props}>
      <circle cx="5" cy="6" r="1" />
      <circle cx="8" cy="4" r="1" />
      <circle cx="9.5" cy="7" r="1" />
      <circle cx="6" cy="9" r="1" />
      <circle cx="10" cy="10.5" r="1" />
      <circle cx="4" cy="11.5" r="1" />
      <circle cx="7.5" cy="12.5" r="1" />
    </svg>
  );
}

function RedoIcon(props) {
  return (
    <svg {...P} {...props}>
      <path fillRule="evenodd" d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2z" />
      <path d="M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466" />
    </svg>
  );
}

export const TOOLS = [
  { id: "pen", label: "Pencil", multiplier: 1, alpha: 1, Icon: PencilIcon, key: "P" },
  { id: "brush", label: "Brush", multiplier: 2.2, alpha: 1, Icon: BrushIcon, key: "B" },
  { id: "crayon", label: "Crayon", multiplier: 2.4, alpha: 0.85, Icon: CrayonIcon, key: "C" },
  { id: "marker", label: "Marker", multiplier: 3.2, alpha: 0.35, Icon: MarkerIcon, key: "M" },
  { id: "highlighter", label: "Glow", multiplier: 4.2, alpha: 0.28, Icon: HighlighterIcon, key: "H" },
  { id: "rainbow", label: "Rainbow", multiplier: 2.4, alpha: 1, Icon: RainbowIcon, key: "R" },
  { id: "glitter", label: "Glitter", multiplier: 2.8, alpha: 0.9, Icon: GlitterIcon, key: "G" },
  { id: "spray", label: "Spray", multiplier: 4, alpha: 0.5, Icon: SprayIcon, key: "S" },
  { id: "eraser", label: "Eraser", multiplier: 2.6, alpha: 1, Icon: EraserIcon, key: "E" },
];

export default function Toolbar({
  tool,
  onToolChange,
  color,
  onColorChange,
  customColor,
  onCustomColorChange,
  brushSize,
  onBrushSizeChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onClear,
  canClear,
  compact = false,
}) {
  return (
    <div className={`canvas-toolbar${compact ? " is-compact" : ""}`}>
      <div className="toolbar-section">
        <span className="toolbar-label">Art Tools</span>
        <div className="toolbar-group toolbar-group-kids" role="group" aria-label="Drawing tool">
          {TOOLS.map(({ id, label, Icon, key }) => (
            <button
              type="button"
              key={id}
              className={`toolbar-tool${id === "rainbow" ? " is-rainbow" : ""}${tool === id ? " is-selected" : ""}`}
              onClick={() => onToolChange(id)}
              aria-pressed={tool === id}
              title={`${label} (${key})`}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="toolbar-section">
        <span className="toolbar-label">Colours</span>
        <div className="toolbar-group color-grid" role="group" aria-label="Pencil color">
          {PALETTE.map((swatch) => (
            <button
              type="button"
              key={swatch.value}
              className={`color-swatch ${color === swatch.value ? "is-selected" : ""}`}
              style={{ "--swatch-color": swatch.value }}
              onClick={() => onColorChange(swatch.value)}
              aria-label={`Select ${swatch.name}`}
              aria-pressed={color === swatch.value}
              title={swatch.name}
            />
          ))}
        </div>
        <label className="custom-color" title="Pick any colour">
          <input
            type="color"
            value={customColor || color}
            onChange={(e) => {
              onCustomColorChange?.(e.target.value);
              onColorChange(e.target.value);
            }}
            aria-label="Pick a custom colour"
          />
          <span>Pick any colour</span>
        </label>
      </div>

      <div className="toolbar-section">
        <label className="toolbar-size" htmlFor="toolbar-brush-size">
          <span className="control-label">
            <span>Brush size</span>
            <strong>{brushSize}px</strong>
          </span>
          <input
            id="toolbar-brush-size"
            type="range"
            min="2"
            max="32"
            value={brushSize}
            onChange={(e) => onBrushSizeChange(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="toolbar-section">
        <span className="toolbar-label">Actions</span>
        <div className="toolbar-actions" role="group" aria-label="Drawing actions">
          <button type="button" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
            <UndoIcon /> Undo
          </button>
          <button type="button" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)">
            <RedoIcon /> Redo
          </button>
          <button type="button" className="toolbar-clear" onClick={onClear} disabled={!canClear} title="Clear all">
            <TrashIcon /> Clear
          </button>
        </div>
      </div>
    </div>
  );
}
