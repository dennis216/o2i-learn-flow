// Imported first by the painters' worker: the art modules make their canvases
// with document.createElement, which a worker does not have. There every such
// canvas is an OffscreenCanvas instead.
const g = globalThis as unknown as { document?: unknown };
if (typeof g.document === 'undefined') g.document = { createElement: () => new OffscreenCanvas(1, 1) };
export {};
