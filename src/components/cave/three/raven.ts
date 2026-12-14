import * as THREE from "three";
import { grain, rng, wood } from "../texture";
import { at, INK, inked, inkedInstances, merged, painted, rod, slab, tiled, toon, turned } from "./ink";

/*
 * The messenger: a common raven on a dead branch, feather by feather.
 * The bird is measured on a side view of 420 x 340 (x to its bill, y DOWN, its feet at 226, 298), then scaled:
 * the sections below are [x, y of the back, x, y of the belly, half width] read on that drawing.
 */

const SCALE = 0.0186;
const FEET = { x: 226, y: 298 };
const NECK = new THREE.Vector3(262 - FEET.x, FEET.y - 112, 0);
const rad = THREE.MathUtils.degToRad;
const lerp = THREE.MathUtils.lerp;
const clamp01 = (v: number) => THREE.MathUtils.clamp(v, 0, 1);

type Section = [number, number, number, number, number];

const BODY: Section[] = [
    [108, 238, 114, 247, 7],
    [130, 208, 142, 252, 24],
    [158, 166, 184, 254, 41],
    [188, 126, 234, 247, 51],
    [212, 98, 274, 226, 52],
    [232, 80, 303, 190, 46],
    [248, 68, 311, 150, 36],
    [262, 64, 308, 118, 26],
    [274, 66, 300, 102, 16],
];
const HEAD: Section[] = [
    [240, 98, 280, 134, 19],
    [241, 78, 297, 125, 25],
    [254, 59, 305, 113, 26],
    [276, 50, 311, 104, 24],
    [296, 52, 316, 98, 19.5],
    [309, 59, 320, 93, 13.5],
    [318, 68, 322, 89, 7],
];
const UPPER_BILL: Section[] = [
    [304, 66, 304, 95, 10],
    [320, 62.5, 320, 95.5, 10.5],
    [338, 64, 337, 95.5, 8.8],
    [354, 71, 351, 95.5, 6.6],
    [367, 82, 362, 97.5, 4.3],
    [375, 94, 370, 102, 2.2],
    [376, 102, 373.5, 104.5, 0.5],
];
const LOWER_BILL: Section[] = [
    [304, 94, 304, 107, 8.6],
    [328, 95, 326, 107, 7.6],
    [349, 95.5, 347, 104.5, 5.6],
    [365, 97, 363, 102, 2.8],
    [370, 98.5, 369.5, 100, 0.4],
];

/** From the side view to the bird's own space: origin at its feet, y up. */
const flat = (x: number, y: number) => new THREE.Vector3(x - FEET.x, FEET.y - y, 0);

/** A volume stretched over sections. `point(t, a)`: t from the first to the last, a around it (0 = back, PI = belly, +z side first). */
class Loft {
    private back: THREE.CatmullRomCurve3;
    private belly: THREE.CatmullRomCurve3;
    private width: THREE.CatmullRomCurve3;

    constructor(sections: Section[]) {
        this.back = new THREE.CatmullRomCurve3(sections.map((s) => flat(s[0], s[1])));
        this.belly = new THREE.CatmullRomCurve3(sections.map((s) => flat(s[2], s[3])));
        this.width = new THREE.CatmullRomCurve3(sections.map((s, i) => new THREE.Vector3(i, s[4], 0)));
    }

    point(t: number, a: number, grow = 0): THREE.Vector3 {
        const k = clamp01(t);
        const top = this.back.getPoint(k), bottom = this.belly.getPoint(k), w = Math.max(this.width.getPoint(k).y, 0) + grow;
        const half = top.clone().sub(bottom).multiplyScalar(0.5);
        const center = top.add(bottom).multiplyScalar(0.5);
        return center.addScaledVector(half, Math.cos(a) * (1 + grow / half.length())).add(new THREE.Vector3(0, 0, Math.sin(a) * w));
    }

    /** Outward normal, and the direction feathers lie in: towards the first section. */
    frame(t: number, a: number) {
        const e = 0.01;
        const flow = this.point(Math.max(t - e, 0), a).sub(this.point(Math.min(t + e, 1), a)).normalize();
        const around = this.point(t, a + e).sub(this.point(t, a - e));
        const normal = around.cross(flow).normalize();
        const inside = this.point(t, 0).add(this.point(t, Math.PI)).multiplyScalar(0.5);
        if (normal.dot(this.point(t, a).sub(inside)) < 0) normal.negate();
        return { flow, normal };
    }

