import * as THREE from "three";
import PHOTO from "@/assets/profile/photo.webp";
import { ABOUT } from "../story";
import { rng, rock, wood } from "../texture";
import { waxCandle } from "./clutter";
import { at, inked, merged, painted, rod, slab, tiled, toon, turned } from "./ink";

/*
 * Who dug this place, told as an altarpiece: the portrait in the middle, tongues and pastimes on the left wing,
 * virtues on the right one. Every word of ABOUT is painted on it.
 */

const GOLD = 0xb28b45, BLOOD = 0x6d120e, STONE = 0x9a9184;

/* One leaf, in units: a board under a gable, with a pointed opening for the painting. */
const W = 4.8, DEPTH = 0.5;
const HALF = 2.04, BOTTOM = 0.5, SPRING = 6.7, ARCH = 1.45; // the opening
const GABLE = 9.1;
const GAP = 0.05;
/** How far the wings stay folded towards the visitor when the triptych stands in the cave. */
const FOLD = THREE.MathUtils.degToRad(42);

/* The painting, in canvas pixels. */
const PW = 1024, PX = PW / (HALF * 2), PH = Math.round((SPRING + ARCH - BOTTOM) * PX);
const TEXT = 57;
const INK = "#1a0e07", RED = "#7a1a12";
const BODY = `${TEXT}px "IM Fell English"`;

type Ctx = CanvasRenderingContext2D;
const [WHO, TONGUES] = ABOUT;
const PASTIMES = ABOUT[ABOUT.length - 1];
const VIRTUES = ABOUT.slice(2, -1);

/* ─────────────────────────────── Painting ─────────────────────────────── */

function shape(ctx: Ctx, path: string, fill: string | null, line = 6) {
    const p = new Path2D(path);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(p);
    }
    if (line) {
        ctx.strokeStyle = "#060403";
        ctx.lineWidth = line;
        ctx.lineJoin = ctx.lineCap = "round";
        ctx.stroke(p);
    }
}

function wrap(ctx: Ctx, text: string, width: number): string[] {
    return text.split("\n").flatMap((paragraph) => {
        const lines: string[] = [];
        let line = "";
        for (const word of paragraph.split(" ")) {
            const longer = line ? `${line} ${word}` : word;
            if (line && ctx.measureText(longer).width > width) {
                lines.push(line);
                line = word;
            } else line = longer;
        }
        return [...lines, line];
    });
}

/** Writes from baseline `y`, centred, and gives the baseline of the next line. */
function write(ctx: Ctx, text: string, y: number, font: string, color: string, step: number, width = 900): number {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    for (const line of wrap(ctx, text, width)) {
        ctx.fillText(line, PW / 2, y);
        y += step;
    }
    return y;
}

const heading = (ctx: Ctx, text: string, y: number) => write(ctx, text, y, '600 104px "Grenze Gotisch"', RED, 104);

/** A thin rule with a lozenge in its middle. */
function rule(ctx: Ctx, y: number, half = 250) {
    shape(ctx, `M${512 - half} ${y} L${512 - 34} ${y - 5} L${512 - 34} ${y + 5} Z M${512 + half} ${y} L${512 + 34} ${y - 5} L${512 + 34} ${y + 5} Z`, INK, 0);
    shape(ctx, `M512 ${y - 17} L529 ${y} L512 ${y + 17} L495 ${y} Z`, RED, 4);
}

/** Aged gold leaf: squares of slightly different tones, punched lozenges, scratches down to the red clay. */
function gilding(ctx: Ctx, seed: number) {
    const rand = rng(seed);
    const leaf = 128;
    for (let y = 0; y < PH; y += leaf) {
        for (let x = 0; x < PW; x += leaf) {
            ctx.fillStyle = `hsl(${38 + rand() * 4}, ${46 + rand() * 8}%, ${47 + rand() * 6}%)`;
            ctx.fillRect(x, y, leaf, leaf);
        }
    }
    ctx.strokeStyle = "rgba(70,38,10,0.28)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let d = -PH; d < PW + PH; d += 64) {
        ctx.moveTo(d, 0);
        ctx.lineTo(d + PH, PH);
        ctx.moveTo(d, 0);
        ctx.lineTo(d - PH, PH);
    }
    ctx.stroke();
    for (let i = 0; i < 60; i++) {
        const x = rand() * PW, y = rand() * PH, l = 8 + rand() * 40;
        shape(ctx, `M${x} ${y} l${l} ${l * 0.3} l${l * 0.2} ${l * 0.35} l${-l * 0.9} ${-l * 0.2} Z`, "rgba(96,30,14,0.5)", 0);
    }
}

