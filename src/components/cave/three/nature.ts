import * as THREE from "three";
import { rng, rock } from "../texture";
import { at, Color, inked, merged, tiled, toon, turned } from "./ink";

/* What grows, hangs or lies in the grotto. Each model is a single mesh, from a seed. */

const STONE = 0x5f6f7e, PLANT = 0x16232a, PLANT_LIGHT = 0x2f4a55;
type Rand = () => number;
type Point = [number, number, number];
const between = (rand: Rand, a: number, b: number) => a + (b - a) * rand();

/** Flat facets, each with its own shade of `color`, and uv laid from the side each facet faces most. */
function hewn(geometry: THREE.BufferGeometry, color: Color, rand: Rand, spread = 0.22): THREE.BufferGeometry {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal;
    const uv = new Float32Array(p.count * 2), colors = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
        if (i % 3 === 0) c.set(color).multiplyScalar(1 - spread / 2 + rand() * spread);
        c.toArray(colors, i * 3);
        const [x, y, z] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
        const [u, v] = x > y && x > z ? [p.getZ(i), p.getY(i)] : y > z ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
        uv.set([u / 9, v / 9], i * 2);
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
}

const stone = (geometry: THREE.BufferGeometry, width?: number) => {
    const group = new THREE.Group();
    group.add(inked(geometry, toon(0xffffff, { map: tiled(rock([205, 205, 205], 13, 1.5)), vertexColors: true }), width));
    return group;
};

/** Moves every corner of a geometry once, however many faces share it. */
function eachCorner(geometry: THREE.BufferGeometry, move: (v: THREE.Vector3) => void) {
    const p = geometry.attributes.position;
    const done = new Map<string, THREE.Vector3>();
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const key = v.toArray().map((k) => k.toFixed(3)).join();
        let moved = done.get(key);
        if (!moved) {
            moved = v.clone();
            move(moved);
            done.set(key, moved);
        }
        p.setXYZ(i, moved.x, moved.y, moved.z);
    }
    return geometry;
}

/* ─────────────────────────────── Totem ─────────────────────────────── */

/** A weathered block standing on y = 0, `top` times narrower above: edges worn, some corners gone. */
function block(rand: Rand, w: number, h: number, d: number, top = 1, wear = 0.16): THREE.BufferGeometry {
    const g = new THREE.BoxGeometry(w, h, d, 4, Math.max(2, Math.round(h)), 4);
    return eachCorner(g, (v) => {
        const edges = [Math.abs(v.x) / (w / 2), Math.abs(v.y) / (h / 2), Math.abs(v.z) / (d / 2)].filter((k) => k > 0.99).length;
        const chip = edges === 3 ? (rand() < 0.4 ? 0.62 : 0.2) : edges === 2 ? wear * (rand() < 0.15 ? 2.6 : rand()) : 0;
        v.x -= Math.sign(v.x) * chip * between(rand, 0.6, 1);
        v.y -= Math.sign(v.y) * chip * between(rand, 0.4, 1);
        v.z -= Math.sign(v.z) * chip * between(rand, 0.6, 1);
        const k = 1 + (top - 1) * (v.y / h + 0.5);
        v.set(v.x * k, v.y + h / 2, v.z * k);
    });
}

/** Puts a relief modelled on the z = 0 plane on each of the four sides of a pillar, `out` units from its axis. */
const onSides = (make: () => THREE.BufferGeometry, out: number, y: number, sides = [0, 1, 2, 3]) =>
    sides.map((s) => at(at(make(), 0, y, out), 0, 0, 0, 0, (s * Math.PI) / 2));

/** A squared bar from one point to another on the z = 0 plane. */
function bar(x1: number, y1: number, x2: number, y2: number, w = 0.26, depth = 0.4): THREE.BufferGeometry {
    return at(new THREE.BoxGeometry(Math.hypot(x2 - x1, y2 - y1) + w, w, depth), (x1 + x2) / 2, (y1 + y2) / 2, 0, 0, 0, Math.atan2(y2 - y1, x2 - x1));
}

