import { ref, computed, type Ref } from "vue";

/**
 * Horizontal swipe / drag for a slide track (works for touch, pen and mouse).
 * Vertical gestures are left to the browser so the page can still scroll
 * (the swipe surface should use `touch-action: pan-y`).
 */
export function useSwipe(index: Ref<number>, count: () => number) {
  const offset = ref(0);
  const dragging = ref(false);

  let pointerId = -1;
  let startX = 0;
  let startY = 0;
  let startT = 0;
  let width = 1;
  let axis: "x" | "y" | null = null;
  let moved = false;

  const onPointerDown = (e: PointerEvent) => {
    if (count() < 2) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button, a")) return;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    startT = performance.now();
    width = (e.currentTarget as HTMLElement).clientWidth || 1;
    axis = null;
    moved = false;
    dragging.value = true;
    offset.value = 0;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging.value || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!axis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (axis === "y") {
        dragging.value = false;
        return;
      }
      (e.currentTarget as HTMLElement).setPointerCapture?.(pointerId);
    }
    moved = true;
    const i = index.value;
    const atEdge = (i === 0 && dx > 0) || (i === count() - 1 && dx < 0);
    offset.value = atEdge ? dx * 0.3 : dx; // rubber-band at the ends
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!dragging.value || e.pointerId !== pointerId) return;
    dragging.value = false;
    const dx = e.clientX - startX;
    const velocity = Math.abs(dx) / Math.max(1, performance.now() - startT);
    const passed = Math.abs(dx) > width * 0.18 || (velocity > 0.45 && Math.abs(dx) > 24);
    if (axis === "x" && passed) {
      if (dx < 0 && index.value < count() - 1) index.value++;
      else if (dx > 0 && index.value > 0) index.value--;
    }
    offset.value = 0;
  };

  const onPointerCancel = () => {
    dragging.value = false;
    offset.value = 0;
  };

  /** True once if the last gesture was a drag — use it to swallow the trailing click. */
  const wasDrag = () => {
    const m = moved;
    moved = false;
    return m;
  };

  const trackStyle = computed(() => ({
    transform: `translate3d(calc(${-index.value * 100}% + ${offset.value}px), 0, 0)`,
    transition: dragging.value ? "none" : "transform 0.38s cubic-bezier(0.22, 1, 0.36, 1)",
  }));

  return {
    dragging,
    trackStyle,
    wasDrag,
    handlers: {
      pointerdown: onPointerDown,
      pointermove: onPointerMove,
      pointerup: onPointerUp,
      pointercancel: onPointerCancel,
    },
  };
}