/** The pale field the words are written on, following the arch from `top`. */
function vellum(ctx: Ctx, top: number) {
    ctx.save();
    shape(ctx, `M36 ${PH - 36} L36 ${top + 90} Q36 ${top} 126 ${top} L898 ${top} Q988 ${top} 988 ${top + 90} L988 ${PH - 36} Z`, "#d9c291", 10);
    ctx.clip(new Path2D(`M36 ${top} H988 V${PH - 36} H36 Z`));
    const rand = rng(top);
    for (let i = 0; i < 26; i++) {
        const x = rand() * PW, y = top + rand() * (PH - top), r = 60 + rand() * 170;
        const stain = ctx.createRadialGradient(x, y, 0, x, y, r);
        stain.addColorStop(0, "rgba(130,90,38,0.13)");
        stain.addColorStop(1, "rgba(130,90,38,0)");
        ctx.fillStyle = stain;
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    ctx.restore();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 5;
    ctx.stroke(new Path2D(`M58 ${PH - 58} L58 ${top + 96} Q58 ${top + 22} 132 ${top + 22} L892 ${top + 22} Q966 ${top + 22} 966 ${top + 96} L966 ${PH - 58} Z`));
}

/** The emblem of the house: a torch between two brackets. */
function torch(ctx: Ctx, x: number, y: number, size: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 100, size / 100);
    shape(ctx, "M-9 8 L9 8 L5 60 L-5 60 Z M-15 -2 L15 -2 L11 10 L-11 10 Z", color, 5);
    shape(ctx, "M0 -62 C6 -42 24 -34 20 -14 C17 0 -17 0 -20 -14 C-23 -30 -7 -38 0 -62 Z", RED, 5);
    ctx.lineCap = "round";
    for (const [tone, width] of [["#060403", 18], [color, 9]] as const) {
        ctx.strokeStyle = tone;
        ctx.lineWidth = width;
        ctx.stroke(new Path2D("M-44 -36 L-78 2 L-44 40 M44 -36 L78 2 L44 40"));
    }
    ctx.restore();
}

const SHIELD = "M-60 -66 L60 -66 L60 0 C60 42 28 64 0 80 C-28 64 -60 42 -60 0 Z";
/** Arms of the countries, by the name of the tongue; plain for one that is not known. */
const ARMS: Record<string, (ctx: Ctx) => void> = {
    French: (ctx) => {
        shape(ctx, "M-60 -70 H-20 V90 H-60 Z", "#27406b", 0);
        shape(ctx, "M20 -70 H60 V90 H20 Z", "#8c1f18", 0);
    },
    English: (ctx) => {
        shape(ctx, "M-60 -70 H60 V90 H-60 Z", "#27406b", 0);
        for (const [color, a, b] of [["#e0d3b4", 30, 36], ["#8c1f18", 11, 20]] as const) {
            ctx.strokeStyle = color;
            ctx.lineWidth = a;
            ctx.stroke(new Path2D("M-70 -76 L70 84 M70 -76 L-70 84"));
            ctx.lineWidth = b;
            ctx.stroke(new Path2D("M0 -80 V90 M-70 2 H70"));
        }
    },
    German: (ctx) => {
        shape(ctx, "M-60 -70 H60 V-22 H-60 Z", "#17110d", 0);
        shape(ctx, "M-60 -22 H60 V26 H-60 Z", "#8c1f18", 0);
        shape(ctx, "M-60 26 H60 V90 H-60 Z", "#c79a3c", 0);
    },
    Korean: (ctx) => {
        shape(ctx, "M-30 0 A30 30 0 0 1 30 0 A15 15 0 0 1 0 0 A15 15 0 0 0 -30 0 Z", "#8c1f18", 0);
        shape(ctx, "M30 0 A30 30 0 0 1 -30 0 A15 15 0 0 1 0 0 A15 15 0 0 0 30 0 Z", "#27406b", 0);
        ctx.strokeStyle = "#17110d";
        ctx.lineWidth = 5;
        ctx.stroke(new Path2D("M-52 -38 L-34 -56 M-46 -32 L-28 -50 M52 -38 L34 -56 M46 -32 L28 -50 M-44 24 L-28 42 M-37 18 L-21 36 M44 24 L28 42 M37 18 L21 36"));
    },
};

function arms(ctx: Ctx, name: string, x: number, y: number) {
    ctx.save();
    ctx.translate(x, y);
    shape(ctx, SHIELD, "#e0d3b4", 0);
    ctx.save();
    ctx.clip(new Path2D(SHIELD));
    ARMS[name]?.(ctx);
    shape(ctx, "M24 -70 H70 V90 H0 C30 50 34 0 24 -70 Z", "rgba(20,10,4,0.26)", 0);
    ctx.restore();
    shape(ctx, SHIELD, null, 9);
    ctx.restore();
}

