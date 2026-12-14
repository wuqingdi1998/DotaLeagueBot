"use client";

import {
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

const dragThreshold = 4;

type DragState = {
  pointerId: number;
  startScrollLeft: number;
  startX: number;
  hasMoved: boolean;
};

type HorizontalDragScrollProps = Pick<
  ComponentPropsWithoutRef<"div">,
  "aria-label" | "role" | "tabIndex" | "onScroll"
> & { children: ReactNode; className: string };

export function HorizontalDragScroll({
  children,
  className,
  ...props
}: HorizontalDragScrollProps) {
  const dragStateRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const startDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (
      event.pointerType === "touch" ||
      event.button !== 0 ||
      event.target === event.currentTarget ||
      event.currentTarget.scrollWidth <= event.currentTarget.clientWidth
    ) return;
    dragStateRef.current = {
      pointerId: event.pointerId,
      startScrollLeft: event.currentTarget.scrollLeft,
      startX: event.clientX,
      hasMoved: false,
    };
  };

  const continueDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;
    const movement = event.clientX - dragState.startX;
    if (!dragState.hasMoved) {
      if (Math.abs(movement) < dragThreshold) return;
      dragState.hasMoved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsDragging(true);
    }
    event.currentTarget.scrollLeft = dragState.startScrollLeft - movement;
    event.preventDefault();
  };

  const stopDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    suppressClickRef.current = dragState.hasMoved;
    dragStateRef.current = null;
    setIsDragging(false);
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
  };

  return (
    <div
      {...props}
      className={isDragging ? `${className} is-dragging` : className}
      onPointerDown={startDragging}
      onPointerMove={continueDragging}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onPointerLeave={(event) => {
        if (dragStateRef.current?.hasMoved) return;
        if (dragStateRef.current?.pointerId === event.pointerId) {
          dragStateRef.current = null;
        }
      }}
      onClickCapture={(event) => {
        if (!suppressClickRef.current) return;
        event.preventDefault();
        event.stopPropagation();
      }}
      onDragStart={(event) => event.preventDefault()}
    >
      {children}
    </div>
  );
}