    girth(t: number) {
        return Math.PI * (this.back.getPoint(t).distanceTo(this.belly.getPoint(t)) / 2 + this.width.getPoint(t).y);
    }

    /** Half width of the volume at a point of the side view, 0 outside it. */
    sideAt(p: THREE.Vector3): number {
        let best = 0, near = Infinity;
        for (let i = 0; i <= 60; i++) {
            const t = i / 60;
            const top = this.back.getPoint(t), bottom = this.belly.getPoint(t);
            const half = top.clone().sub(bottom).multiplyScalar(0.5), from = p.clone().sub(top.add(bottom).multiplyScalar(0.5));
            const r = half.length(), along = from.dot(half) / r;
            const off = Math.abs(from.x * half.y - from.y * half.x) / r;
            if (off < near) {
                near = off;
                best = this.width.getPoint(t).y * Math.sqrt(Math.max(0, 1 - (along / r) ** 2));
            }
        }
        return near > 6 ? 0 : best;
    }

    geometry(along: number, around: number, grow = 0): THREE.BufferGeometry {
        const positions: number[] = [], uvs: number[] = [], index: number[] = [];
        for (let i = 0; i <= along; i++)
            for (let j = 0; j < around; j++) {
                positions.push(...this.point(i / along, (j / around) * Math.PI * 2, grow).toArray());
                uvs.push(i / along, j / around);
            }
        for (let i = 0; i < along; i++)
            for (let j = 0; j < around; j++) {
                const a = i * around + j, b = i * around + ((j + 1) % around), c = a + around, d = b + around;
                index.push(a, b, c, b, d, c);
            }
        const ends = [this.point(0, 0).add(this.point(0, Math.PI)), this.point(1, 0).add(this.point(1, Math.PI))];
        ends.forEach((end, k) => {
            const tip = positions.length / 3, ring = k * along * around;
            positions.push(...end.multiplyScalar(0.5).toArray());
            uvs.push(k, 0);
            for (let j = 0; j < around; j++) {
                const a = ring + j, b = ring + ((j + 1) % around);
                index.push(...(k ? [a, b, tip] : [b, a, tip]));
            }
        });
        return indexed(positions, uvs, index);
    }
}

function indexed(positions: number[], uvs: number[], index: number[]): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
}

/* ─────────────────────────────── Feathers ─────────────────────────────── */

/**
 * One feather of length and width 1: root at the origin, lying along +x, its outer face towards +y, cambered across and
 * bent down to its tip. `solid` closes it underneath, for the long ones that are seen from below and get an ink line.
 */
function featherGeometry(steps: number, blunt: number, solid: boolean): THREE.BufferGeometry {
    const positions: number[] = [], uvs: number[] = [], index: number[] = [];
    const ring = solid ? 4 : 3;
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const half = 0.5 * Math.min(1, 0.45 + t * 2.4) * Math.pow(Math.max(0, 1 - Math.pow(t, 1.5 + blunt * 4)), 0.6);
        const bend = -0.06 * t * t;
        positions.push(t, bend, -half, t, bend + half * 0.34, 0, t, bend, half);
        uvs.push(t, 0.5 - half, t, 0.5, t, 0.5 + half);
        if (solid) {
            positions.push(t, bend - half * 0.06, 0);
            uvs.push(t, 0.3);
        }
    }
    for (let i = 0; i < steps; i++)
        for (let j = 0; j < (solid ? 4 : 2); j++) {
            const a = i * ring + j, b = i * ring + ((j + 1) % ring);
            index.push(a, b, a + ring, b, b + ring, a + ring);
        }
    return indexed(positions, uvs, index);
}

/** Barbs, quill and inked rim, in greys: the instance colour gives the hue. */
const featherMap = (blunt: number) =>
    painted(256, 128, (ctx) => {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 256, 128);
        ctx.fillStyle = "#8e8e98";
        ctx.fillRect(0, 64, 256, 64);
        ctx.strokeStyle = "rgba(10,10,16,0.3)";
        ctx.lineWidth = 1.5;
        for (let x = -30; x < 256; x += 9) {
            ctx.beginPath();
            ctx.moveTo(x, 64);
            ctx.lineTo(x + 34, 0);
            ctx.moveTo(x, 64);
            ctx.lineTo(x + 34, 128);
            ctx.stroke();
        }
        ctx.strokeStyle = "#15151c";
        ctx.lineWidth = 15;
        ctx.beginPath();
        for (const side of [-1, 1])
            for (let i = 0; i <= 40; i++) {
                const t = i / 40;
                const half = 0.5 * Math.min(1, 0.45 + t * 2.4) * Math.pow(Math.max(0, 1 - Math.pow(t, 1.5 + blunt * 4)), 0.6);
                ctx[i ? "lineTo" : "moveTo"](t * 256, 64 + side * half * 128);
            }
        ctx.stroke();
        ctx.strokeStyle = "#e9edff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 64);
        ctx.lineTo(236, 64);
        ctx.stroke();
    });

