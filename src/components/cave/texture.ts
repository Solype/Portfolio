/** Procedural textures, drawn once on a canvas and reused as data URLs (much lighter than live SVG filters). */

const cache = new Map<string, string>();

export function rng(seed: number) {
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

/** Near-black used for every outline: the cave is drawn like an inked engraving. */
export const INK = "#060403";

type RGB = [number, number, number];
const rgb = (c: RGB, k: number) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(",")})`;

export function draw(key: string, w: number, h: number, type: "image/jpeg" | "image/png", paint: (ctx: CanvasRenderingContext2D) => void): string {
    const hit = cache.get(key);
    if (hit) return hit;
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    paint(canvas.getContext("2d")!);
    const url = canvas.toDataURL(type, 0.85);
    cache.set(key, url);
    return url;
}

/** A stroke that swells in the middle, like a pen's. */
function penStroke(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, width: number) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = (-(y2 - y1) / len) * width, ny = ((x2 - x1) / len) * width;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx + nx, my + ny, x2, y2);
    ctx.quadraticCurveTo(mx - nx, my - ny, x1, y1);
    ctx.fill();
}

/**
 * Rock: a height map lit from the top left, then cut into a few flat tones with ink in the hollows.
 * `tint` is the stone colour, `rough` how sharp the relief is.
 */
export function rock(tint: RGB = [104, 92, 80], seed = 7, rough = 5, size = 256): string {
    return draw(`rock:${tint}:${seed}:${rough}:${size}`, size, size, "image/jpeg", (ctx) => {
        const h = noise(size, seed, 5);
        const img = ctx.createImageData(size, size);
        const [lx, ly, lz] = [-0.55, -0.6, 0.58];
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const i = y * size + x;
                const dx = (h[y * size + ((x + 1) % size)] - h[y * size + ((x - 1 + size) % size)]) * rough * 2;
                const dy = (h[((y + 1) % size) * size + x] - h[((y - 1 + size) % size) * size + x]) * rough * 2;
                const light = Math.max(0, (-dx * lx - dy * ly + lz) / Math.hypot(dx, dy, 1));
                const v = light * (0.6 + 0.8 * h[i]);
                const shade = v < 0.3 ? 0.3 : v < 0.5 ? 0.68 : v < 0.78 ? 0.95 : 1.2;
                img.data.set([tint[0] * shade, tint[1] * shade, tint[2] * shade, 255], i * 4);
            }
        }
        ctx.putImageData(img, 0, 0);
        const rand = rng(seed * 7);
        ctx.fillStyle = INK;
        for (let i = 0; i < size / 12; i++) {
            const x = rand() * size, y = rand() * size, l = 6 + rand() * 16;
            penStroke(ctx, x, y, x + l, y - l * 0.8, 1.2);
        }
    });
}

/** Tileable courses of cut stone: flat tones, thick ink joints, hatching in the shadow of every block. */
export function masonry(tint: RGB, seed: number, rows = 4, size = 512): string {
    return draw(`masonry:${tint}:${seed}:${rows}:${size}`, size, size, "image/jpeg", (ctx) => {
        const rand = rng(seed);
        ctx.fillStyle = INK;
        ctx.fillRect(0, 0, size, size);
        const rowH = size / rows;
        for (let r = 0; r < rows; r++) {
            const start = rand() * size;
            for (let used = 0; used < size; ) {
                let w = rowH * (1 + rand() * 0.9);
                if (size - used - w < rowH * 0.8) w = size - used;
                const x = start + used, y = r * rowH, j = () => 3 + rand() * 6;
                const q = [x + j(), y + j(), x + w - j(), y + j(), x + w - j(), y + rowH - j(), x + j(), y + rowH - j()];
                const tone = 0.72 + rand() * 0.42;
                const cut = 0.45 + rand() * 0.35;
                const strokes = Array.from({ length: 9 }, () => [rand(), rand(), rand()]);
                const crack = rand() < 0.35 ? Array.from({ length: 5 }, () => rand()) : null;
                const outline = () => {
                    ctx.beginPath();
                    ctx.moveTo(q[0], q[1]);
                    ctx.lineTo(q[2], q[3]);
                    ctx.lineTo(q[4], q[5]);
                    ctx.lineTo(q[6], q[7]);
                    ctx.closePath();
                };
                // Drawn twice, so a block crossing the right edge comes back on the left.
                for (const shift of [0, -size]) {
                    ctx.save();
                    ctx.translate(shift, 0);
                    outline();
                    ctx.clip();
                    ctx.fillStyle = rgb(tint, tone);
                    ctx.fillRect(x, y, w, rowH);
                    ctx.fillStyle = rgb(tint, tone * 0.62);
                    ctx.beginPath();
                    ctx.moveTo(x + w, y + rowH * 0.1);
                    ctx.lineTo(x + w * cut, y + rowH * 0.72);
                    ctx.lineTo(x, y + rowH * 0.8);
                    ctx.lineTo(x, y + rowH);
                    ctx.lineTo(x + w, y + rowH);
                    ctx.fill();
                    ctx.fillStyle = rgb(tint, tone * 1.4);
                    ctx.fillRect(x + w * 0.04, q[1], w * cut, 4);
                    ctx.fillRect(Math.max(q[0], q[6]), y, 3, rowH * cut);
                    ctx.fillStyle = INK;
                    strokes.forEach(([a, b, c], i) => {
                        const sx = x + w - 6 - i * 9 - a * 5;
                        penStroke(ctx, sx, y + rowH - 4, sx + 12 + b * 16, y + rowH - 18 - c * rowH * 0.3, 2);
                    });
                    if (crack) {
                        ctx.strokeStyle = INK;
                        ctx.lineWidth = 2.5;
                        ctx.beginPath();
                        ctx.moveTo(x + w * (0.2 + crack[0] * 0.5), y);
                        crack.slice(1).forEach((c, i) => ctx.lineTo(x + w * (0.2 + c * 0.45), y + ((i + 1) * rowH) / 6));
                        ctx.stroke();
                    }
                    ctx.restore();
                }
                used += w;
            }
        }
    });
}

/** Dark planks with inked grain. */
export function wood(tint: RGB = [104, 66, 40], seed = 5, size = 256): string {
    return draw(`wood:${tint}:${seed}:${size}`, size, size, "image/jpeg", (ctx) => {
        const rand = rng(seed);
        const plank = size / 4;
        for (let p = 0; p < 4; p++) {
            ctx.fillStyle = rgb(tint, 0.75 + rand() * 0.35);
            ctx.fillRect(0, p * plank, size, plank);
            ctx.fillStyle = rgb(tint, 1.3);
            ctx.fillRect(0, p * plank + 3, size, 2);
            ctx.fillStyle = INK;
            for (let i = 0; i < 9; i++) {
                const x = rand() * size, y = p * plank + 8 + rand() * (plank - 12);
                penStroke(ctx, x, y, x + 30 + rand() * 80, y + rand() * 4 - 2, 1.5);
            }
            ctx.fillRect(0, p * plank, size, 3);
        }
    });
}

/** A frame of ink bleeding in from the edges of the screen, stretched over the scene. */
export function inkFrame(): string {
    return draw("ink-frame", 1024, 640, "image/png", (ctx) => {
        const rand = rng(99);
        const [w, h] = [1024, 640];
        ctx.fillStyle = INK;
        for (let i = 0; i < 620; i++) {
            const side = i % 4, t = rand(), long = 0.02 * h + rand() ** 3 * (side < 2 ? 0.15 * h : 0.07 * w), lean = (rand() - 0.3) * 70;
            const x = side < 2 ? t * w : side === 2 ? -4 : w + 4;
            const y = side < 2 ? (side === 0 ? -4 : h + 4) : t * h;
            const half = 4 + rand() * 11;
            ctx.beginPath();
            if (side < 2) {
                ctx.moveTo(x - half, y);
                ctx.lineTo(x + half, y);
                ctx.lineTo(x + lean, y + (side === 0 ? long : -long));
            } else {
                ctx.moveTo(x, y - half);
                ctx.lineTo(x, y + half);
                ctx.lineTo(x + (side === 2 ? long : -long), y + lean);
            }
            ctx.fill();
        }
    });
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
