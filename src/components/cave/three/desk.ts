import * as THREE from "three";
import { JOURNEY } from "../story";
import { grain, rng, wood } from "../texture";
import { waxCandle } from "./clutter";
import { at, INK, inked, merged, painted, slab, tiled, toon, toonSlab, turned } from "./ink";

const W = 20, H = 7.5, D = 9;
const BRASS = 0xa5813f;
const INKY = "#2b1a0c";
const BLOOD = "#8c150c";

/** The desk with its inkwell and quill, and its candle. Leaves room for the parchment and the ball. */
export function makeDesk(): THREE.Group {
    const group = new THREE.Group();
    const map = tiled(wood([122, 76, 46], 9));
    const frame = toonSlab(0xffffff, { map }), panel = toonSlab(0x9c8a80, { map });
    const box = (x: number, y: number, z: number, w: number, h: number, d: number) => at(slab(w, h, d), x, y, z);
    const body: THREE.BufferGeometry[] = [box(0, H - 0.35, 0, W, 0.7, D), box(0, H - 0.95, 0, W - 0.7, 0.5, D - 0.7), box(0, 0.35, 0, W - 0.5, 0.7, D - 0.5)];
    const inset: THREE.BufferGeometry[] = [box(0, H / 2, 0, W - 2, H - 1.4, D - 2)];
    const [x0, z0] = [W / 2 - 1, D / 2 - 1];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) body.push(box(sx * x0, H / 2 - 0.2, sz * z0, 1.1, H - 1.4, 1.1));
    for (const side of [-1, 1]) {
        for (const x of [-x0 / 3, x0 / 3]) body.push(box(x, H / 2 - 0.2, side * z0, 0.8, H - 1.4, 0.8));
        for (const x of [-1, 0, 1]) inset.push(box((x * x0 * 2) / 3, H / 2 - 0.25, side * (z0 + 0.04), 3.6, 3.7, 0.5)); // raised panels
        inset.push(box(side * (x0 + 0.04), H / 2 - 0.25, 0, 0.5, 3.7, 4.4));
    }
    group.add(inked(merged(body), frame), inked(merged(inset), panel, 2));
    const knobs = [-1, 0, 1].map((x) => at(new THREE.SphereGeometry(0.22, 10, 8), (x * x0 * 2) / 3 + 1.3, H / 2 - 0.1, z0 + 0.5));

    // Candle in a brass saucer, back left.
    const { wax, fire } = waxCandle(1.9, 0.36, 5);
    const spot = new THREE.Vector3(-9, H, -3.1);
    knobs.push(at(turned([[0, 0], [0.75, 0], [0.95, 0.22], [0.86, 0.24], [0.6, 0.12], [0, 0.12]], 16), spot.x, spot.y, spot.z));
    knobs.push(at(new THREE.TorusGeometry(0.24, 0.07, 6, 12), spot.x + 0.2, spot.y + 0.2, spot.z + 1.05, 0, Math.PI / 2));
    const candle = inked(wax, toon(0xc8b489), 2);
    candle.position.set(spot.x, spot.y + 0.12, spot.z);
    fire.position.add(candle.position);
    group.add(candle, fire, inked(merged(knobs), toon(BRASS), 2));

    // Inkwell and quill, back right.
    const well = inked(turned([[0, 0], [0.85, 0], [0.95, 0.2], [0.9, 0.75], [0.5, 1.1], [0.46, 1.3], [0.6, 1.38], [0.6, 1.5], [0.4, 1.5], [0.38, 1.1], [0, 1]], 8), toon(0x33434f));
    well.position.set(3.2, H, -2.9);
    const feather = quill();
    feather.position.set(3.2, H + 0.35, -2.9);
    feather.rotation.set(-0.12, -0.5, -0.42);
    group.add(well, feather);

    return group;
}