function spiral(radius: number, turns: number): THREE.BufferGeometry {
    const points = Array.from({ length: 30 }, (_, i) => {
        const t = i / 29, a = t * turns * Math.PI * 2 + 0.6;
        return new THREE.Vector3(Math.cos(a) * radius * (0.1 + 0.9 * t), Math.sin(a) * radius * (0.1 + 0.9 * t), 0);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 52, 0.15, 5);
}

/** A carved pillar: plinth, shaft of worn blocks, and the head of a raven bearing a flame-shaped crest. */
export function makeTotem(seed: number): THREE.Group {
    const rand = rng(seed * 101 + 7);
    const parts: THREE.BufferGeometry[] = [], carved: THREE.BufferGeometry[] = [], hollow: THREE.BufferGeometry[] = [];
    let y = 0;
    const stack = (w: number, h: number, top: number) => {
        const turn = between(rand, -0.06, 0.06), dx = between(rand, -0.14, 0.14), dz = between(rand, -0.14, 0.14);
        const place = (g: THREE.BufferGeometry) => at(g, dx, y, dz, 0, turn, 0);
        parts.push(place(block(rand, w, h, w, top)));
        // A darker, thinner course in the joint: the gap between two blocks.
        hollow.push(at(new THREE.BoxGeometry(w * top * 0.84, 0.5, w * top * 0.84), dx, y + h + 0.06, dz, 0, turn, 0));
        const from = y;
        y += h + 0.18;
        return (make: () => THREE.BufferGeometry, height: number, sides?: number[]) => {
            const half = (w / 2) * (1 + ((top - 1) * height) / h);
            for (const g of onSides(make, half, 0, sides)) carved.push(at(g, dx, from + height, dz, 0, turn, 0));
        };
    };

    stack(5, 1.5, 0.94);
    const foot = stack(4.2, 4, 0.9);
    foot(() => merged([bar(-1.15, -1.2, 0, 0.2), bar(0, 0.2, 1.15, -1.2), bar(-1.15, -0.2, 0, 1.2), bar(0, 1.2, 1.15, -0.2)]), 2);
    const notches = stack(3.5, 2, 0.97);
    notches(() => merged([-1.1, -0.55, 0, 0.55, 1.1].map((x) => bar(x, -0.45, x, 0.45, 0.24))), 1);
    const middle = stack(3.5, 3.9, 0.94);
    middle(() => spiral(1.22, 2.4), 1.95);
    const ring = stack(3.1, 1.5, 1.12);
    ring(() => merged([bar(-1.1, -0.3, -0.55, 0.3), bar(-0.55, 0.3, 0, -0.3), bar(0, -0.3, 0.55, 0.3), bar(0.55, 0.3, 1.1, -0.3)]), 0.75);

    // The head looks towards +z: skull, brows, ringed eyes, a heavy hooked bill, and a crest that runs down the nape.
    const head = y;
    parts.push(at(block(rand, 3.9, 4, 4, 0.8, 0.22), 0, head, 0));
    const bill = eachCorner(new THREE.BoxGeometry(1.7, 1.9, 3.1, 2, 2, 5), (v) => {
        const t = v.z / 3.1 + 0.5;
        v.x *= 1 - 0.72 * t;
        v.y = v.y * (1 - 0.5 * t) - 1.5 * t ** 2.2 + between(rand, -0.04, 0.04);
    });
    parts.push(at(bill, 0, head + 2.05, 3.1));
    hollow.push(at(new THREE.BoxGeometry(1.3, 0.22, 2.2), 0, head + 1, 2.9, 0.2));
    parts.push(at(block(rand, 1.5, 0.6, 2.1, 0.9, 0.08), 0, head + 0.3, 2.6, 0.12));
    for (const s of [-1, 1]) {
        carved.push(at(new THREE.TorusGeometry(0.72, 0.17, 5, 14), s * 1.84, head + 2.3, 0.7, 0, (s * Math.PI) / 2));
        carved.push(at(new THREE.IcosahedronGeometry(0.36, 1), s * 1.84, head + 2.3, 0.7));
        hollow.push(at(new THREE.CylinderGeometry(0.68, 0.68, 0.1, 14), s * 1.86, head + 2.3, 0.7, 0, 0, Math.PI / 2));
        carved.push(at(block(rand, 0.55, 0.5, 2.7, 0.9, 0.06), s * 1.72, head + 3.1, 0.85, -0.18, s * -0.12));
        // Three feathers cut on the cheek.
        for (let i = 0; i < 3; i++) carved.push(at(new THREE.BoxGeometry(0.3, 0.26, 1.5), s * 1.9, head + 0.5 + i * 0.55, -0.9 - i * 0.1, 0.35));
    }
    for (const [z, h, lean] of [[1.05, 1.2, 0.12], [0.1, 2.3, 0], [-0.9, 1.8, -0.2], [-1.75, 1.2, -0.45]]) {
        parts.push(at(block(rand, 1.5 - Math.abs(z) * 0.15, h, 1.15, 0.55, 0.1), 0, head + 3.6 - Math.max(0, -z - 0.8) * 0.7, z, lean));
    }

    const geometry = merged([
        ...parts.map((g) => hewn(g, STONE, rand)),
        ...carved.map((g) => hewn(g, 0x8296a6, rand, 0.12)),
        ...hollow.map((g) => hewn(g, 0x1a2229, rand, 0.1)),
    ]);
    const group = stone(geometry, 2.8);
    const mesh = group.children[0];
    mesh.rotation.set(between(rand, -0.03, 0.03), 0, (rand() < 0.5 ? -1 : 1) * between(rand, 0.035, 0.07));
    mesh.position.y = -0.2; // sunk in the ground, so that leaning does not lift it
    return group;
}

/* ─────────────────────────────── Plants and roots ─────────────────────────────── */

/** A tube of `sides` sides through the points, whose radius is given at each of them. Its tip is closed. */
function taper(points: THREE.Vector3[], radii: number[], sides: number): THREE.BufferGeometry {
    const positions: number[] = [], index: number[] = [];
    const tangent = new THREE.Vector3(), normal = new THREE.Vector3(1, 0, 0.3), side = new THREE.Vector3(), v = new THREE.Vector3();
    points.forEach((p, i) => {
        tangent.subVectors(points[Math.min(i + 1, points.length - 1)], points[Math.max(i - 1, 0)]).normalize();
        normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
        side.crossVectors(tangent, normal);
        for (let k = 0; k < sides; k++) {
            const a = (k / sides) * Math.PI * 2;
            v.copy(p).addScaledVector(normal, Math.cos(a) * radii[i]).addScaledVector(side, Math.sin(a) * radii[i]);
            positions.push(v.x, v.y, v.z);
            if (i === 0) continue;
            const a0 = (i - 1) * sides + k, a1 = (i - 1) * sides + ((k + 1) % sides), b0 = a0 + sides, b1 = a1 + sides;
            index.push(a0, a1, b1, a0, b1, b0);
        }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(index);
    return g;
}

/** One blade, arching out from the heart of the plant: lozenge section, barbs pointing to the tip. */
function blade(rand: Rand, angle: number, rise: number, length: number, width: number): THREE.BufferGeometry {
    const steps = 9;
    const out = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const across = new THREE.Vector3(-out.z, 0, out.x);
    const droop = between(rand, 1.5, 2.1), twist = between(rand, -0.5, 0.5);
    const positions: number[] = [], index: number[] = [];
    const p = new THREE.Vector3(0, 0.15, 0), dir = new THREE.Vector3(), up = new THREE.Vector3(), flat = new THREE.Vector3();
    const push = (v: THREE.Vector3) => positions.push(v.x, v.y, v.z);
    const barbs: THREE.Vector3[][] = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps, a = rise - droop * t ** 1.5;
        dir.copy(out).multiplyScalar(Math.cos(a)).setY(Math.sin(a));
        up.copy(out).multiplyScalar(-Math.sin(a)).setY(Math.cos(a));
        flat.copy(across).addScaledVector(out, twist * t).normalize();
        const w = width * Math.min(1, 0.45 + t * 3) * (1 - t) ** 0.7 + 0.012;
        const from = (axis: THREE.Vector3, k: number) => p.clone().addScaledVector(axis, k);
        [from(flat, w), from(up, w * 0.38), from(flat, -w), from(up, -w * 0.22)].forEach(push);
        for (let k = 0; i && k < 4; k++) {
            const b = i * 4, n = (k + 1) % 4;
            index.push(b - 4 + k, b + n, b - 4 + n, b - 4 + k, b + k, b + n);
        }
        for (const s of i > 1 && i < steps ? [-1, 1] : []) {
            const root = from(flat, s * w * 0.7), reach = width * between(rand, 1.1, 1.8) * (1.1 - t * 0.6);
            const q = [root.clone().addScaledVector(dir, -0.14), root.clone().addScaledVector(dir, 0.16), root.clone().addScaledVector(up, 0.08), root.clone().addScaledVector(flat, s * reach).addScaledVector(dir, reach * 1.1).addScaledVector(up, reach * 0.3)];
            if (s < 0) [q[0], q[1]] = [q[1], q[0]]; // faces look outwards on both sides
            barbs.push(q);
        }
        p.addScaledVector(dir, length / steps);
    }
    for (const q of barbs) {
        const b = positions.length / 3;
        q.forEach(push);
        index.push(b, b + 3, b + 2, b + 2, b + 3, b + 1, b + 1, b + 3, b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(index);
    return g;
}

/** A dark, spiky rosette. */
export function makeFern(seed: number): THREE.Group {
    const rand = rng(seed * 53 + 11);
    const count = 15 + Math.floor(rand() * 8);
    const blades = Array.from({ length: count }, (_, i) => {
        const inner = i / count; // the first ones lie low and long, the last ones stand in the middle
        const g = blade(rand, i * 2.399 + between(rand, -0.2, 0.2), between(rand, 0.5, 0.75) + inner * 0.8, between(rand, 3.4, 4.3) * (1 - inner * 0.25), between(rand, 0.2, 0.28));
        return hewn(g, new THREE.Color(PLANT).lerp(new THREE.Color(PLANT_LIGHT), rand() < 0.28 ? between(rand, 0.7, 1) : rand() * 0.25), rand, 0.3);
    });
    const heart = hewn(new THREE.IcosahedronGeometry(0.38, 1).scale(1, 0.8, 1).translate(0, 0.2, 0), PLANT, rand);
    const group = new THREE.Group();
    group.add(inked(merged([heart, ...blades]), toon(0xffffff, { vertexColors: true }), 1.2));
    return group;
}

/** Roots that came through the ceiling: they hang from y = 0, fork and curl at the tip. */
export function makeRoots(seed: number): THREE.Group {
    const rand = rng(seed * 71 + 3);
    const parts: THREE.BufferGeometry[] = [];
    const grow = (from: THREE.Vector3, heading: THREE.Vector3, length: number, radius: number, depth: number) => {
        const steps = Math.max(5, Math.round(length * 1.3));
        const points = [from.clone()], radii = [radius];
        const dir = heading.clone().normalize();
        const swing = rand() * 6, curl = between(rand, 0.15, 0.5);
        for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            dir.x += Math.sin(swing + i * 1.1) * curl;
            dir.z += Math.cos(swing * 1.7 + i * 0.9) * curl;
            dir.y -= 0.35 * (1 - t);
            dir.normalize();
            points.push(points[i - 1].clone().addScaledVector(dir, length / steps));
            radii.push(radius * (1 - t) ** 0.8 * (1 + 0.16 * Math.sin(i * 2.3 + swing)) + 0.02);
            if (depth && i > 1 && i < steps - 1 && rand() < 0.5) {
                const side = new THREE.Vector3(rand() - 0.5, -0.25, rand() - 0.5).normalize();
                grow(points[i], side.addScaledVector(dir, 0.5), length * between(rand, 0.3, 0.55), radii[i] * 0.6, depth - 1);
            }
        }
        parts.push(hewn(taper(points, radii, depth > 1 ? 7 : 5), depth > 1 ? 0x3a464f : 0x2c3840, rand, 0.16));
    };
    const count = 4 + Math.floor(rand() * 2);
    for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rand();
        grow(new THREE.Vector3(Math.cos(a) * 0.9, 0.6, Math.sin(a) * 0.9), new THREE.Vector3(Math.cos(a) * 0.55, -1, Math.sin(a) * 0.55), between(rand, 7, 11.5), between(rand, 0.3, 0.5), 2);
    }
    const group = new THREE.Group();
    group.add(inked(merged(parts), toon(0xffffff, { vertexColors: true }), 1.8));
    return group;
}

/* ─────────────────────────────── Web ─────────────────────────────── */

/** A torn web in the x/y plane, slung a little towards +z. */
export function makeWeb(seed: number): THREE.Group {
    const rand = rng(seed * 37 + 5);
    const threads: THREE.BufferGeometry[] = [];
    const thread = (a: THREE.Vector3, b: THREE.Vector3, sag: number, radius: number) => {
        const middle = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -sag, sag * 0.3));
        threads.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, middle, b), 5, radius, 3));
    };
    const count = 11, hub = new THREE.Vector3(between(rand, -0.5, 0.5), between(rand, -0.2, 0.6), 0.5);
    const tips = Array.from({ length: count }, (_, i) => {
        const a = ((i + between(rand, -0.25, 0.25)) / count) * Math.PI * 2, r = between(rand, 2.9, 3.8);
        return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0);
    });
    const along = (i: number, t: number) => {
        const p = hub.clone().lerp(tips[i % count], t);
        p.y -= Math.sin(t * Math.PI) * 0.12;
        return p;
    };
    const torn = Math.floor(rand() * count); // where the hole is
    tips.forEach((tip, i) => thread(hub, i === torn ? along(i, 0.55) : tip, 0.12, 0.022));
    for (let ring = 1; ring <= 7; ring++) {
        for (let i = 0; i < count; i++) {
            const gap = (i === torn || (i + 1) % count === torn) && ring > 3;
            if (gap || rand() < 0.07) continue;
            const t = (ring / 7.6) * between(rand, 0.97, 1.03);
            thread(along(i, t), along(i + 1, t), 0.05 + 0.035 * ring * rand(), 0.014);
        }
    }
    // Loose ends, hanging from the edge of the hole.
    for (let i = 0; i < 4; i++) {
        const from = along(torn + (i % 3) - 1, between(rand, 0.35, 0.55));
        const to = from.clone().add(new THREE.Vector3(between(rand, -0.4, 0.4), -between(rand, 0.9, 2.4), between(rand, 0, 0.4)));
        thread(from, to, 0.2, 0.013);
    }
    const mesh = new THREE.Mesh(merged(threads), new THREE.MeshBasicMaterial({ color: 0xa9bccb, transparent: true, opacity: 0.5, depthWrite: false }));
    mesh.raycast = () => {};
    const group = new THREE.Group();
    group.add(mesh);
    return group;
}