type Feather = { root: THREE.Vector3; to: THREE.Vector3; normal: THREE.Vector3; length: number; width: number; sheen: number };

/** Blue-black, from nearly black (0) to the gloss of the back (1). */
const plumage = (sheen: number, color: THREE.Color) => color.setRGB((20 + 56 * sheen) / 255, (22 + 72 * sheen) / 255, (31 + 100 * sheen) / 255, THREE.SRGBColorSpace);

function plume(list: Feather[], geometry: THREE.BufferGeometry, material: THREE.Material, width = 0): THREE.Group {
    const basis = new THREE.Matrix4();
    const group = inkedInstances(
        geometry,
        material,
        list.length,
        (i, o, color) => {
            const f = list[i];
            const side = new THREE.Vector3().crossVectors(f.to, f.normal).normalize();
            basis.makeBasis(f.to, new THREE.Vector3().crossVectors(side, f.to), side);
            o.position.copy(f.root);
            o.quaternion.setFromRotationMatrix(basis);
            o.scale.set(f.length, f.width, f.width);
            plumage(clamp01(f.sheen), color);
        },
        width,
    );
    // Shadows between feathers are noise; the body under them casts the bird's.
    group.children.forEach((c) => (c.castShadow = c.receiveShadow = false));
    return group;
}

/** Covers a loft with overlapping feathers, in staggered rings, raised by `lift` degrees at the tip. */
function cover(loft: Loft, rand: () => number, o: { from: number; to: number; rings: number; length: (t: number, a: number) => number; width: number; lift: number; sheen: (t: number, a: number, normal: THREE.Vector3) => number; skip?: (p: THREE.Vector3, a: number) => boolean }): Feather[] {
    const list: Feather[] = [];
    for (let r = 0; r < o.rings; r++) {
        const t = lerp(o.from, o.to, r / (o.rings - 1));
        const n = Math.max(5, Math.round(loft.girth(t) / (o.width * 0.72)));
        for (let j = 0; j < n; j++) {
            const a = ((j + (r % 2) / 2 + (rand() - 0.5) * 0.3) / n) * Math.PI * 2;
            const root = loft.point(t, a, 0.5);
            if (o.skip?.(root, a)) continue;
            const { flow, normal } = loft.frame(t, a);
            const to = flow.applyAxisAngle(normal, (rand() - 0.5) * 0.3).addScaledVector(normal, Math.tan(rad(o.lift + rand() * 4))).normalize();
            list.push({ root, to, normal, length: o.length(t, a) * (0.9 + rand() * 0.2), width: o.width * (0.95 + rand() * 0.15), sheen: o.sheen(t, a, normal) * (0.75 + rand() * 0.5) });
        }
    }
    return list;
}

/** One row of wing feathers: [x, y, length, width, angle] of its first and last, on the side view (angle 0 = forward, 90 = down). */
type Row = { n: number; from: number[]; to: number[]; out: number; sheen: number };
const FLIGHT: Row[] = [
    { n: 8, from: [196, 212, 148, 17, 158], to: [180, 178, 176, 17, 148], out: 3, sheen: 0.4 }, // primaries
    { n: 8, from: [248, 216, 108, 21, 167], to: [172, 154, 108, 23, 137], out: 7, sheen: 0.55 }, // secondaries, tertials
    { n: 10, from: [272, 202, 60, 19, 168], to: [184, 138, 60, 19, 135], out: 10.5, sheen: 0.7 }, // greater coverts
];
const COVERTS: Row[] = [
    { n: 11, from: [282, 188, 40, 16, 166], to: [200, 126, 40, 16, 135], out: 13, sheen: 0.8 },
    { n: 11, from: [286, 174, 30, 13.5, 162], to: [213, 115, 30, 13.5, 135], out: 14.2, sheen: 0.88 },
    { n: 10, from: [286, 161, 25, 12, 156], to: [225, 106, 25, 12, 135], out: 14.2, sheen: 0.85 },
    { n: 9, from: [284, 149, 22, 11, 150], to: [236, 98, 22, 11, 133], out: 12, sheen: 0.7 },
    { n: 8, from: [281, 138, 20, 10, 146], to: [246, 94, 20, 10, 132], out: 8, sheen: 0.55 },
];