/** Three medallions: an accordion, a peak with its rope, a drawn bow. */
const MEDALS: ((ctx: Ctx) => void)[] = [
    (ctx) => {
        shape(ctx, "M-34 -44 L-22 -50 L-12 -42 L0 -50 L12 -42 L22 -50 L34 -44 L34 44 L22 50 L12 42 L0 50 L-12 42 L-22 50 L-34 44 Z", "#a5332a", 6);
        shape(ctx, "M-22 -48 V48 M-12 -42 V42 M0 -48 V48 M12 -42 V42 M22 -48 V48", null, 4);
        shape(ctx, "M-66 -52 H-34 V52 H-66 Z M34 -52 H66 V52 H34 Z", "#4a2c1a", 6);
        shape(ctx, "M-56 -38 H-44 V38 H-56 Z", "#e0d3b4", 4);
        shape(ctx, "M-56 -20 H-44 M-56 0 H-44 M-56 20 H-44", null, 4);
        for (const y of [-34, -12, 10, 32]) shape(ctx, `M44 ${y} a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0`, "#e0d3b4", 3);
    },
    (ctx) => {
        shape(ctx, "M-74 56 L-26 -26 L-8 -2 L20 -62 L74 56 Z", "#6f6a66", 6);
        shape(ctx, "M20 -62 L74 56 L26 56 L34 6 Z", "#3c3835", 0);
        shape(ctx, "M20 -62 L34 -30 L22 -36 L14 -24 L6 -32 Z M-26 -26 L-16 -14 L-24 -10 L-36 -8 Z", "#e6dcc2", 4);
        ctx.strokeStyle = "#a5332a";
        ctx.lineWidth = 6;
        ctx.stroke(new Path2D("M20 -60 C-6 -20 22 0 0 20 C-14 34 -2 44 -12 56"));
        shape(ctx, "M20 -62 V-88", null, 6);
        shape(ctx, "M20 -90 L46 -82 L20 -72 Z", "#a5332a", 4);
    },
    (ctx) => {
        ctx.lineCap = "round";
        for (const [tone, width] of [["#060403", 18], ["#7a4a24", 9]] as const) {
            ctx.strokeStyle = tone;
            ctx.lineWidth = width;
            ctx.stroke(new Path2D("M-14 -68 C20 -60 44 -30 44 0 C44 30 20 60 -14 68"));
        }
        shape(ctx, "M-14 -68 L-40 0 L-14 68", null, 4);
        shape(ctx, "M-56 0 H60", null, 8);
        shape(ctx, "M78 0 L52 -13 L58 0 L52 13 Z", "#8d8a86", 5);
        shape(ctx, "M-74 -14 L-54 -14 L-44 0 L-54 14 L-74 14 L-64 0 Z", "#a5332a", 5);
    },
];

function paintLeft(ctx: Ctx) {
    gilding(ctx, 5);
    torch(ctx, 512, 148, 76, "#d9c291");
    vellum(ctx, 232);
    let y = heading(ctx, TONGUES.heading, 372);
    rule(ctx, y - 52);
    y += 88;
    for (const line of TONGUES.text.split("\n")) {
        const [name, ...level] = line.split(" · ");
        arms(ctx, name, 200, y - 8);
        ctx.textAlign = "left";
        ctx.fillStyle = INK;
        ctx.font = "700 60px Cinzel";
        ctx.fillText(name, 310, y - 12);
        ctx.font = `italic ${BODY}`;
        ctx.fillText(level.join(" · "), 312, y + 50);
        y += 206;
    }
    y = heading(ctx, PASTIMES.heading, y + 36);
    rule(ctx, y - 52);
    y = write(ctx, PASTIMES.text, y + 38, BODY, INK, 64);
    MEDALS.forEach((medal, i) => {
        ctx.save();
        ctx.translate(512 + (i - 1) * 262, y + 84);
        shape(ctx, "M-108 0 A108 108 0 1 0 108 0 A108 108 0 1 0 -108 0", "#b28b45", 8);
        shape(ctx, "M-94 0 A94 94 0 1 0 94 0 A94 94 0 1 0 -94 0", "#cdae70", 4);
        ctx.scale(0.92, 0.92);
        medal(ctx);
        ctx.restore();
    });
}

function paintRight(ctx: Ctx) {
    gilding(ctx, 9);
    torch(ctx, 512, 148, 76, "#d9c291");
    vellum(ctx, 232);
    // The words take what they take; the rest is shared between the sections.
    const [first, last, width, step, under] = [348, PH - 92, 872, 57, 68];
    ctx.font = BODY;
    const words = VIRTUES.reduce((sum, v) => sum + under + (wrap(ctx, v.text, width).length - 1) * step, 0);
    const gap = (last - first - words) / (VIRTUES.length - 1);
    let y = first;
    VIRTUES.forEach((v, i) => {
        y = write(ctx, v.heading, y, '600 88px "Grenze Gotisch"', RED, under);
        y = write(ctx, v.text, y, BODY, INK, step, width) - step;
        if (i < VIRTUES.length - 1) rule(ctx, y + (gap - 44) / 2, 170);
        y += gap;
    });
}