/** Goose feather, about 5 units tall, its nib at the origin. */
function quill(): THREE.Group {
    const group = new THREE.Group();
    const length = 5.4, rows = 26;
    const bend = (t: number) => new THREE.Vector3(0.55 * t * t * length * 0.3, t * length, 0);
    const position: number[] = [], index: number[] = [];
    const rand = rng(8);
    // Section: a flat lozenge, its long axis across the feather; a few notches where the barbs have parted.
    for (let i = 0; i <= rows; i++) {
        const t = 0.24 + (i / rows) * 0.76, k = i / rows;
        const c = bend(t);
        const span = Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + k * 0.94)), 0.55) * 0.62 * (i && i < rows && rand() < 0.16 ? 0.62 : 1) + 0.015;
        position.push(c.x - span * 1.1, c.y - span * 0.5, -0.1 * span, c.x, c.y, 0.05, c.x + span * 0.75, c.y - span * 0.35, -0.1 * span, c.x, c.y, -0.05);
        if (i) for (let s = 0; s < 4; s++) {
            const a = (i - 1) * 4 + s, b = (i - 1) * 4 + ((s + 1) % 4);
            index.push(a, b, a + 4, b, b + 4, a + 4);
        }
    }
    const vane = new THREE.BufferGeometry();
    vane.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    vane.setIndex(index);
    const flat = vane.toNonIndexed();
    flat.computeVertexNormals();
    const spine = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 0.97].map(bend)), 20, 0.065, 6);
    group.add(inked(flat, toon(0xd8ccb0), 2), inked(spine, toon(0x8d7950), 0));
    return group;
}

/* ─────────────────────────────── Sheets of parchment ─────────────────────────────── */

/**
 * A sheet with a thickness following `line` (in the y/z plane, x being its sideways drift), `width` across.
 * Its written face looks up where the line runs towards +z. uv: u across, v from 1 at the start to 0 at the end.
 * `curl` lifts the sides, `torn` is how ragged they are. Two material groups: the written face, then the back and the edges.
 */
export function sheet(line: [number, number, number][], width: number, thickness: number, seed: number, rows = 200, curl = 0, torn = 1): { geometry: THREE.BufferGeometry; length: number } {
    const curve = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p)), false, "centripetal");
    curve.arcLengthDivisions = rows * 4;
    const length = curve.getLength();
    const rand = rng(seed);
    const cols = 8;
    const position: number[] = [], uv: number[] = [];
    let [left, right] = [0, 0];
    for (let i = 0; i <= rows; i++) {
        const t = i / rows, c = curve.getPointAt(t), d = curve.getTangentAt(t);
        const n = new THREE.Vector3(0, d.z, -d.y).normalize();
        // Torn edges: they wander, with a notch now and then.
        left = left * 0.7 + torn * ((rand() - 0.5) * 0.12 + (rand() < 0.05 ? 0.16 : 0));
        right = right * 0.7 + torn * ((rand() - 0.5) * 0.12 + (rand() < 0.05 ? 0.16 : 0));
        const wave = Math.sin(t * 23 + seed) * 0.5 + 0.5;
        for (const face of [1, -1]) {
            for (let k = 0; k <= cols; k++) {
                const u = k / cols;
                const x = c.x - width / 2 + left + u * (width - left - right);
                const lift = curl * Math.abs(2 * u - 1) ** 5 * (u < 0.5 ? wave : 1 - wave) + (face * thickness) / 2;
                position.push(x, c.y + n.y * lift, c.z + n.z * lift);
                uv.push(u, 1 - t);
            }
        }
    }
    const front: number[] = [], back: number[] = [];
    const stride = 2 * (cols + 1);
    const quad = (to: number[], a: number, b: number, c: number, d: number) => to.push(a, b, d, b, c, d);
    for (let i = 0; i < rows; i++) {
        const a = i * stride, b = a + cols + 1;
        for (let k = 0; k < cols; k++) {
            quad(front, a + k, a + k + stride, a + k + 1 + stride, a + k + 1);
            quad(back, b + k + 1, b + k + 1 + stride, b + k + stride, b + k);
        }
        quad(back, b, b + stride, a + stride, a);
        quad(back, a + cols, a + cols + stride, b + cols + stride, b + cols);
    }
    const end = rows * stride;
    for (let k = 0; k < cols; k++) {
        quad(back, k, k + 1, k + cols + 2, k + cols + 1);
        quad(back, end + k + 1, end + k, end + k + cols + 1, end + k + cols + 2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex([...front, ...back]);
    geometry.addGroup(0, front.length, 0);
    geometry.addGroup(front.length, back.length, 1);
    geometry.computeVertexNormals();
    return { geometry, length };
}

/** Points of a spiral of `turns` ending at the bottom of a roll of radius `r` at (y, z), ready to run on towards +z. */
export function rollIn(x: number, y: number, z: number, r: number, turns: number, drift = 0): [number, number, number][] {
    const steps = Math.round(turns * 14);
    return Array.from({ length: steps }, (_, i) => {
        const s = i / steps, a = -Math.PI / 2 - turns * 2 * Math.PI * (1 - s), k = r * (0.34 + 0.66 * s);
        return [x + drift * (s - 1), y + r + k * Math.sin(a), z + k * Math.cos(a)];
    });
}

/** The written face, and the plain back. */
export function paperMaterials(map: THREE.Texture): THREE.Material[] {
    return [toon(0xffffff, { map }), toon(0xb39c6a)];
}

/** Old paper: blotches, darker along both sides. */
export function paper(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const rand = rng(w + Math.round(h));
    ctx.fillStyle = "#d2c098";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 26000; i++) {
        const [x, y, r] = [rand() * w, rand() * h, 60 + rand() * 150];
        const stain = ctx.createRadialGradient(x, y, 0, x, y, r);
        stain.addColorStop(0, `rgba(125,88,40,${0.06 + rand() * 0.12})`);
        stain.addColorStop(1, "rgba(125,88,40,0)");
        ctx.fillStyle = stain;
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    const edge = ctx.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, "rgba(84,50,18,0.65)");
    edge.addColorStop(0.07, "rgba(84,50,18,0)");
    edge.addColorStop(0.93, "rgba(84,50,18,0)");
    edge.addColorStop(1, "rgba(84,50,18,0.65)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
}

/** Hasty lines of writing, not meant to be read. */
export function scribble(ctx: CanvasRenderingContext2D, rand: () => number, x0: number, y0: number, x1: number, y1: number, step: number) {
    ctx.lineWidth = step * 0.085;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let y = y0; y < y1; y += step) {
        let x = x0 + rand() * step * 0.7;
        const end = x1 - rand() ** 2 * (x1 - x0) * 0.6;
        while (x < end) {
            const letters = 2 + Math.floor(rand() * 6);
            ctx.moveTo(x, y);
            for (let i = 0; i < letters; i++) {
                ctx.quadraticCurveTo(x + step * 0.12, y - step * (0.2 + rand() * 0.5), x + step * 0.2, y);
                ctx.quadraticCurveTo(x + step * 0.28, y + step * 0.08, x + step * 0.38, y);
                x += step * 0.38;
            }
            x += step * 0.45;
        }
    }
    ctx.stroke();
}