/** Where the folded wing lies, `out` away from the body; past the rump both wings close over the tail. */
function wingZ(body: Loft, p: THREE.Vector3, out: number) {
    const x = p.x + FEET.x;
    const tail = lerp(6, 30, clamp01((x - 40) / 110));
    return Math.max(body.sideAt(p), x < 170 ? tail : 0) + out * lerp(0.45, 1, clamp01((x - 60) / 110));
}

function wing(body: Loft, rand: () => number, rows: Row[], side: 1 | -1): Feather[] {
    return rows.flatMap(({ n, from, to, out, sheen }) =>
        Array.from({ length: n }, (_, i) => {
            const t = i / (n - 1);
            const [x, y, length, width, angle] = from.map((v, k) => lerp(v, to[k], t));
            const turn = rad(angle + (rand() - 0.5) * 3);
            const root = flat(x, y), tip = flat(x + Math.cos(turn) * length, y + Math.sin(turn) * length);
            const lift = out + t * 2.5;
            const e = 5;
            const slopeX = wingZ(body, flat(x + e, y), 0) - wingZ(body, flat(x - e, y), 0);
            const slopeY = wingZ(body, flat(x, y - e), 0) - wingZ(body, flat(x, y + e), 0);
            const normal = new THREE.Vector3(-slopeX / (2 * e), -slopeY / (2 * e), 1.1).normalize();
            root.z = wingZ(body, root, lift);
            tip.z = wingZ(body, tip, lift);
            for (const v of [root, tip, normal]) v.z *= side;
            return { root, to: tip.sub(root).normalize(), normal, length: length * (0.96 + rand() * 0.08), width, sheen: sheen * (0.85 + t * 0.35) };
        }),
    );
}

/** Twelve feathers in a wedge, the middle ones longest and on top. */
function tail(): Feather[] {
    return Array.from({ length: 12 }, (_, i) => {
        const k = i / 11 - 0.5, away = Math.abs(k) * 2;
        const to = new THREE.Vector3(-Math.cos(rad(35)), -Math.sin(rad(35)), k * 0.5).normalize();
        const normal = new THREE.Vector3(-0.57, 0.82, k * 0.9).normalize();
        return { root: flat(138, 228).add(new THREE.Vector3(0, -away * 5, k * 24)), to, normal, length: lerp(134, 100, away * away), width: 23, sheen: 0.5 - away * 0.2 };
    });
}

/* ─────────────────────────────── Bird ─────────────────────────────── */