/** The photograph as an icon painter would have it: the wall gone, a few flat tones, an ink contour. */
function icon(photo: HTMLImageElement, size: number): HTMLCanvasElement {
    const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.imageSmoothingQuality = "high";
    ctx.filter = `blur(${size / 190}px)`;
    ctx.drawImage(photo, 0, 0, size, size);
    ctx.filter = "none";
    const img = ctx.getImageData(0, 0, size, size), px = img.data;
    const lum = (i: number) => px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
    const warm = (i: number) => px[i * 4] - px[i * 4 + 2];

    // Spreads from some pixels to their neighbours, as long as `open` allows.
    const spread = (queue: number[], open: (i: number) => boolean) => {
        const seen = new Uint8Array(size * size);
        while (queue.length) {
            const i = queue.pop()!;
            if (seen[i] || !open(i)) continue;
            seen[i] = 1;
            if (i % size) queue.push(i - 1);
            if (i % size < size - 1) queue.push(i + 1);
            if (i >= size) queue.push(i - size);
            if (i < size * (size - 1)) queue.push(i + size);
        }
        return seen;
    };
    // The wall is grey-green, unlike hair, skin and shirt: take it from both sides, then keep the figure in one piece.
    const sides: number[] = [];
    for (let y = 0; y < size * 0.8; y++) sides.push(y * size, y * size + size - 1);
    const behind = spread(sides, (i) => px[i * 4] - px[i * 4 + 1] < 12 && lum(i) > 30 && lum(i) < 112);
    const figure = spread([Math.round(size / 2) * size + Math.round(size / 2)], (i) => !behind[i]);
    const wall = figure.map((v) => 1 - v);
    const tones: [number, number[]][] = [[48, [18, 11, 8]], [72, [48, 29, 19]], [98, [98, 56, 34]], [134, [150, 96, 60]], [172, [196, 143, 95]], [400, [224, 184, 134]]];
    const tone = new Uint8Array(size * size);
    const out = ctx.createImageData(size, size);
    for (let i = 0; i < tone.length; i++) {
        if (wall[i]) continue;
        const l = lum(i), shirt = Math.floor(i / size) > size * 0.74 && warm(i) < 72 && l > 100;
        tone[i] = 1 + (shirt ? 6 + (l > 165 ? 2 : l > 135 ? 1 : 0) : tones.findIndex(([max]) => l < max));
        const color = shirt ? [[122, 108, 88], [176, 160, 130], [226, 214, 184]][tone[i] - 7] : tones[tone[i] - 1][1];
        out.data.set([...color, 255], i * 4);
    }
    // Ink around the figure.
    const line = Math.round(size / 130);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const i = y * size + x;
            if (!wall[i]) continue;
            let near = false;
            for (let dy = -line; dy <= line && !near; dy++) for (let dx = -line; dx <= line; dx++) {
                const [nx, ny] = [x + dx, y + dy];
                if (dx * dx + dy * dy <= line * line && nx >= 0 && ny >= 0 && nx < size && ny < size && !wall[ny * size + nx]) near = true;
            }
            if (near) out.data.set([6, 4, 3, 255], i * 4);
        }
    }
    ctx.putImageData(out, 0, 0);
    return canvas;
}

function paintCentre(ctx: Ctx, portrait: HTMLCanvasElement | null) {
    gilding(ctx, 2);
    // Halo: rays, then rings.
    const [cx, cy, r] = [512, 590, 372];
    let rays = "";
    for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2, b = a + 0.045, far = r + (i % 2 ? 64 : 116);
        rays += `M${cx + Math.cos(a - 0.045) * r} ${cy + Math.sin(a - 0.045) * r} L${cx + Math.cos(a) * far} ${cy + Math.sin(a) * far} L${cx + Math.cos(b) * r} ${cy + Math.sin(b) * r} Z `;
    }
    shape(ctx, rays, "#e0bf72", 4);
    const disc = (radius: number, fill: string, line: number) => shape(ctx, `M${cx - radius} ${cy} A${radius} ${radius} 0 1 0 ${cx + radius} ${cy} A${radius} ${radius} 0 1 0 ${cx - radius} ${cy}`, fill, line);
    disc(r, "#8a6128", 8);
    disc(r - 18, RED, 5);
    disc(r - 46, "#d2a852", 6);
    disc(r - 70, "#dcb766", 0);
    for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        shape(ctx, `M${cx + Math.cos(a) * (r - 32) - 6} ${cy + Math.sin(a) * (r - 32)} a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0`, "#e0bf72", 0);
    }
    const floor = 1090;
    if (portrait) ctx.drawImage(portrait, cx - 415, floor - 830, 830, 830);
    vellum(ctx, floor);
    shape(ctx, `M20 ${floor - 22} H1004 V${floor + 20} H20 Z`, RED, 8);
    for (let x = 60; x < 1000; x += 56.5) shape(ctx, `M${x} ${floor - 12} L${x + 12} ${floor - 1} L${x} ${floor + 10} L${x - 12} ${floor - 1} Z`, "#d2a852", 3);

    ctx.font = '600 100px "Grenze Gotisch"';
    const size = Math.min(150, (100 * 850) / ctx.measureText(WHO.heading).width);
    let y = write(ctx, WHO.heading, floor + 180, `600 ${size}px "Grenze Gotisch"`, RED, 60, 2000);
    rule(ctx, y);
    y += 96;
    const [trade, ...rest] = WHO.text.split("\n");
    y = write(ctx, trade, y, `${TEXT + 5}px "IM Fell English"`, INK, 70, 820);
    y = write(ctx, rest.join("\n"), y + 26, `italic ${TEXT + 5}px "IM Fell English"`, INK, 70, 820);
    torch(ctx, 512, (y + PH - 150) / 2 + 12, 92, "#a5813f");
}

