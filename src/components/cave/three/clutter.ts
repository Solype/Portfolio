import * as THREE from "three";
import { rng, rock } from "../texture";
import { at, flame, inked, merged, rod, tiled, toon, turned } from "./ink";

const IRON = 0x5a5552;
const WAX = 0xc8b489;

/** A candle from y = 0 to `height`, with wax run down its sides, and its flame. Shared with the desk. */
export function waxCandle(height: number, radius: number, seed: number): { wax: THREE.BufferGeometry; fire: THREE.Mesh } {
    const rand = rng(seed);
    const parts: THREE.BufferGeometry[] = [turned([[0, 0], [radius * 1.08, 0], [radius, height * 0.5], [radius * 0.94, height], [radius * 0.6, height - 0.04], [0, height - 0.08]], 12)];
    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + rand(), length = height * (0.25 + rand() * 0.45);
        const drip = new THREE.CapsuleGeometry(radius * 0.24, length, 2, 6);
        parts.push(at(drip, Math.cos(a) * radius * 0.9, height - length / 2 - radius * 0.1, Math.sin(a) * radius * 0.9));
    }
    parts.push(at(turned([[0, 0], [radius * 1.45, 0], [radius * 1.5, radius * 0.15], [radius * 1.05, radius * 0.4]], 12), 0, 0, 0));
    const fire = flame(radius * 3.6);
    fire.position.y = height - 0.04;
    return { wax: merged(parts), fire };
}

/** Standing iron candelabrum: one candle in the middle, four around it on curved arms. */
export function makeCandelabrum(): THREE.Group {
    const group = new THREE.Group();
    const iron: THREE.BufferGeometry[] = [
        turned([[0, 0.9], [0.3, 1], [0.42, 1.5], [0.22, 2], [0.2, 4.6], [0.5, 4.9], [0.5, 5.2], [0.2, 5.5], [0.19, 8], [0.62, 8.5], [0.62, 8.9], [0.2, 9.4], [0.2, 12.6], [0.34, 12.8]], 14),
    ];
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 2, [c, s] = [Math.cos(a), Math.sin(a)];
        iron.push(rod([[0, 1.5, 0], [c * 0.9, 1.5, s * 0.9], [c * 1.9, 0.75, s * 1.9], [c * 2.6, 0.2, s * 2.6], [c * 3, 0.36, s * 3]], 0.19, 14, 7));
    }
    const wax: THREE.BufferGeometry[] = [];
    const seat = (x: number, y: number, z: number, seed: number) => {
        iron.push(at(turned([[0, 0], [0.2, 0], [0.3, 0.18], [0.85, 0.42], [0.9, 0.58], [0.5, 0.5], [0.46, 0.85], [0.36, 0.85], [0.34, 0.5]], 14), x, y, z));
        const height = 1.7 + rng(seed)() * 0.6;
        const candle = waxCandle(height, 0.3, seed);
        wax.push(at(candle.wax, x, y + 0.5, z));
        candle.fire.position.set(x, y + 0.46 + height, z);
        group.add(candle.fire);
    };
    seat(0, 12.7, 0, 3);
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.42, [c, s] = [Math.cos(a), Math.sin(a)];
        iron.push(rod([[0, 8.7, 0], [c * 1.5, 7.9, s * 1.5], [c * 3.1, 8.5, s * 3.1], [c * 3.6, 10, s * 3.6], [c * 3.5, 11.2, s * 3.5]], 0.17, 18, 7));
        iron.push(rod([[c * 2.3, 7.95, s * 2.3], [c * 2.1, 9, s * 2.1], [c * 1.4, 9.3, s * 1.4], [c * 1.25, 8.8, s * 1.25], [c * 1.6, 8.7, s * 1.6]], 0.1, 14, 5)); // scroll under the arm
        seat(c * 3.5, 11.1, s * 3.5, 11 + i);
    }
    group.add(inked(merged(iron), toon(IRON)), inked(merged(wax), toon(WAX), 2));
    return group;
}

/** A few stones fallen from the wall. */
export function makeRubble(seed: number): THREE.Group {
    const group = new THREE.Group();
    const rand = rng(seed * 101 + 7);
    const stones: THREE.BufferGeometry[] = [];
    const count = 3 + (seed % 2);
    for (let i = 0; i < count; i++) {
        const size = [1.5, 0.95, 0.65, 0.5][i] * (0.85 + rand() * 0.3);
        const stone = new THREE.IcosahedronGeometry(1, 1);
        const p = stone.attributes.position as THREE.BufferAttribute;
        const cuts = Array.from({ length: 6 }, () => new THREE.Vector3(rand() - 0.5, rand() - 0.3, rand() - 0.5).normalize());
        const v = new THREE.Vector3();
        for (let k = 0; k < p.count; k++) {
            v.fromBufferAttribute(p, k);
            for (const n of cuts) {
                const over = v.dot(n) - 0.68; // flat faces, as if split
                if (over > 0) v.addScaledVector(n, -over);
            }
            p.setXYZ(k, v.x * size * 1.15, Math.max(v.y * size * 0.85, -size * 0.45), v.z * size);
        }
        const a = rand() * 6.28 + i * 2.2, r = i ? 1.45 + rand() * 0.7 : 0;
        at(stone, Math.cos(a) * r, size * 0.44, Math.sin(a) * r * 0.8, 0, rand() * 6);
        stone.computeVertexNormals();
        const uv = stone.attributes.uv as THREE.BufferAttribute;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (p.getX(k) + p.getZ(k)) / 5, (p.getY(k) + p.getZ(k) * 0.5) / 5);
        stones.push(stone);
    }
    group.add(inked(merged(stones), toon(0xffffff, { map: tiled(rock([112, 98, 84], 37, 2)) })));
    return group;
}