function makeBird() {
    const rand = rng(12);
    const bird = new THREE.Group(), trunk = new THREE.Group(), head = new THREE.Group(), jaw = new THREE.Group();
    const body = new Loft(BODY), skull = new Loft(HEAD);

    const skin = toon(0x14151d);
    const down = toon(0xffffff, { map: featherMap(0.5), side: THREE.DoubleSide });
    const lance = toon(0xffffff, { map: featherMap(0), side: THREE.DoubleSide });
    const flight = toon(0xffffff, { map: featherMap(0.9), side: THREE.DoubleSide });
    const small = featherGeometry(3, 0.5, false), hackle = featherGeometry(4, 0, false);
    const long = featherGeometry(7, 0.9, true), covert = featherGeometry(5, 0.9, true);

    // Ink around the plumage as a whole: the far side of a slightly larger volume.
    const line = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
    const shell = (loft: Loft, grow: number) => {
        const mesh = new THREE.Mesh(loft.geometry(20, 18, grow), line);
        mesh.raycast = () => {};
        return mesh;
    };

    trunk.add(inked(body.geometry(24, 20), skin, 0), shell(body, 6));
    const underWing = (p: THREE.Vector3) => {
        const x = p.x + FEET.x, y = FEET.y - p.y;
        return x < 262 && y > 300 - x * 0.72 && y < 205 + (262 - x) * 0.1 && Math.abs(p.z) > 26;
    };
    trunk.add(
        plume(
            cover(body, rand, {
                from: 0.05,
                to: 0.98,
                rings: 30,
                length: (_, a) => lerp(21, 30, (1 - Math.cos(a)) / 2),
                width: 14,
                lift: 6,
                sheen: (t, a, n) => (Math.cos(a) > 0.3 ? 0.35 + 0.5 * Math.max(0, n.y) : 0.1 + 0.32 * clamp01(n.x) * clamp01(t * 1.4)),
                skip: underWing,
            }),
            small,
            down,
        ),
    );
    trunk.add(plume([...wing(body, rand, FLIGHT, 1), ...wing(body, rand, FLIGHT, -1), ...tail()], long, flight, 1.5));
    trunk.add(plume([...wing(body, rand, COVERTS, 1), ...wing(body, rand, COVERTS, -1)], covert, flight, 1.1));

    // Thighs: a feathered drop over the top of each leg.
    const thighs: Feather[] = [];
    for (const z of [-19, 19]) {
        const drop = inked(new THREE.SphereGeometry(1, 12, 10), skin, 2);
        drop.scale.set(15, 27, 12);
        drop.position.copy(flat(218, 246)).setZ(z);
        drop.rotation.z = 0.2;
        trunk.add(drop);
        for (let r = 0; r < 6; r++)
            for (let j = 0; j < 10; j++) {
                const a = ((j + (r % 2) / 2) / 10) * Math.PI * 2, k = r / 5, y = 226 + k * 36;
                const girth = 1.08 * Math.sqrt(Math.max(0.2, 1 - ((y - 246) / 27) ** 2)); // just outside the drop
                const normal = new THREE.Vector3(Math.cos(a), 0.15, Math.sin(a));
                const root = flat(213 + k * 7, y).add(new THREE.Vector3(Math.cos(a) * 15 * girth, 0, z + Math.sin(a) * 12 * girth));
                thighs.push({ root, to: new THREE.Vector3(0.16 - Math.cos(a) * 0.1, -1, -Math.sin(a) * 0.1).normalize(), normal, length: 24, width: 12, sheen: 0.12 + rand() * 0.25 });
            }
    }
    trunk.add(plume(thighs, small, down));

    /* Head, around its own pivot in the neck. */
    const inHead = <T extends THREE.Object3D>(o: T) => {
        o.position.sub(NECK);
        head.add(o);
        return o;
    };
    head.position.copy(NECK);
    inHead(inked(skull.geometry(16, 16), skin, 0));
    inHead(shell(skull, 3.4));
    const eyeAt = flat(298, 75);
    const fur = cover(skull, rand, {
        from: 0.3,
        to: 0.99,
        rings: 26,
        length: (t) => lerp(17, 9, t),
        width: 6.4,
        lift: 5,
        sheen: (t, a, n) => 0.12 + 0.75 * Math.max(0, n.y) * (1 - t * 0.35) + 0.1 * Math.abs(Math.sin(a)),
        // Nothing over the eye: feathers start in front of it and lie backwards.
        skip: (p) => Math.abs(p.z) > 8 && p.x > eyeAt.x - 6 && Math.hypot((p.x - eyeAt.x - 5) * 0.7, p.y - eyeAt.y) < 8.5,
    });
    inHead(plume(fur, small, down));
    // Long feathers of the nape and the neck, over the body's: they hide the joint. Then the shaggy throat.
    const mane = cover(skull, rand, { from: 0.04, to: 0.34, rings: 5, length: (_, a) => lerp(34, 46, (1 - Math.cos(a)) / 2), width: 10, lift: 2, sheen: (_, a, n) => 0.18 + 0.6 * Math.max(0, n.y) + 0.12 * Math.abs(Math.sin(a)) });
    for (let i = 0; i < 46; i++) {
        const t = lerp(0.3, 0.8, rand()), a = Math.PI + (rand() - 0.5) * 1.7;
        const { normal } = skull.frame(t, a);
        const to = new THREE.Vector3(-0.15 + rand() * 0.3, -1, normal.z * 0.25).addScaledVector(normal, 0.25).normalize();
        mane.push({ root: skull.point(t, a), to, normal, length: lerp(44, 22, (t - 0.3) / 0.5) * (0.85 + rand() * 0.3), width: 8, sheen: 0.2 + rand() * 0.3 });
    }
    inHead(plume(mane, hackle, lance));

    // Bill: the upper half overlaps the lower one and hooks over its tip.
    const horn = toon(0x2e323d), hornDark = toon(0x1c1e26);
    inHead(inked(new Loft(UPPER_BILL).geometry(18, 14), horn, 2.4));
    jaw.position.copy(flat(304, 94));
    const lower = inked(new Loft(LOWER_BILL).geometry(12, 12), hornDark, 2.4);
    lower.position.sub(jaw.position);
    jaw.add(lower);
    inHead(jaw);
    const bristles: Feather[] = Array.from({ length: 44 }, (_, i) => {
        const a = lerp(-1.75, 1.75, (i + rand() * 0.6) / 44);
        const normal = new THREE.Vector3(0.1, Math.cos(a), Math.sin(a)).normalize();
        return { root: flat(308 + rand() * 5, 80 - Math.cos(a) * 17).setZ(Math.sin(a) * 12), to: new THREE.Vector3(1, -0.1 - Math.max(0, normal.y) * 0.06, normal.z * -0.06).normalize(), normal, length: 22 + rand() * 13, width: 5, sheen: 0.1 + rand() * 0.25 };
    });
    inHead(plume(bristles, hackle, lance));

    // Eyes: sunk under the brow, brown, with one point of light each.
    const black = new THREE.MeshBasicMaterial({ color: 0x020203 }), iris = toon(0x4a2a16, { emissive: 0x1c0e06 }), glint = new THREE.MeshBasicMaterial({ color: 0xf4f6ff });
    const ball = new THREE.SphereGeometry(1, 14, 10);
    for (const s of [-1, 1]) {
        const eye = new THREE.Group();
        const add = (material: THREE.Material, r: number, x: number, y: number, z: number, depth = 1) => {
            const m = new THREE.Mesh(ball, material);
            m.scale.set(r, r, r * depth);
            m.position.set(x, y, z);
            eye.add(m);
        };
        add(black, 7.4, 0, 0, 0, 0.6);
        add(iris, 5.5, 0.2, 0, 2.2, 0.6);
        add(black, 3.6, 0.4, 0, 4.5, 0.5);
        add(glint, 1.3, 2, 2.1, 6, 0.6);
        eye.position.copy(eyeAt).setZ(18);
        eye.rotation.set(-0.14, 0.3, 0);
        const socket = new THREE.Group();
        socket.add(eye);
        socket.scale.z = s;
        inHead(socket);
    }
    trunk.add(head);
    bird.add(trunk, legs());
    bird.scale.setScalar(SCALE);
    return { bird, trunk, head, jaw };
}