/** The back of a wing, seen when it is turned: the arms of the house on dried blood. */
function paintBack(ctx: Ctx) {
    const [w, h] = [512, 971];
    ctx.fillStyle = "#4f100c";
    ctx.fillRect(0, 0, w, h);
    const rand = rng(31);
    for (let i = 0; i < 90; i++) shape(ctx, `M${rand() * w} ${rand() * h} l${rand() * 14} ${30 + rand() * 90} l-8 4 Z`, i % 3 ? "#420c09" : "#5f1a13", 0);
    ctx.strokeStyle = "#a5813f";
    ctx.lineWidth = 8;
    ctx.stroke(new Path2D(`M36 ${h - 36} V150 L256 30 L476 150 V${h - 36} Z`));
    ctx.lineWidth = 4;
    ctx.stroke(new Path2D(`M256 200 L410 480 L256 760 L102 480 Z M256 250 L382 480 L256 710 L130 480 Z`));
    torch(ctx, 256, 490, 120, "#a5813f");
    for (const y of [840, 150]) shape(ctx, `M256 ${y - 22} L278 ${y} L256 ${y + 22} L234 ${y} Z`, "#a5813f", 5);
}

/* ─────────────────────────────── Carpentry ─────────────────────────────── */

/** The pointed opening, `inset` units inside its edge. */
function opening<T extends THREE.Path>(path: T, inset = 0): T {
    const a = HALF - inset, top = SPRING + ARCH - inset * 1.4, low = BOTTOM + inset;
    path.moveTo(-a, low);
    path.lineTo(a, low);
    path.lineTo(a, SPRING);
    path.bezierCurveTo(a, SPRING + ARCH * 0.5, a * 0.5, top - 0.28, 0, top);
    path.bezierCurveTo(-a * 0.5, top - 0.28, -a, SPRING + ARCH * 0.5, -a, SPRING);
    path.lineTo(-a, low);
    return path;
}

const extruded = (s: THREE.Shape, depth: number, z: number, bevel = 0.05) =>
    new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, z);