function blot(ctx: CanvasRenderingContext2D, rand: () => number, x: number, y: number, r: number) {
    ctx.fillStyle = "#160d08";
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
        const a = (i / 22) * Math.PI * 2, k = r * (0.75 + 0.25 * Math.sin(a * 3 + x) + 0.12 * Math.sin(a * 5));
        ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }
    ctx.fill();
    for (let i = 0; i < 7; i++) {
        const a = rand() * 7, d = r * (1.3 + rand() * 0.9);
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.05 + rand() * 0.12), 0, 7);
        ctx.fill();
    }
}

/* ─────────────────────────────── The journey ─────────────────────────────── */

const SHEET = 6.4;
const PX = 100; // canvas pixels per unit

/** Creases across the sheet. */
function folds(ctx: CanvasRenderingContext2D, rand: () => number, w: number, h: number) {
    for (let y = 160; y < h; y += 240 + rand() * 260) {
        ctx.fillStyle = "rgba(84,50,18,0.16)";
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y + 30 * (rand() - 0.5));
        ctx.lineTo(w, y + 10 + 24 * rand());
        ctx.fill();
    }
}

type Line = { y: number; draw: (ctx: CanvasRenderingContext2D, top: number) => void };

/** The whole journey laid out on a sheet `w` pixels wide, `size` being the height of its paragraphs. */
function writeJourney(w: number, size: number): { lines: Line[]; height: number } {
    const measure = document.createElement("canvas").getContext("2d")!;
    const rand = rng(52);
    const margin = w * 0.1;
    const lines: Line[] = [];
    let y = size * 0.6;
    const put = (text: string, font: string, color: string, x: number, height: number, tilt: number) => {
        y += height;
        const at = y;
        lines.push({
            y: at,
            draw: (ctx, top) => {
                ctx.save();
                ctx.translate(x, top + at);
                ctx.rotate(tilt);
                ctx.font = font;
                ctx.fillStyle = color;
                ctx.textAlign = "left";
                ctx.fillText(text, 0, 0);
                ctx.restore();
            },
        });
    };
    const block = (text: string, font: string, color: string, x: number, height: number, tilt: number, hang = 0) => {
        measure.font = font;
        let row = "", indent = 0;
        for (const word of text.split(" ")) {
            if (row && measure.measureText(`${row} ${word}`).width > w - margin - x - indent) {
                put(row, font, color, x + indent, height, tilt);
                indent = hang;
                row = word;
            } else row = row ? `${row} ${word}` : word;
        }
        put(row, font, color, x + indent, height, tilt);
    };

    const title = `600 ${size * 2.7}px "Grenze Gotisch"`;
    measure.font = title;
    put("The Path", title, INKY, (w - measure.measureText("The Path").width) / 2, size * 2.6, -0.012);
    const rule = (y += size * 0.95);
    lines.push({
        y: rule,
        draw: (ctx, top) => {
            const [c, u] = [w / 2, size * 0.36];
            ctx.fillStyle = INKY;
            ctx.beginPath();
            for (const s of [-1, 1]) {
                ctx.moveTo(c + s * u * 13, top + rule);
                ctx.lineTo(c + s * u * 3, top + rule - u * 0.5);
                ctx.lineTo(c + s * u * 2, top + rule);
                ctx.lineTo(c + s * u * 3, top + rule + u * 0.5);
            }
            ctx.moveTo(c, top + rule - u);
            ctx.lineTo(c + u, top + rule);
            ctx.lineTo(c, top + rule + u);
            ctx.lineTo(c - u, top + rule);
            ctx.fill();
        },
    });
    for (const step of JOURNEY) {
        y += size * 1.1;
        const x = margin + rand() * size * 0.9, tilt = (rand() - 0.5) * 0.022;
        block(step.when, `italic ${size}px "IM Fell English"`, INKY, x, size * 1.15, tilt);
        block(step.what, `700 ${size * 1.3}px Cinzel`, BLOOD, x, size * 1.5, tilt);
        y += size * 0.25;
        for (const l of step.lines) {
            block(l, `${size}px "IM Fell English"`, INKY, x, size * 1.22, tilt * 0.5, l.startsWith("•") ? size * 0.65 : 0);
            y += size * 0.22;
        }
    }
    return { lines, height: y + size };
}

