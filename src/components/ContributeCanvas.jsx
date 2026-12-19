import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import Toolbar from "./Toolbar";
import { createStroke, drawStroke } from "./drawingEngine";

const INITIAL_COLOR = "#263238";

export const DrawingCanvas = forwardRef(function DrawingCanvas({ label }, ref) {
  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  const redoRef = useRef([]);
  const activeRef = useRef(null);
  const [strokes, setStrokes] = useState([]);
  const [redoCount, setRedoCount] = useState(0);
  const [active, setActive] = useState(null);
  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState(INITIAL_COLOR);
  const [customColor, setCustomColor] = useState(INITIAL_COLOR);
  const [brushSize, setBrushSize] = useState(6);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.getContext("2d").setTransform(ratio, 0, 0, ratio, 0, 0);
      setSize({ width, height });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!context || !size.width) return;
    context.clearRect(0, 0, size.width, size.height);
    strokes.forEach((stroke) => drawStroke(context, stroke, size.width, size.height));
    if (active) drawStroke(context, active, size.width, size.height);
  }, [strokes, active, size]);

  const pointFrom = (event) => {
    const bounds = canvasRef.current.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
    };
  };

  const start = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const stroke = createStroke(tool, color, brushSize, pointFrom(event));
    redoRef.current = [];
    setRedoCount(0);
    activeRef.current = stroke;
    setActive(stroke);
  };

  const move = (event) => {
    if (!activeRef.current) return;
    event.preventDefault();
    const stroke = { ...activeRef.current, points: [...activeRef.current.points, pointFrom(event)] };
    activeRef.current = stroke;
    setActive(stroke);
  };

  const end = () => {
    if (!activeRef.current) return;
    strokesRef.current = [...strokesRef.current, activeRef.current];
    setStrokes(strokesRef.current);
    activeRef.current = null;
    setActive(null);
  };

  const undo = () => {
    if (!strokesRef.current.length) return;
    const removed = strokesRef.current[strokesRef.current.length - 1];
    redoRef.current = [...redoRef.current, removed];
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokes(strokesRef.current);
    setRedoCount(redoRef.current.length);
  };

  const redo = () => {
    if (!redoRef.current.length) return;
    const restored = redoRef.current[redoRef.current.length - 1];
    redoRef.current = redoRef.current.slice(0, -1);
    strokesRef.current = [...strokesRef.current, restored];
    setStrokes(strokesRef.current);
    setRedoCount(redoRef.current.length);
  };

  const clear = () => {
    strokesRef.current = [];
    redoRef.current = [];
    setStrokes([]);
    setRedoCount(0);
    activeRef.current = null;
    setActive(null);
  };

  // Expose a white-background PNG export + clear for the contribute flow.
  useImperativeHandle(ref, () => ({
    toBlob: (type, quality) => {
      const canvas = canvasRef.current;
      if (!canvas) return Promise.reject(new Error("Canvas not ready"));
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const context = exportCanvas.getContext("2d");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      context.drawImage(canvas, 0, 0);
      return new Promise((resolve, reject) =>
        exportCanvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))), type, quality),
      );
    },
    clearCanvas: clear,
  }));

  return (
    <div className="contribute-canvas-wrap">
      <div className="contribute-canvas-area">
        <canvas
          ref={canvasRef}
          className={`drawing-surface ${tool === "eraser" ? "is-erasing" : ""}`}
          aria-label={label}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
        {!strokes.length && !active && (
          <div className="canvas-empty-hint" aria-hidden="true"><p>Draw here! ✏️</p></div>
        )}
      </div>

      <Toolbar
        tool={tool}
        onToolChange={setTool}
        color={color}
        onColorChange={(value) => {
          setColor(value);
          if (tool === "eraser") setTool("pen");
        }}
        customColor={customColor}
        onCustomColorChange={setCustomColor}
        brushSize={brushSize}
        onBrushSizeChange={setBrushSize}
        onUndo={undo}
        onRedo={redo}
        canUndo={strokes.length > 0}
        canRedo={redoCount > 0}
        onClear={clear}
        canClear={strokes.length > 0 || redoCount > 0}
      />
    </div>
  );
});
