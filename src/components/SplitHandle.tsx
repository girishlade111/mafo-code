import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

interface SplitHandleProps {
  orientation: 'vertical' | 'horizontal';
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  step?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function SplitHandle({
  orientation,
  value,
  min,
  max,
  onChange,
  label,
  step = 16,
}: SplitHandleProps) {
  const [dragging, setDragging] = useState(false);
  const draggingRef = useRef(false);
  const startRef = useRef({ position: 0, value });

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    draggingRef.current = true;
    startRef.current = {
      position: orientation === 'horizontal' ? event.clientY : event.clientX,
      value,
    };
    setDragging(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic or headless pointer events may not support pointer capture.
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    if (orientation === 'horizontal') {
      const delta = startRef.current.position - event.clientY;
      onChange(clamp(startRef.current.value + delta, min, max));
      return;
    }
    const parent = event.currentTarget.parentElement;
    if (!parent) return;
    const width = parent.getBoundingClientRect().width;
    if (width <= 0) return;
    const delta = (event.clientX - startRef.current.position) / width;
    onChange(clamp(Number((startRef.current.value + delta).toFixed(4)), min, max));
  };

  const finish = (event: ReactPointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release failures when capture was unavailable.
    }
    setDragging(false);
  };

  return (
    <div
      className={`split-handle${orientation === 'horizontal' ? ' split-handle--horizontal' : ''}${
        dragging ? ' is-dragging' : ''
      }`}
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={orientation}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(3))}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      onDoubleClick={() => onChange(orientation === 'vertical' ? 0.5 : 190)}
      onKeyDown={(event) => {
        if (orientation === 'vertical') {
          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            onChange(clamp(Number((value - 0.02).toFixed(4)), min, max));
          } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            onChange(clamp(Number((value + 0.02).toFixed(4)), min, max));
          } else if (event.key === 'Home') {
            event.preventDefault();
            onChange(min);
          } else if (event.key === 'End') {
            event.preventDefault();
            onChange(max);
          }
          return;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          onChange(clamp(value + step, min, max));
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          onChange(clamp(value - step, min, max));
        }
      }}
    />
  );
}