function leaf(materials: { gold: THREE.Material; red: THREE.Material; back: THREE.Material; picture: THREE.Material }, apex: number): THREE.Group {
    const group = new THREE.Group();
    const half = W / 2 - 0.05;
    const gable = (s: THREE.Shape, side: number, top: number, low: number) => {
        s.moveTo(-side, low);
        s.lineTo(side, low);
        s.lineTo(side, SPRING + 0.35);
        s.lineTo(0, top);
        s.lineTo(-side, SPRING + 0.35);
        s.lineTo(-side, low);
        return s;
    };
    const frame = gable(new THREE.Shape(), half, GABLE, 0.05);
    frame.holes.push(opening(new THREE.Path()));
    const red = [extruded(frame, DEPTH - 0.2, -DEPTH / 2 + 0.05)];
    group.add(inked(merged(red), materials.red));

    /* Everything gilded: mouldings, columns, pinnacles, crockets, tracery. */
    const gold: THREE.BufferGeometry[] = [];
    const bead = opening(new THREE.Shape(), -0.13);
    bead.holes.push(opening(new THREE.Path(), 0.02));
    gold.push(extruded(bead, 0.14, DEPTH / 2 - 0.12, 0.04));
    const edge = half + 0.02, rise = SPRING + 0.42;
    for (const s of [-1, 1]) {
        const x = s * (half - 0.16);
        gold.push(at(turned([[0.2, 0], [0.2, 0.2], [0.13, 0.32], [0.1, 0.42], [0.1, 3.3], [0.15, 3.4], [0.1, 3.5], [0.1, 6.4], [0.19, 6.62], [0.19, 6.8], [0, 6.8]], 10), x, 0.4, DEPTH / 2));
        gold.push(at(slab(0.36, 0.9, 0.36), x, rise + 0.3, DEPTH / 2 - 0.12));
        gold.push(at(new THREE.ConeGeometry(0.27, 1.25, 4).toNonIndexed(), x, rise + 1.36, DEPTH / 2 - 0.12, 0, Math.PI / 4));
        gold.push(at(new THREE.OctahedronGeometry(0.13, 0), x, rise + 2.05, DEPTH / 2 - 0.12));
        // Rail up the gable, and the leaves that climb it.
        const dx = edge, dy = GABLE + 0.08 - rise + 0.07, length = Math.hypot(dx, dy), tilt = Math.atan2(dy, dx);
        gold.push(at(slab(length, 0.17, DEPTH + 0.12), (s * dx) / 2, rise - 0.07 + dy / 2, 0, 0, 0, -s * tilt));
        for (const k of [0.36, 0.56, 0.76]) {
            const leafShape = new THREE.OctahedronGeometry(0.2, 0).scale(0.75, 1.25, 0.8);
            gold.push(at(leafShape, s * dx * (1 - k), rise + dy * k + 0.1, 0, 0, 0, -s * 0.65));
        }
        // Cusps of the tracery, in front of the gold sky of the painting.
        gold.push(rod([[s * HALF, SPRING - 0.15, 0], [s * 1.55, SPRING + 0.12, 0], [s * 1.28, SPRING + 0.5, 0], [s * 1.5, SPRING + 0.92, 0]], 0.06, 14, 6).translate(0, 0, DEPTH / 2 - 0.06));
        gold.push(rod([[s * 1.28, SPRING + 0.5, 0], [s * 0.9, SPRING + 0.62, 0], [s * 0.6, SPRING + 0.94, 0], [s * 0.62, SPRING + 1.3, 0]], 0.06, 14, 6).translate(0, 0, DEPTH / 2 - 0.06));
        gold.push(at(new THREE.OctahedronGeometry(0.11, 0), s * 1.28, SPRING + 0.46, DEPTH / 2 - 0.05));
    }
    gold.push(at(slab(W - 0.04, 0.2, DEPTH + 0.16), 0, 0.1, 0), at(slab(W - 0.1, 0.12, DEPTH + 0.06), 0, 0.42, 0));
    // Finial.
    const tip = apex - GABLE;
    gold.push(at(turned([[0.1, -0.15], [0.12, tip * 0.22], [0.28, tip * 0.36], [0.1, tip * 0.5], [0.16, tip * 0.64], [0.07, tip * 0.76], [0, tip]], 8), 0, GABLE, 0));
    for (const g of gold) if (g.getAttribute("face")) g.deleteAttribute("face");
    group.add(inked(merged(gold), materials.gold, 2));

    const picture = new THREE.ShapeGeometry(opening(new THREE.Shape(), -0.04), 14);
    const back = new THREE.ShapeGeometry(gable(new THREE.Shape(), half - 0.02, GABLE - 0.03, 0.08), 1);
    const fit = (g: THREE.BufferGeometry, x: number, w: number, y: number, h: number) => {
        const p = g.attributes.position, uv = g.attributes.uv as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + x) / w, (p.getY(i) - y) / h);
        return g;
    };
    const painting = new THREE.Mesh(fit(picture, HALF, HALF * 2, BOTTOM, SPRING + ARCH - BOTTOM).translate(0, 0, DEPTH / 2 - 0.16), materials.picture);
    const board = new THREE.Mesh(fit(back, half, half * 2, 0, GABLE).rotateY(Math.PI).translate(0, 0, -DEPTH / 2 - 0.004), materials.back);
    painting.receiveShadow = board.receiveShadow = true;
    group.add(painting, board);
    return group;
}

export type Panel = { center: THREE.Vector3; w: number; h: number; text: number };

