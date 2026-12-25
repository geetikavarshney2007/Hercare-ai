import React, { useEffect, useRef, useState } from 'react';

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Interactive image redaction overlay supporting mouse and touch drag-to-draw
 * black boxes with Undo. Box coordinates are normalized (0..1) to the image.
 */
export default function PrivacyMask({ imageUrl, boxes, onBoxesChange }) {
  const canvasRef = useRef(null);
  const dragStartRef = useRef(null);
  const [draftBox, setDraftBox] = useState(null);
  const [imageReady, setImageReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = '#000000';
    for (const box of boxes) {
      ctx.fillRect(
        box.x * width,
        box.y * height,
        box.width * width,
        box.height * height
      );
    }

    if (draftBox) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(
        draftBox.x * width,
        draftBox.y * height,
        draftBox.width * width,
        draftBox.height * height
      );
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(
        draftBox.x * width,
        draftBox.y * height,
        draftBox.width * width,
        draftBox.height * height
      );
      ctx.setLineDash([]);
    }
  }, [boxes, draftBox, imageUrl, imageReady]);

  function getNormalizedPoint(event) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
    return { x, y };
  }

  function buildBox(start, end) {
    return {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      width: Math.abs(end.x - start.x),
      height: Math.abs(end.y - start.y),
    };
  }

  function handlePointerDown(event) {
    event.preventDefault();
    const point = getNormalizedPoint(event);
    if (!point) return;

    if (event.currentTarget.setPointerCapture) {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    }

    dragStartRef.current = point;
    setDraftBox({ x: point.x, y: point.y, width: 0, height: 0 });
  }

  function handlePointerMove(event) {
    if (!dragStartRef.current) return;
    event.preventDefault();
    const point = getNormalizedPoint(event);
    if (!point) return;

    setDraftBox(buildBox(dragStartRef.current, point));
  }

  function finishDrag(event) {
    if (!dragStartRef.current) return;
    event.preventDefault();

    const point = getNormalizedPoint(event);
    const finalBox = point
      ? buildBox(dragStartRef.current, point)
      : draftBox;

    dragStartRef.current = null;
    setDraftBox(null);

    if (finalBox && (finalBox.width > 0.01 || finalBox.height > 0.01)) {
      onBoxesChange([...boxes, finalBox]);
    }
  }

  function handleUndo() {
    if (boxes.length === 0) return;
    onBoxesChange(boxes.slice(0, -1));
  }

  return (
    <div className="mask-container">
      <div className="mask-toolbar">
        <span className="mask-hint">
          Drag on the image to draw black boxes over personal details.
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-compact"
          onClick={handleUndo}
          disabled={boxes.length === 0}
        >
          Undo ({boxes.length})
        </button>
      </div>

      <div className="mask-stage">
        <img
          src={imageUrl}
          alt="Uploaded report preview"
          className="mask-image"
          draggable={false}
          onLoad={() => setImageReady((prev) => !prev)}
        />
        <canvas
          ref={canvasRef}
          className="mask-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          aria-label="Draw black boxes to hide personal details"
        />
      </div>
    </div>
  );
}