/** Scaly shanks, and toes bent over the branch. */
function legs(): THREE.Object3D {
    const parts: THREE.BufferGeometry[] = [], claws: THREE.BufferGeometry[] = [];
    for (const z of [-17, 17]) {
        const profile: [number, number][] = [[3.4, 0]];
        for (let y = 2; y < 44; y += 5) profile.push([4.3, y], [3.5, y + 3.6]);
        parts.push(at(turned(profile, 9), 1, 3, z, 0, 0, 0.1));
        parts.push(at(new THREE.SphereGeometry(5.4, 9, 7), 2, 4, z));
        for (const [turn, reach] of [[-30, 25], [0, 30], [30, 25], [180, 21]]) {
            const c = Math.cos(rad(turn)), s = Math.sin(rad(turn));
            const p = (r: number, y: number): [number, number, number] => [2 + c * r, y, z + s * r];
            parts.push(rod([p(0, 4), p(reach * 0.4, 5.5), p(reach * 0.8, 2), p(reach, -4)], 2.9, 8, 7));
            for (const r of [0.4, 0.75]) parts.push(at(new THREE.SphereGeometry(3.6, 7, 5), 2 + c * reach * r, 5 - r * 3, z + s * reach * r));
            claws.push(at(new THREE.ConeGeometry(2.5, 12, 6), 2 + c * (reach + 2.4), -8.5, z + s * (reach + 2.4), Math.PI - s * 0.35, 0, c * 0.35));
        }
    }
    const group = new THREE.Group();
    group.add(inked(merged(parts), toon(0x3d3b41), 1.8), inked(merged(claws), toon(0x17161a), 1.2));
    return group;
}

/* ─────────────────────────────── Perch ─────────────────────────────── */