export function makeTriptych(): { object: THREE.Group; open(amount: number): void; panels: Panel[]; update(time: number): void } {
    const object = new THREE.Group();
    const gold = toon(GOLD), red = toon(BLOOD, { map: tiled(wood([226, 214, 204], 8), 0.25, 0.25) });
    const wingBack = toon(0xffffff, { map: painted(512, 971, paintBack) });
    const planks = toon(0x6b472c, { map: tiled(wood([216, 206, 196], 12), 2, 1) });

    const canvas = { ctx: null as Ctx | null };
    const centre = painted(PW, PH, (ctx) => {
        canvas.ctx = ctx;
        paintCentre(ctx, null);
    });
    const photo = new Image();
    photo.onload = () => {
        if (canvas.ctx) paintCentre(canvas.ctx, icon(photo, 830));
        centre.needsUpdate = true;
    };
    photo.src = PHOTO;

    const pictures = [painted(PW, PH, paintLeft), centre, painted(PW, PH, paintRight)];
    const hinge = W / 2 + GAP / 2;
    const wings: THREE.Group[] = [];
    pictures.forEach((map, i) => {
        const side = i - 1;
        const panel = leaf({ gold, red, back: side ? wingBack : planks, picture: toon(0xffffff, { map }) }, side ? 10.2 : 11.3);
        panel.traverse((o) => {
            if (!o.userData.outline) o.userData.pick = `panel:${i}`;
        });
        if (!side) return object.add(panel);
        // A wing turns around the front edge of the centre.
        const wing = new THREE.Group();
        wing.position.set(side * hinge, 0, DEPTH / 2);
        panel.position.set(side * hinge, 0, -DEPTH / 2);
        wing.add(panel);
        wings.push(wing);
        object.add(wing);
    });
    const knuckles: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) for (const y of [1.4, 3.9, 6.1]) knuckles.push(at(turned([[0, -0.36], [0.09, -0.36], [0.09, -0.04], [0.065, -0.03], [0.065, 0.03], [0.09, 0.04], [0.09, 0.36], [0, 0.36]], 8), s * hinge, y, DEPTH / 2 + 0.05));
    const hinges = inked(merged(knuckles), toon(0x4a4038), 1.8);
    hinges.userData.pick = "panel:1";
    object.add(hinges);

    const open = (amount: number) => wings.forEach((wing, i) => (wing.rotation.y = (i ? -1 : 1) * FOLD * (1 - amount)));
    open(0);
    return {
        object,
        open,
        panels: [-1, 0, 1].map((s) => ({ center: new THREE.Vector3(s * (W + GAP), (GABLE + 0.2) / 2, DEPTH / 2), w: W, h: GABLE + 0.2, text: TEXT / PX / W })),
        update() {},
    };
}

/* ─────────────────────────────── Altar ─────────────────────────────── */

