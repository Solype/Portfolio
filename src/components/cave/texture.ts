/** Procedural textures, drawn once on a canvas and reused as data URLs (much lighter than live SVG filters). */

const cache = new Map<string, string>();

function rng(seed: number) {
    return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Tileable fractal value noise in [0, 1], size x size. */
function noise(size: number, seed: number, octaves = 6): Float32Array {
    const rand = rng(seed);
    const out = new Float32Array(size * size);
    let amp = 1, total = 0;
    for (let o = 0, cells = 4; o < octaves; o++, cells *= 2, amp *= 0.5) {
        const grid = Array.from({ length: cells * cells }, rand);
        const at = (x: number, y: number) => grid[((y + cells) % cells) * cells + ((x + cells) % cells)];
        const step = size / cells;
        for (let y = 0; y < size; y++) {
            const gy = y / step, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy);
            for (let x = 0; x < size; x++) {
                const gx = x / step, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx);
                const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
                const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
                out[y * size + x] += amp * (top + (bottom - top) * sy);
            }
        }
        total += amp;
    }
    for (let i = 0; i < out.length; i++) out[i] /= total;
    return out;
}

/**
 * Rock: a height map lit from the top left, so it reads as relief.
 * `tint` is the stone colour, `rough` how sharp the relief is.
 */
export function rock(tint: [number, number, number] = [104, 92, 80], seed = 7, rough = 5, size = 256): string {
    const key = `rock:${tint}:${seed}:${rough}:${size}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const h = noise(size, seed);
    const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(size, size);
    const [lx, ly, lz] = [-0.55, -0.6, 0.58];
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const i = y * size + x;
            const dx = (h[y * size + ((x + 1) % size)] - h[y * size + ((x - 1 + size) % size)]) * rough;
            const dy = (h[((y + 1) % size) * size + x] - h[((y - 1 + size) % size) * size + x]) * rough;
            const len = Math.hypot(dx, dy, 1);
            const light = Math.max(0, (-dx * lx - dy * ly + lz) / len);
            const shade = (0.35 + 0.85 * light) * (0.7 + 0.5 * h[i]);
            img.data[i * 4] = Math.min(255, tint[0] * shade);
            img.data[i * 4 + 1] = Math.min(255, tint[1] * shade);
            img.data[i * 4 + 2] = Math.min(255, tint[2] * shade);
            img.data[i * 4 + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    const url = canvas.toDataURL("image/jpeg", 0.85);
    cache.set(key, url);
    return url;
}

/** Fine fibrous noise for paper and parchment, meant to be multiplied over a colour. */
export function grain(seed = 3, size = 256): string {
    const key = `grain:${seed}:${size}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const h = noise(size, seed, 7);
    const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(size, size);
    for (let i = 0; i < h.length; i++) {
        const v = 200 + h[i] * 55;
        img.data.set([v, v * 0.97, v * 0.92, 255], i * 4);
    }
    ctx.putImageData(img, 0, 0);
    const url = canvas.toDataURL("image/jpeg", 0.85);
    cache.set(key, url);
    return url;
}