/** The travels: every city of the journey, joined by a dotted line. Drawn from `top` over `h` pixels. */
function drawMap(ctx: CanvasRenderingContext2D, w: number, top: number, h: number) {
    const k = w / 640;
    const stops: [string, number, number][] = [["Paris", 0.26, 0.34], ["Barcelona", 0.18, 0.76], ["Berlin", 0.54, 0.22], ["Seoul", 0.76, 0.68]];
    const spot = ([, x, y]: [string, number, number]): [number, number] => [x * w, top + y * h];
    ctx.strokeStyle = INKY;
    ctx.lineWidth = 6 * k;
    ctx.lineCap = "round";
    ctx.setLineDash([k, 17 * k]);
    ctx.beginPath();
    for (let i = 1; i < stops.length; i++) {
        const [a, b] = [spot(stops[i - 1]), spot(stops[i])];
        ctx.moveTo(...a);
        ctx.quadraticCurveTo((a[0] + b[0]) / 2 + (i === 1 ? -80 : 60) * k, (a[1] + b[1]) / 2 - 50 * k, ...b);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    const s = 15 * k;
    for (const stop of stops) {
        const [x, y] = spot(stop);
        ctx.strokeStyle = BLOOD;
        ctx.lineWidth = 9 * k;
        ctx.beginPath();
        ctx.moveTo(x - s, y - s);
        ctx.lineTo(x + s, y + s);
        ctx.moveTo(x + s, y - s);
        ctx.lineTo(x - s, y + s);
        ctx.stroke();
        ctx.fillStyle = INKY;
        ctx.textAlign = "left";
        ctx.font = `italic ${38 * k}px "IM Fell English"`;
        ctx.fillText(stop[0], Math.min(x + 20 * k, w * 0.8), y + (stop[0] === "Barcelona" ? 44 : -20) * k);
    }
    ctx.strokeStyle = INKY;
    ctx.lineWidth = 4 * k;
    ctx.beginPath();
    for (const [x, y] of [[0.45, 0.98], [0.51, 0.84], [0.56, 0.95], [0.62, 0.8], [0.7, 0.98]]) ctx.lineTo(x * w, top + y * h);
    ctx.stroke();
}

/** The long parchment as it lies, journey and all. Same origin as the desk: put both at the same place. */
export function makeParchment(): THREE.Group {
    const top = H + 0.06, front = D / 2;
    const line: [number, number, number][] = [
        ...rollIn(-4.9, top, -3.1, 0.62, 2.6, -0.5),
        [-4.9, top, -3.1],
        [-4.8, top + 0.02, -2],
        [-4.7, top + 0.14, -0.6],
        [-4.6, top + 0.02, 0.8],
        [-4.5, top + 0.1, 2.4],
        [-4.45, top + 0.03, front - 0.4],
        [-4.4, top - 0.1, front + 0.12],
        [-4.38, top - 0.6, front + 0.3],
        [-4.3, 5.6, front + 0.24],
        [-4.1, 3.6, front + 0.42],
        [-3.9, 1.7, front + 0.5],
        [-3.7, 0.55, front + 1],
        [-3.5, 0.1, front + 1.9],
        [-3.2, 0.42, front + 3],
        [-2.8, 0.75, front + 3.9],
        [-2.4, 0.3, front + 4.9],
        [-2, 0.07, front + 5.9],
        [-1.5, 0.3, front + 7],
        [-1.1, 0.08, front + 8.1],
    ];
    const roll = rollIn(0, 0, 0, 0.8, 2.3).reverse(); // the same spiral, run backwards and mirrored
    for (const [, y, z] of [[0, 0, 0], ...roll]) line.push([-1 + y * 0.12, y + 0.06, front + 8.7 - z]);

    const { geometry, length } = sheet(line, SHEET, 0.05, 21, 260, 0.5);
    // Where the flat part starts, and where the sheet reaches the floor, along its length.
    const curve = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p)), false, "centripetal");
    const lengths = curve.getLengths(1500);
    const start = lengths[Math.round((rollIn(0, 0, 0, 0.62, 2.6).length / (line.length - 1)) * 1500)] * PX;
    const ground = lengths[lengths.findIndex((_, i) => {
        const p = curve.getPoint(i / 1500);
        return p.y < 0.7 && p.z > front;
    })] * PX;

    const w = SHEET * PX, h = Math.round(length * PX);
    const map = painted(w, h, (ctx) => {
        const rand = rng(77);
        paper(ctx, w, h);
        folds(ctx, rand, w, h);
        // Small enough for the whole journey to end above the floor.
        let size = 30, text = writeJourney(w, size);
        while (text.height > ground - start && size > 12) text = writeJourney(w, --size);
        text.lines.forEach((l) => l.draw(ctx, start));
        blot(ctx, rand, w - 90, start + 330, 38);
        drawMap(ctx, w, ground + 30, 330);
        scribble(ctx, rand, 60, ground + 440, w - 60, h - 40, 36);
        blot(ctx, rand, 120, ground + 620, 36);
    });
    map.anisotropy = 16;
    const group = new THREE.Group();
    const back = tiled(grain(9));
    group.add(inked(geometry, [toon(0xffffff, { map }), toon(0xb39c6a, { map: back })]));
    return group;
}