/** Cloth laid over the altar and falling in front, with its fringe. */
function cloth(): THREE.Group {
    const group = new THREE.Group();
    const [width, top, front] = [5.6, 5.03, 2.66];
    const across = 48, along = 40, back = -2.2, fall = 3.5;
    const total = front - back + fall;
    const position: number[] = [], uv: number[] = [], index: number[] = [];
    const rand = rng(21);
    const wear = Array.from({ length: across + 1 }, (_, i) => Math.sin(i * 0.7) * 0.07 + (rand() - 0.5) * 0.14 - (i > 36 && i < 41 ? 0.42 - Math.abs(i - 38.5) * 0.1 : 0));
    const hem: [number, number, number][] = [];
    for (let j = 0; j <= along; j++) {
        for (let i = 0; i <= across; i++) {
            const u = i / across, d = (j / along) * total;
            const down = Math.max(0, d - (front - back)), low = down / fall;
            const x = (u - 0.5) * width * (1 + 0.05 * low);
            const fold = (Math.sin(u * 23 + 0.6) * 0.5 + Math.sin(u * 41) * 0.2) * 0.2 * Math.min(1, down / 1.2);
            const y = down > 0 ? top - down + (low > 0.6 ? wear[i] * (low - 0.6) * 2.5 * -1 : 0) : top + 0.015;
            const z = down > 0 ? front + 0.1 + fold + 0.05 * Math.sin(low * 3) : back + d;
            position.push(x, y, z);
            uv.push(u, 1 - d / total);
            if (j === along) hem.push([x, y, z]);
            if (i < across && j < along) {
                const a = j * (across + 1) + i, c = a + across + 1;
                index.push(a, c, a + 1, a + 1, c, c + 1);
            }
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const map = painted(672, 1024, (ctx) => {
        const r = rng(13);
        ctx.fillStyle = "#6a1611";
        ctx.fillRect(0, 0, 672, 1024);
        for (let i = 0; i < 160; i++) shape(ctx, `M${r() * 672} ${r() * 1024} l5 ${30 + r() * 80} l-7 0 Z`, i % 2 ? "#57100c" : "#7a2118", 0);
        ctx.strokeStyle = "#a5813f";
        ctx.lineWidth = 9;
        ctx.strokeRect(34, -20, 604, 1004);
        ctx.lineWidth = 4;
        ctx.strokeRect(52, -20, 568, 986);
        torch(ctx, 336, 800, 150, "#c9a35a");
        for (const x of [130, 542]) shape(ctx, `M${x} 760 L${x + 24} 800 L${x} 840 L${x - 24} 800 Z`, "#a5813f", 5);
    });
    group.add(inked(geometry, toon(0xffffff, { map, side: THREE.DoubleSide })));

    const fringe: THREE.BufferGeometry[] = [];
    for (let i = 0; i < across; i++) {
        if (rand() < 0.14) continue; // gone
        const [x, y, z] = hem[i], length = 0.3 + rand() * 0.14, lean = (rand() - 0.5) * 0.08;
        fringe.push(rod([[x + 0.06, y + 0.04, z], [x + 0.06 + lean, y - length * 0.5, z + 0.02], [x + 0.06 + lean * 2, y - length, z]], 0.04, 3, 5));
    }
    group.add(inked(merged(fringe), toon(0xa5813f), 1.2));
    return group;
}

/** The altar of the cave, in the light: 5 units high, worn by the water and the years. */
export function makeAltar(): THREE.Group {
    const group = new THREE.Group();
    const rand = rng(6);
    /** A block with its corners knocked about. */
    const block = (w: number, h: number, d: number, x: number, y: number, z: number, worn = 0.07) => {
        const g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w * 1.4)), Math.max(1, Math.round(h * 1.4)), Math.max(1, Math.round(d * 1.4)));
        const p = g.attributes.position;
        const bump = new Map<string, number[]>();
        for (let i = 0; i < p.count; i++) {
            const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join();
            const edges = [[p.getX(i), w], [p.getY(i), h], [p.getZ(i), d]].filter(([v, s]) => Math.abs(Math.abs(v) - s / 2) < 0.01).length;
            if (!bump.has(key)) bump.set(key, [rand(), rand(), rand()].map((r) => r * worn * (edges > 1 ? 1.5 : 0.3)));
            const [a, b, c] = bump.get(key)!;
            p.setXYZ(i, p.getX(i) - Math.sign(p.getX(i)) * a, p.getY(i) - Math.sign(p.getY(i)) * b * (y === TOP ? 0.4 : 1), p.getZ(i) - Math.sign(p.getZ(i)) * c);
        }
        const flat = g.toNonIndexed();
        flat.computeVertexNormals();
        const uv = flat.attributes.uv, q = flat.attributes.position;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (q.getX(i) + q.getZ(i) + x) / 5, (q.getY(i) + q.getZ(i) * 0.4 + y) / 5);
        return flat.translate(x, y, z);
    };
    const TOP = 4.65;
    const stones = [block(11.2, 0.45, 5, 0, 0.22, 0, 0.12), block(10.4, 0.4, 4.5, 0, 0.62, 0), block(10.6, 0.35, 4.6, 0, 4.14, 0), block(11.4, 0.7, 5.1, 0, TOP, 0, 0.12)];
    // Two courses of the body, then the pillars and arches of the front, back and sides.
    for (const [y, joints] of [[1.65, [-4.8, -1.9, 1.2, 4.8]], [3.2, [-4.8, -3, 0.3, 2.9, 4.8]]] as const) {
        for (let i = 0; i < joints.length - 1; i++) stones.push(block(joints[i + 1] - joints[i] - 0.06, 1.5, 3.7, (joints[i] + joints[i + 1]) / 2, y, 0, 0.06));
    }
    group.add(inked(merged(stones), toon(STONE, { map: tiled(rock([214, 208, 198], 19, 3)) })));

    const carved: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) carved.push(at(turned([[0.26, 0], [0.26, 0.2], [0.16, 0.32], [0.16, 2.6], [0.27, 2.85], [0.27, 3.1]], 8), -4.7 + i * 2.35, 0.84, s * 2.02));
        for (let i = 0; i < 4; i++) {
            const x = -3.525 + i * 2.35;
            carved.push(rod([[x - 0.98, 2.9, 0], [x - 0.8, 3.45, 0], [x, 3.95, 0], [x + 0.8, 3.45, 0], [x + 0.98, 2.9, 0]], 0.11, 18, 6).translate(0, 0, s * 1.98));
        }
        carved.push(rod([[0, 2.9, -1.5], [0, 3.5, -1.1], [0, 3.9, 0], [0, 3.5, 1.1], [0, 2.9, 1.5]], 0.11, 18, 6).translate(s * 4.86, 0, 0));
    }
    group.add(inked(merged(carved), toon(0x8d8478), 2), cloth());

    const wax: THREE.BufferGeometry[] = [];
    for (const [x, z, height, radius] of [[-4.9, 1.75, 0.75, 0.3], [-4.15, 2.1, 0.4, 0.34], [4.75, 1.9, 0.95, 0.3]]) {
        const candle = waxCandle(height, radius, Math.round(x * 10) + 70);
        wax.push(candle.wax.translate(x, 5, z));
        candle.fire.position.add(new THREE.Vector3(x, 5, z));
        group.add(candle.fire);
    }
    group.add(inked(merged(wax), toon(0xc8b489), 2));
    return group;
}
