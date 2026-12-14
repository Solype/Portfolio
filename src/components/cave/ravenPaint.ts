import { draw, INK, rng } from "./texture";

/*
 * A common raven in profile, painted feather by feather on a canvas, in a 420 x 340 space: heavy arched
 * bill, shaggy throat, folded wing with its rows of coverts, long primaries over a wedge tail.
 * The head is a separate picture, so that it can turn; its ragged neck hides the joint.
 */
export const RAVEN = { w: 420, h: 340, neck: "262px 118px" };
const PIXELS = 3; // canvas pixels per unit

type Ctx = CanvasRenderingContext2D;
const rad = (d: number) => (d * Math.PI) / 180;

/** One feather from its root, pointing to `angle` (0 = right, 90 = down). `sheen` goes from 0 (black) to 1 (blue gloss). */
function feather(ctx: Ctx, x: number, y: number, length: number, width: number, angle: number, sheen: number, blunt = 0.5) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rad(angle));
    const half = width / 2;
    ctx.beginPath();
    ctx.moveTo(0, -half * 0.5);
    ctx.bezierCurveTo(length * 0.3, -half, length * (0.6 + blunt * 0.3), -half, length, 0);
    ctx.bezierCurveTo(length * (0.6 + blunt * 0.3), half, length * 0.3, half, 0, half * 0.5);
    ctx.closePath();
    const tone = (k: number) => `rgb(${Math.round(9 + 42 * k)},${Math.round(10 + 49 * k)},${Math.round(15 + 75 * k)})`;
    const g = ctx.createLinearGradient(0, -half, 0, half);
    g.addColorStop(0, tone(sheen));
    g.addColorStop(0.45, tone(sheen * 0.55));
    g.addColorStop(0.55, tone(sheen * 0.25));
    g.addColorStop(1, tone(0));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(2,2,4,0.9)";
    ctx.lineWidth = Math.min(1.3, width * 0.08);
    ctx.stroke();
    if (width > 7) {
        // Quill, then a few barbs.
        ctx.strokeStyle = `rgba(125,138,175,${0.12 + sheen * 0.3})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(length * 0.08, 0);
        ctx.lineTo(length * 0.94, 0);
        ctx.stroke();
        ctx.lineWidth = 0.35;
        ctx.beginPath();
        for (let t = 0.15; t < 0.85; t += 4 / length) {
            ctx.moveTo(length * t, 0);
            ctx.lineTo(length * t + half * 0.7, -half * 0.75);
        }
        ctx.stroke();
    }
    ctx.restore();
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A row of overlapping feathers whose roots, sizes and angles go from one end to the other. */
function row(ctx: Ctx, rand: () => number, n: number, from: number[], to: number[], sheen: number, blunt?: number) {
    for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : i / (n - 1);
        const [x, y, l, w, a] = from.map((v, k) => lerp(v, to[k], t));
        feather(ctx, x + (rand() - 0.5) * 1.5, y + (rand() - 0.5) * 1.5, l * (0.95 + rand() * 0.1), w, a + (rand() - 0.5) * 4, sheen * (0.75 + rand() * 0.5), blunt);
    }
}

/** Short feathers scattered inside the current clip, lying along the flow of the plumage. */
function down(ctx: Ctx, rand: () => number, n: number, box: number[], size: number[], angle: (x: number, y: number) => number, sheen: (x: number, y: number) => number) {
    const spots = Array.from({ length: n }, () => [lerp(box[0], box[2], rand()), lerp(box[1], box[3], rand())]).sort((a, b) => b[1] - b[0] * 0.6 - (a[1] - a[0] * 0.6));
    for (const [x, y] of spots) feather(ctx, x, y, lerp(size[0], size[1], rand()), size[2], angle(x, y) + (rand() - 0.5) * 16, sheen(x, y), 0.7);
}

const BODY = new Path2D("M250 66 C282 66 306 92 309 126 C318 160 310 198 280 224 C254 247 214 254 176 250 C150 252 128 250 118 240 C120 206 140 168 172 136 C198 108 222 76 250 66 Z");

function body(ctx: Ctx) {
    const rand = rng(12);
    // Legs: feathered thighs, then bare scaly shanks and toes around the branch.
    for (const [x, y, lean] of [
        [206, 238, 4],
        [240, 236, 8],
    ]) {
        ctx.strokeStyle = INK;
        ctx.lineCap = "round";
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 22);
        ctx.lineTo(x + 8 + lean, 298);
        ctx.stroke();
        ctx.strokeStyle = "#2c2b2e";
        ctx.lineWidth = 6.5;
        ctx.stroke();
        ctx.strokeStyle = "#57555a";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = y + 28; k < 296; k += 4) {
            ctx.moveTo(x + 6 + lean * ((k - y) / 60), k);
            ctx.lineTo(x + 10 + lean * ((k - y) / 60), k + 1);
        }
        ctx.stroke();
        for (const [dx, dy] of [[24, 4], [18, 9], [4, 11], [-15, 6]]) {
            const fx = x + 8 + lean;
            const toe = () => {
                ctx.beginPath();
                ctx.moveTo(fx, 297);
                ctx.quadraticCurveTo(fx + dx * 0.6, 293, fx + dx, 298 + dy);
                ctx.stroke();
            };
            ctx.strokeStyle = INK;
            ctx.lineWidth = 8.5;
            toe();
            ctx.strokeStyle = "#333236";
            ctx.lineWidth = 5;
            toe();
            ctx.strokeStyle = "#09090b";
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(fx + dx, 298 + dy);
            ctx.lineTo(fx + dx * 1.12, 305 + dy);
            ctx.stroke();
        }
    }
    row(ctx, rand, 5, [192, 226, 40, 13, 62], [222, 228, 44, 14, 78], 0.2);
    row(ctx, rand, 5, [226, 226, 40, 13, 60], [256, 220, 46, 14, 84], 0.3);

    // Wedge tail, under the wing.
    row(ctx, rand, 6, [150, 226, 118, 20, 152], [146, 238, 128, 21, 142], 0.35, 0.95);

    ctx.lineWidth = 7;
    ctx.strokeStyle = INK;
    ctx.stroke(BODY);
    ctx.fillStyle = "#0c0d13";
    ctx.fill(BODY);

    ctx.save();
    ctx.clip(BODY);
    // Breast and belly: soft and nearly black, a little light on the curve of the chest.
    down(ctx, rand, 420, [150, 80, 322, 262], [12, 19, 8], (x, y) => lerp(105, 165, Math.min(1, Math.max(0, (y - 110) / 130))) - (x - 250) * 0.12, (x, y) => Math.max(0.06, 0.42 - Math.abs(x - 292 + (y - 150) * 0.25) / 70));
    // Nape and mantle: small glossy scales down the back.
    down(ctx, rand, 260, [120, 62, 262, 200], [13, 20, 10], () => 134, (x, y) => Math.max(0.1, 0.85 - Math.abs(x + y - 316) / 60));
    ctx.restore();

    // The folded wing, from the longest feathers to the shortest.
    row(ctx, rand, 7, [196, 208, 152, 17, 157], [186, 182, 176, 17, 149], 0.42, 0.75); // primaries
    row(ctx, rand, 7, [246, 214, 104, 21, 166], [176, 158, 104, 23, 136], 0.6, 0.95); // secondaries and tertials
    row(ctx, rand, 9, [270, 200, 58, 18, 168], [186, 140, 58, 18, 134], 0.75, 1); // greater coverts
    row(ctx, rand, 10, [280, 186, 38, 15, 166], [202, 128, 38, 15, 134], 0.85, 1); // median coverts
    row(ctx, rand, 10, [284, 172, 27, 12, 162], [216, 118, 27, 12, 134], 0.9, 1); // lesser coverts
    row(ctx, rand, 9, [284, 160, 21, 11, 156], [228, 110, 21, 11, 134], 0.8, 1);
    row(ctx, rand, 8, [282, 149, 18, 10, 150], [238, 102, 18, 10, 132], 0.6, 1);
    // The shoulder sinks back into the breast.
    down(ctx, rand, 60, [262, 128, 298, 196], [13, 19, 8], () => 118, () => 0.16);
}

const SKULL = new Path2D("M236 92 C236 58 262 36 290 38 C310 40 322 52 326 68 C328 84 322 98 312 106 C300 122 262 128 244 118 C238 110 236 102 236 92 Z");
const UPPER_BILL = new Path2D("M316 58 C342 52 376 64 392 96 C393 100 391 103 388 100 C382 94 372 91 358 91 L314 91 Z");
const LOWER_BILL = new Path2D("M312 90 L358 91 C368 91 376 93 381 96 C366 104 338 108 312 104 Z");

function head(ctx: Ctx) {
    const rand = rng(31);
    // Neck: long ragged feathers, over the body's.
    row(ctx, rand, 9, [246, 108, 40, 12, 134], [300, 112, 46, 12, 92], 0.5, 0.4);
    ctx.lineJoin = "round";
    ctx.lineWidth = 7;
    ctx.strokeStyle = INK;
    for (const p of [LOWER_BILL, UPPER_BILL, SKULL]) ctx.stroke(p);

    const bill = ctx.createLinearGradient(0, 54, 0, 106);
    bill.addColorStop(0, "#6d7078");
    bill.addColorStop(0.22, "#3b3d45");
    bill.addColorStop(0.65, "#17181d");
    bill.addColorStop(1, "#0a0a0d");
    ctx.fillStyle = "#17181c";
    ctx.fill(LOWER_BILL);
    ctx.fillStyle = bill;
    ctx.fill(UPPER_BILL);
    ctx.strokeStyle = "rgba(190,198,215,0.5)"; // light along the ridge
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(328, 59);
    ctx.bezierCurveTo(350, 58, 374, 68, 387, 90);
    ctx.stroke();
    ctx.strokeStyle = "#000"; // gape
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(308, 92);
    ctx.bezierCurveTo(330, 90, 360, 90, 386, 98);
    ctx.stroke();

    ctx.fillStyle = "#0b0c12";
    ctx.fill(SKULL);
    ctx.save();
    ctx.clip(SKULL);
    down(ctx, rand, 420, [232, 34, 326, 126], [7, 12, 5], (x, y) => 172 - (y - 40) * 0.5 - (x - 280) * 0.25, (x, y) => Math.max(0.08, 0.85 - Math.hypot(x - 276, y - 52) / 42));
    ctx.restore();
    // The nape runs into the back: no edge there.
    row(ctx, rand, 7, [262, 46, 26, 11, 150], [238, 92, 30, 12, 128], 0.6, 0.8);
    row(ctx, rand, 7, [272, 48, 24, 10, 152], [246, 100, 34, 12, 122], 0.6, 0.8);
    row(ctx, rand, 7, [246, 100, 38, 12, 128], [280, 112, 44, 11, 108], 0.5, 0.5);
    // Throat hackles, shaggy under the bill.
    row(ctx, rand, 9, [270, 108, 44, 9, 112], [314, 98, 34, 8, 76], 0.45, 0.2);
    row(ctx, rand, 8, [274, 100, 30, 8, 112], [314, 94, 24, 7, 78], 0.35, 0.2);
    // Bristles lying over the base of the bill.
    for (let i = 0; i < 26; i++) feather(ctx, 308 + rand() * 8, 58 + rand() * 24, 20 + rand() * 14, 2.6, 4 + rand() * 12, 0.25, 0.1);

    // Eye: dark brown, sunk under the brow, one point of light.
    ctx.fillStyle = "#020203";
    ctx.beginPath();
    ctx.ellipse(301, 70, 8.6, 7.6, 0.1, 0, 7);
    ctx.fill();
    const iris = ctx.createRadialGradient(300, 73, 1, 301, 70, 6.5);
    iris.addColorStop(0, "#6b4022");
    iris.addColorStop(1, "#1d0f08");
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(301, 70, 5.9, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(301.5, 70, 3.6, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#f2f4fa";
    ctx.beginPath();
    ctx.arc(303.6, 67.6, 1.5, 0, 7);
    ctx.fill();
    ctx.strokeStyle = "rgba(95,105,135,0.75)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(301, 71, 8.4, rad(200), rad(335));
    ctx.stroke();
}

export const ravenPart = (part: "body" | "head") =>
    draw(`raven:${part}`, RAVEN.w * PIXELS, RAVEN.h * PIXELS, "image/png", (ctx) => {
        ctx.scale(PIXELS, PIXELS);
        if (part === "head") {
            // Drawn a little large, for the detail: brought down to size around the neck.
            ctx.translate(262, 112);
            ctx.scale(0.88, 0.84);
            ctx.translate(-262, -112);
        }
        (part === "body" ? body : head)(ctx);
    });