/* ─────────────────────────────── The parchment held open ─────────────────────────────── */

const OPEN = 10, OPEN_PX = 1400, UNIT = OPEN_PX / OPEN;
const PART = 4000; // longest canvas, in pixels
const ROWS = 40, COLS = 10;
const WOUND = 0.05; // thickness of one turn on the rolls

/**
 * The journey, held upright to be read: a sheet centred on the origin between two rolls, facing +z.
 * `show` brings the part starting at `offset` units from the top between the rolls; cheap enough for every frame.
 */
export function makeOpenParchment(): { object: THREE.Group; length: number; show(offset: number, height: number): void } {
    const object = new THREE.Group();
    const text = writeJourney(OPEN_PX, 0.42 * UNIT);
    const mapTop = text.height + 0.4 * UNIT, mapHeight = 5 * UNIT;
    const pixels = Math.round(mapTop + mapHeight + 0.8 * UNIT);
    const length = pixels / UNIT;

    /** One surface of the sheet, over [from, to] units of its length. */
    const surface = (from: number, to: number, material: THREE.Material, dz: number, margin = 0) => {
        const geometry = new THREE.PlaneGeometry(1, 1, COLS, ROWS);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.frustumCulled = false;
        object.add(mesh);
        return { from, to, mesh, geometry, dz, margin };
    };
    const surfaces: ReturnType<typeof surface>[] = [];
    for (let top = 0, i = 0; top < pixels; top += PART, i++) {
        const h = Math.min(PART, pixels - top);
        const map = painted(OPEN_PX, h, (ctx) => {
            paper(ctx, OPEN_PX, h);
            folds(ctx, rng(60 + i), OPEN_PX, h);
            const rand = rng(90 + i);
            for (let k = 0; k < 3; k++) blot(ctx, rand, rand() < 0.5 ? 60 + rand() * 40 : OPEN_PX - 100 + rand() * 40, h * (0.2 + k * 0.3), 16 + rand() * 22);
            for (const l of text.lines) if (l.y > top - UNIT && l.y < top + h + UNIT) l.draw(ctx, -top);
            drawMap(ctx, OPEN_PX, mapTop - top, mapHeight);
        });
        map.anisotropy = 16;
        surfaces.push(surface(top / UNIT, (top + h) / UNIT, toon(0xffffff, { map }), 0.03));
    }
    const plain = tiled(grain(9), 2, 1);
    const plainFace = toon(0xb39c6a, { map: plain, side: THREE.BackSide });
    surfaces.push(surface(0, length, plainFace, -0.03));
    surfaces.push(surface(0, length, new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide }), 0, 0.055)); // ink line of both sides

    const curl = rollIn(0, 0, 0, 1, 2.6);
    curl.push([0, 0, 0]);
    const roll = sheet(curl, OPEN + 0.5, 0.07, 14, 110, 0, 0.3).geometry;
    at(roll, 0, -1, 0);
    const rollFaces = [toon(0xd3bd8b), toon(0xcdb582)];
    const rolls = [1, -1].map((side) => {
        const mesh = inked(roll, rollFaces);
        mesh.rotation.x = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        object.add(mesh);
        return { mesh, side };
    });

    // Both sides are torn, the sheet is bowed and creased; the tears and creases travel with the paper.
    const tear = (s: number, side: number) => 0.05 * Math.sin(s * 2.3 + side) + 0.035 * Math.sin(s * 7.1 + side * 4) + 0.09 * Math.max(0, Math.sin(s * 0.83 + side * 2)) ** 12;
    const depth = (y: number, s: number, u: number, height: number) =>
        0.5 * ((2 * y) / height) ** 2 - 0.35 + 0.07 * Math.sin(s * 1.7) + 0.05 * Math.sin(s * 0.9 + u * 3) + 0.18 * (u - 0.5) ** 2 * Math.sin(s * 0.6);

    const show = (from: number, tall: number) => {
        const height = Math.min(tall, length), offset = THREE.MathUtils.clamp(from, 0, length - height);
        for (const { from, to, mesh, geometry, dz, margin } of surfaces) {
            const a = Math.max(from, offset), b = Math.min(to, offset + height);
            mesh.visible = b > a;
            if (!mesh.visible) continue;
            const p = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv;
            for (let r = 0, i = 0; r <= ROWS; r++) {
                const s = a + ((b - a) * r) / ROWS, y = height / 2 - (s - offset);
                const x0 = -OPEN / 2 + tear(s, 1) - margin, x1 = OPEN / 2 - tear(s, 2) + margin;
                for (let c = 0; c <= COLS; c++, i++) {
                    const u = c / COLS, x = x0 + (x1 - x0) * u;
                    const z = depth(y, s, u, height);
                    const slope = (depth(y - 0.05, s + 0.05, u, height) - z) / 0.05; // towards the bottom
                    const k = 1 / Math.hypot(1, slope);
                    p.setXYZ(i, x, y, z + dz);
                    n.setXYZ(i, 0, slope * k, k);
                    uv.setXY(i, (x + OPEN / 2) / OPEN, 1 - (s - from) / (to - from));
                }
            }
            p.needsUpdate = n.needsUpdate = uv.needsUpdate = true;
        }
        for (const { mesh, side } of rolls) {
            const wound = side > 0 ? offset : length - offset - height;
            const r = Math.sqrt(0.3 ** 2 + (Math.max(0, wound) * WOUND) / Math.PI);
            mesh.scale.set(1, r, r);
            mesh.position.set(0, (side * height) / 2, depth((side * height) / 2, side > 0 ? offset : offset + height, 0.5, height) + r + 0.04);
            mesh.rotation.x = (side > 0 ? Math.PI : 0) - (side * wound) / r; // turns as it winds
        }
    };
    show(0, 12);
    return { object, length, show };
}