/* ─────────────────────────────── Rocks ─────────────────────────────── */

/** Stalactites growing from a common root of rock, at y = 0. */
export function makeStalactite(seed: number): THREE.Group {
    const rand = rng(seed * 89 + 17);
    const parts: THREE.BufferGeometry[] = [];
    const count = 3 + Math.floor(rand() * 4), longest = between(rand, 8, 11);
    for (let i = 0; i < count; i++) {
        const length = i ? longest * between(rand, 0.35, 0.72) : longest;
        const r = 0.5 + length * 0.11, a = i * 2.4 + rand(), away = i ? between(rand, 1.1, 1.9) : 0;
        const g = turned([[0, -length], [r * 0.14, -length * 0.91], [r * 0.34, -length * 0.74], [r * 0.48, -length * 0.55], [r * 0.74, -length * 0.36], [r * 0.86, -length * 0.2], [r * 1.25, -length * 0.06], [r * 1.7, 0.7]], 7);
        const seedX = between(rand, -0.5, 0.5);
        eachCorner(g, (v) => {
            const wobble = between(rand, 0.84, 1.16);
            v.x = v.x * wobble + seedX * (v.y / length) ** 2;
            v.z *= wobble;
            v.y += v.y < -length * 0.95 ? 0 : between(rand, -0.04, 0.04) * length;
        });
        parts.push(hewn(g.translate(Math.cos(a) * away, 0, Math.sin(a) * away), STONE, rand, 0.3));
    }
    return stone(merged(parts));
}