/** A knotted limb of dead wood through [x, y, z, radius] points, closed by a broken end. */
function limb(points: [number, number, number, number][], seed: number, sides = 9): THREE.BufferGeometry {
    const rand = rng(seed);
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const radii = new THREE.CatmullRomCurve3(points.map((p, i) => new THREE.Vector3(i, p[3], 0)));
    const steps = Math.max(6, Math.round(curve.getLength() * 1.6));
    const { normals, binormals } = curve.computeFrenetFrames(steps);
    const ridges = Array.from({ length: sides }, () => 0.82 + rand() * 0.36);
    const positions: number[] = [], uvs: number[] = [], index: number[] = [];
    const length = curve.getLength();
    for (let i = 0; i <= steps; i++) {
        const c = curve.getPointAt(i / steps), r = radii.getPoint(curve.getUtoTmapping(i / steps, 0)).y, knot = 0.92 + rand() * 0.18;
        for (let j = 0; j <= sides; j++) {
            const a = (j / sides) * Math.PI * 2 + i * 0.07, k = r * knot * ridges[j % sides];
            const v = c.clone().addScaledVector(normals[i], Math.cos(a) * k).addScaledVector(binormals[i], Math.sin(a) * k);
            positions.push(v.x, v.y, v.z);
            uvs.push(((i / steps) * length) / 5, j / sides);
        }
    }
    const n = sides + 1;
    for (let i = 0; i < steps; i++)
        for (let j = 0; j < sides; j++) {
            const a = i * n + j;
            index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
        }
    for (const i of [0, steps]) {
        const tip = positions.length / 3, c = curve.getPointAt(i / steps), r = radii.getPoint(i / steps).y;
        c.addScaledVector(curve.getTangentAt(i / steps), i ? r * 0.8 : 0);
        positions.push(c.x, c.y, c.z);
        uvs.push(0, 0);
        for (let j = 0; j < sides; j++) index.push(...(i ? [i * n + j, i * n + j + 1, tip] : [j + 1, j, tip]));
    }
    return indexed(positions, uvs, index);
}

function perch(): THREE.Object3D {
    const bark = toon(0xffffff, { map: tiled(wood([104, 80, 60], 8)) });
    const tree = merged([
        limb([[0.2, -0.1, 0, 1.15], [0, 2, 0.1, 0.8], [-0.35, 5.5, -0.1, 0.66], [0.2, 9, 0.05, 0.6], [-0.1, 12, -0.1, 0.62], [0.1, 14.5, -0.1, 0.5]], 3, 11),
        limb([[-5.6, 15.1, 0.5, 0.2], [-4, 14.1, 0.25, 0.34], [-2, 14.45, 0, 0.46], [0.2, 14.45, 0, 0.52], [2.4, 14.5, 0.1, 0.46], [4.2, 15.3, 0.3, 0.3], [5.7, 15.2, 0.5, 0.16]], 5),
        limb([[3.4, 15, 0.2, 0.26], [4.1, 16.2, -0.4, 0.2], [4, 17.3, -0.9, 0.1]], 7, 7),
        limb([[-3.2, 14.2, 0.1, 0.26], [-4.1, 13.1, 0.8, 0.2], [-4.3, 11.9, 1, 0.1]], 9, 7),
        limb([[0, 10.4, -0.2, 0.34], [-1.4, 11.6, -0.9, 0.24], [-1.9, 13, -1.6, 0.12]], 11, 7),
        // Roots, spread out so that it stands.
        limb([[0.3, 1.5, 0.2, 0.6], [1.5, 0.5, 0.6, 0.42], [3, 0.12, 0.9, 0.14]], 13, 7),
        limb([[-0.2, 1.5, 0.2, 0.6], [-1.3, 0.5, 0.9, 0.42], [-2.6, 0.12, 1.5, 0.14]], 15, 7),
        limb([[0, 1.5, -0.3, 0.6], [-0.9, 0.5, -1.2, 0.42], [-1.6, 0.12, -2.5, 0.14]], 17, 7),
        limb([[0.2, 1.4, -0.2, 0.55], [1.1, 0.45, -1.1, 0.38], [2, 0.1, -2.2, 0.12]], 19, 7),
    ]);
    return inked(tree, bark, 2.6);
}

