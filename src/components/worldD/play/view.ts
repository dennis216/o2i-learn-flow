// How big the interface is drawn. The whole of it is laid out for a window of
// about 1150 x 630 and then drawn larger on larger screens, in quarter steps,
// so that words and buttons keep their size to the eye. `view` is the window
// in the interface's own units: lay out with these, never with innerWidth.
export const view = { w: 1280, h: 720, k: 1, /** fingers, not a mouse */ touch: typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches };
export function fitView(own: number) {
  const auto = Math.max(1, Math.min(3, Math.floor(Math.min(innerWidth / 1150, innerHeight / 630) * 4) / 4));
  view.k = auto * own; view.w = innerWidth / view.k; view.h = innerHeight / view.k;
  return view.k;
}
