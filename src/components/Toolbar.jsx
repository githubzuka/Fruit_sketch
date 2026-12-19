// Shared drawing toolbar used by every canvas (main drawing page + contribute).
// Supports pencil, brush, marker, spray and eraser, a full palette with a
// custom colour picker, brush size and undo / redo / clear actions.

import {
  PencilIcon,
  EraserIcon,
  BrushIcon,
  TrashIcon,
  UndoIcon,
} from "./Icons";

export const PALETTE = [
  { value: "#263238", name: "Ink" },
  { value: "#5a4db4", name: "Purple" },
  { value: "#d9548a", name: "Pink" },
  { value: "#e2574c", name: "Red" },
  { value: "#f1b643", name: "Yellow" },
  { value: "#3d8f6c", name: "Green" },
  { value: "#4a90d6", name: "Blue" },
  { value: "#8d5a3a", name: "Brown" },
  { value: "#ffffff", name: "White" },
  { value: "#111111", name: "Black" },
  { value: "#00bcd4", name: "Cyan" },
  { value: "#ff7043", name: "Orange" },
];

export const TOOLS = [
  { id: "pen", label: "Pencil", multiplier: 1, alpha: 1, Icon: PencilIcon },
  { id: "brush", label: "Brush", multiplier: 2.2, alpha: 1, Icon: BrushIcon },
  { id: "marker", label: "Marker", multiplier: 3.2, alpha: 0.35, Icon: MarkerIcon },
  { id: "spray", label: "Spray", multiplier: 4, alpha: 0.5, Icon: SprayIcon },
  { id: "eraser", label: "Eraser", multiplier: 2.4, alpha: 1, Icon: EraserIcon },
];

const P = { width: "1em", height: "1em", viewBox: "0 0 16 16", fill: "currentColor", "aria-hidden": "true" };

export function MarkerIcon(props) {
  return (
    <svg {...P} {...props}>
      <path d="M11.75 3.45 12.55 4.25c.55.55.55 1.45 0 2L8.1 10.7l-2.8-2.8 4.45-4.45c.55-.55 1.45-.55 2 0z" />
      <path d="M4.6 8.6 1.9 11.3l2.8 2.8 2.7-2.7z" />
      <path d="M1.4 15h4.2" />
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
        <span className="toolbar-label">Tools</span>
        <div className="toolbar-group" role="group" aria-label="Drawing tool">
          {TOOLS.map(({ id, label, Icon }) => (
            <button
              type="button"
              key={id}
              className={`toolbar-tool ${tool === id ? "is-selected" : ""}`}
              onClick={() => onToolChange(id)}
              aria-pressed={tool === id}
              title={label}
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
          <span>Custom colour</span>
        </label>
      </div>

      <div className="toolbar-section">
        <label className="toolbar-size" htmlFor="toolbar-brush-size">
          <span className="control-label">
            <span>Brush size</span>
            <strong>{brushSize}</strong>
          </span>
          <input
            id="toolbar-brush-size"
            type="range"
            min="2"
            max="28"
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
          <button type="button" onClick={onRedo} disabled={!canRedo} title="Redo">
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