function note(): THREE.Object3D {
    const w = 5, h = 4.5;
    const paper = grain(13);
    const front = painted(800, 720, (ctx) => {
        ctx.fillStyle = "#d3bd8b";
        ctx.fillRect(0, 0, 800, 720);
        const rand = rng(4);
        for (let i = 0; i < 60; i++) {
            ctx.fillStyle = `rgba(110,72,30,${0.03 + rand() * 0.05})`;
            ctx.beginPath();
            ctx.ellipse(rand() * 800, rand() * 720, 20 + rand() * 90, 15 + rand() * 50, rand() * 3, 0, 7);
            ctx.fill();
        }
        const edge = ctx.createRadialGradient(400, 360, 260, 400, 360, 560);
        edge.addColorStop(0, "rgba(80,48,18,0)");
        edge.addColorStop(1, "rgba(80,48,18,0.7)");
        ctx.fillStyle = edge;
        ctx.fillRect(0, 0, 800, 720);
        ctx.fillStyle = "#2b1d10";
        ctx.textAlign = "center";
        ctx.font = '600 122px "Grenze Gotisch"';
        ctx.fillText("Send word", 400, 290);
        ctx.fillText("to Ambroise", 400, 410);
        ctx.fillRect(250, 462, 300, 5);
        ctx.font = 'italic 50px "IM Fell English"';
        ctx.fillText("the bird knows the way", 400, 560);
    });
    const geometry = new THREE.BoxGeometry(w, h, 0.07, 14, 12, 1);
    const p = geometry.attributes.position as THREE.BufferAttribute;
    const rand = rng(21);
    const torn = Array.from({ length: 16 }, () => rand() * 0.22);
    for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / w, v = p.getY(i) / h; // -0.5 .. 0.5
        const column = Math.round((u + 0.5) * 14), line = Math.round((v + 0.5) * 12);
        // Ragged edges; flat where it is nailed, curling forward at the bottom and the sides.
        if (Math.abs(v) > 0.49) p.setY(i, p.getY(i) - Math.sign(v) * torn[column]);
        if (Math.abs(u) > 0.49) p.setX(i, p.getX(i) - Math.sign(u) * torn[line]);
        const low = 0.5 - v;
        p.setZ(i, p.getZ(i) + 1.5 * u * u + 0.9 * low * low * low + (u > 0.2 ? 1.6 * (u - 0.2) * low * low : 0));
    }
    geometry.computeVertexNormals();
    const plain = toon(0xb89f6c, { map: tiled(paper) });
    const group = new THREE.Group();
    const nail = inked(merged([at(turned([[0, 0], [0.2, 0.02], [0.24, 0.12], [0, 0.22]], 8), 0, h / 2 - 0.55, 0.06, Math.PI / 2), at(slab(0.08, 0.08, 0.5), 0, h / 2 - 0.55, -0.1)].map((g) => g.deleteAttribute("face"))), toon(0x4a4645), 1.6);
    group.add(inked(geometry, [plain, plain, plain, plain, toon(0xffffff, { map: front }), plain], 2.4), nail);
    group.position.set(0, 9.6, 0.82);
    group.rotation.set(-0.04, 0, 0.05);
    return group;
}

/* ─────────────────────────────── Life ─────────────────────────────── */

const ease = (v: number) => clamp01(v) ** 2 * (3 - 2 * clamp01(v));
const MOOD_S = 2.6; // how long it keeps a pose
const HOP_S = 0.75;

/** The pose of the head during slot `n`: mostly still, then a glance or a tilt. */
function pose(n: number): [number, number, number] {
    const rand = rng(n * 7919 + 3);
    if (rand() < 0.4) return [0, 0, 0];
    return [(rand() - 0.5) * 0.5, (rand() - 0.62) * 1.1, (rand() - 0.5) * 0.32];
}

export function makeRaven(): { object: THREE.Group; update(time: number): void; caw(): void } {
    const object = new THREE.Group();
    const { bird, trunk, head, jaw } = makeBird();
    const turn = -0.42; // the bill towards the visitor
    bird.position.set(0.35, 14.95, 0);
    bird.rotation.y = turn;
    object.add(perch(), note(), bird);

    let now = 0, cawed = -Infinity;
    return {
        object,
        update(time) {
            now = time;
            const breath = Math.sin(time * 1.9);
            trunk.scale.set(1, 1 + breath * 0.006, 1 + breath * 0.014);
            const slot = Math.floor(time / MOOD_S), k = ease((time - slot * MOOD_S) / 0.22); // birds move their head at once
            const before = pose(slot - 1), next = pose(slot);
            const hop = clamp01((time - cawed) / HOP_S), call = hop < 1 ? Math.sin(hop * Math.PI) : 0;
            head.rotation.set(lerp(before[0], next[0], k) * (1 - call), lerp(before[1], next[1], k) * (1 - call), lerp(before[2], next[2], k) * (1 - call) + call * 0.22);
            jaw.rotation.z = -call * 0.42;
            bird.position.y = 14.95 + call * 0.5;
            bird.rotation.z = call * 0.1;
        },
        caw() {
            cawed = now;
        },
    };
}

