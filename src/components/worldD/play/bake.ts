// The packed form of the houses painted ahead of time (assets/houses.bin):
// a JSON outline, with the long arrays behind it one after another, gzipped.
type Long = Uint8Array | Uint8ClampedArray | Int8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array | Float64Array;
const KINDS = { Uint8Array, Uint8ClampedArray, Int8Array, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array } as const;
export function pack(v: unknown): Uint8Array {
  const parts: Uint8Array[] = []; let at = 0;
  const walk = (x: unknown): unknown => {
    if (ArrayBuffer.isView(x)) {
      const a = x as Long, b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), gap = (8 - (at % 8)) % 8;
      if (gap) { parts.push(new Uint8Array(gap)); at += gap; }
      const o = { $: [a.constructor.name, at, a.length] }; parts.push(b); at += b.length; return o;
    }
    if (typeof x === 'number' && !Number.isFinite(x)) return { $n: String(x) };
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).filter(([, q]) => q !== undefined).map(([k, q]) => [k, walk(q)]));
    return x;
  };
  const head = new TextEncoder().encode(JSON.stringify(walk(v))), pad = (8 - ((8 + head.length) % 8)) % 8, out = new Uint8Array(8 + head.length + pad + at);
  new DataView(out.buffer).setUint32(0, head.length, true); out.set(head, 8);
  let q = 8 + head.length + pad; for (const p of parts) { out.set(p, q); q += p.length; }
  return out;
}
export function unpack(b: Uint8Array): unknown {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), base = 8 + n + ((8 - ((8 + n) % 8)) % 8);
  return JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n)), (_, x) => {
    if (x && typeof x === 'object') {
      if (Array.isArray(x.$)) { const [k, at, len] = x.$ as [keyof typeof KINDS, number, number], K = KINDS[k]; return new K(b.slice(base + at, base + at + len * K.BYTES_PER_ELEMENT).buffer as ArrayBuffer, 0, len); }
      if (typeof x.$n === 'string') return Number(x.$n);
    }
    return x;
  });
}