/** A few boulders huddled together. */
export function makeBoulders(seed: number): THREE.Group {
    const rand = rng(seed * 61 + 29);
    const count = 3 + Math.floor(rand() * 3);
    let x = -2.9;
    const parts = Array.from({ length: count }, (_, i) => {
        const r = i === 1 ? between(rand, 1.9, 2.4) : between(rand, 0.7, 1.45);
        const g = new THREE.IcosahedronGeometry(1, 2);
        // Planes cut at random into a ball: broken stone rather than pebble.
        const cuts = Array.from({ length: 9 }, () => ({ n: new THREE.Vector3(rand() - 0.5, rand() - 0.35, rand() - 0.5).normalize(), d: between(rand, 0.62, 0.86) }));
        const size: Point = [r * between(rand, 1, 1.3), r * between(rand, 0.75, 1), r * between(rand, 0.9, 1.15)];
        eachCorner(g, (v) => {
            for (const { n, d } of cuts) v.addScaledVector(n, -Math.max(0, v.dot(n) - d));
            v.multiplyScalar(between(rand, 0.97, 1.03));
            v.set(v.x * size[0], Math.max(0, (v.y + 0.3) * size[1] * 1.25), v.z * size[2]);
        });
        x += i ? r * 0.9 : 0;
        g.translate(x, 0, between(rand, -0.7, 0.9) + (i === 1 ? -0.6 : 0.4));
        x += r * 0.95;
        return hewn(g, STONE, rand, 0.26);
    });
    return stone(merged(parts));
}
