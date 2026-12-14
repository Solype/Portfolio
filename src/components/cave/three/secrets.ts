import * as THREE from "three";
import { at, clock, inked, merged, rod, toon, turned } from "./ink";

/*
 * Things left in the grotto by visitors from other worlds. Small, unlabelled, and never mentioned by the narrator
 * until someone touches them (see ../secrets.tsx for what they say).
 */

export type Secret = { object: THREE.Group; update(time: number): void; touch(): void };

/** Seconds since the last touch, on the shared clock; far in the past until there is one. */
function sinceTouch() {
    let when = -1e3;
    return { touch: () => void (when = clock.value), age: (time: number) => time - when };
}

/** Unlit and see-through, for light and smoke. Never in the way of a click. */
function glow(geometry: THREE.BufferGeometry, color: number, opacity: number): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    mesh.raycast = () => {};
    return mesh;
}

/** Something this small needs a generous target. */
function target(radius: number, y: number): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    mesh.position.y = y;
    return mesh;
}

/** A plain gold ring, lost in the dark, leaning on a pebble. It catches the light now and then. */
export function makeRing(): Secret {
    const object = new THREE.Group();
    const ring = inked(new THREE.TorusGeometry(0.46, 0.11, 10, 36), toon(0xe8b23a, { emissive: 0x5a3606 }), 2);
    ring.position.set(0, 0.5, 0.1);
    ring.rotation.set(-0.45, 0.35, 0);
    const pebble = inked(at(new THREE.IcosahedronGeometry(0.5, 1), 0.1, 0.2, -0.45), toon(0x5f6f7e), 2);
    const star = glow(merged([0, 1].map((i) => at(new THREE.CircleGeometry(0.5, 4).scale(i ? 0.14 : 1, i ? 1 : 0.14, 1), 0, 0, 0))), 0xfff0b8, 0);
    star.position.set(0.3, 0.88, 0.35);
    object.add(ring, pebble, star, target(1.1, 0.5));
    const { touch, age } = sinceTouch();
    return {
        object,
        touch,
        update(time) {
            const wink = Math.max(0, 1 - Math.abs((time % 5) - 1) / 0.45, 1 - age(time) / 1.2);
            star.material.opacity = Math.min(1, wink);
            star.scale.setScalar(0.4 + wink * 1.3);
            star.rotation.z = time * 0.4;
        },
    };
}

/** A blue crystal held in the air by golden arms. It feels like there should be more of them. */
export function makePylon(): Secret {
    const object = new THREE.Group(), floating = new THREE.Group();
    const crystal = inked(new THREE.OctahedronGeometry(1, 0).scale(1.05, 2.7, 1.05), toon(0x4fb4ff, { emissive: 0x1a5fae }), 2.4);
    const arms: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        arms.push(rod([[c * 0.7, 2.1, s * 0.7], [c * 1.75, 1.2, s * 1.75], [c * 1.95, 0, s * 1.95], [c * 1.75, -1.2, s * 1.75], [c * 0.7, -2.1, s * 0.7]], 0.17, 20, 6));
    }
    arms.push(at(new THREE.TorusGeometry(1.95, 0.13, 6, 36), 0, 0, 0, Math.PI / 2));
    const cage = inked(merged(arms), toon(0xc9962f, { emissive: 0x3a2606 }), 2.4);
    floating.add(crystal, cage);
    const halo = glow(new THREE.SphereGeometry(3.4, 20, 14), 0x2f7fd0, 0.16);
    const field = glow(new THREE.RingGeometry(0.94, 1, 48), 0x7fd0ff, 0);
    field.rotation.x = -Math.PI / 2;
    field.position.y = 0.4;
    object.add(floating, halo, field, target(3, 4.4));
    const { touch, age } = sinceTouch();
    return {
        object,
        touch,
        update(time) {
            const t = age(time), flare = Math.max(0, 1 - t / 1.6);
            floating.position.y = halo.position.y = 4.4 + Math.sin(time * 0.9) * 0.25;
            crystal.rotation.y = time * 0.5;
            cage.rotation.y = -time * 0.25;
            halo.material.opacity = 0.14 + 0.04 * Math.sin(time * 2) + 0.45 * flare;
            field.scale.setScalar(2 + Math.min(t, 1.6) * 7);
            field.material.opacity = flare * 0.9;
        },
    };
}

/** A mushroom that grows a little too neatly where one would walk. Do not step on it. */
export function makeShroom(): Secret {
    const object = new THREE.Group(), plant = new THREE.Group();
    const stem = turned([[0, 0], [0.42, 0], [0.34, 0.25], [0.27, 0.8], [0.36, 1.25], [0, 1.3]], 14);
    const cap = turned([[0, 1.02], [0.5, 1.06], [1.12, 0.95], [1.2, 1.12], [1.02, 1.6], [0.6, 1.98], [0, 2.12]], 20);
    const spots = [[0, 0.35], [1.4, 0.75], [2.7, 0.55], [3.9, 0.8], [5.1, 0.5]].map(([a, k]) => {
        const r = 0.25 + k * 0.85, y = 2.12 - k * k * 0.95;
        return at(new THREE.SphereGeometry(0.2, 10, 8).scale(1, 0.55, 1), Math.sin(a) * r, y, Math.cos(a) * r, Math.cos(a) * k, 0, -Math.sin(a) * k);
    });
    plant.add(inked(stem, toon(0xb9ad8c), 2), inked(cap, toon(0x6b3a86), 2.4), inked(merged(spots), toon(0xa6d84a, { emissive: 0x2c4208 }), 1.4));
    const puffs = Array.from({ length: 12 }, (_, i) => {
        const puff = glow(new THREE.IcosahedronGeometry(0.75, 1), i % 3 ? 0x5f9a2a : 0x7d3f9a, 0);
        puff.userData.way = new THREE.Vector3(Math.sin(i * 2.4) * (1 + (i % 3) * 0.6), 0.9 + (i % 4) * 0.7, Math.cos(i * 2.4) * (1 + (i % 2) * 0.7));
        object.add(puff);
        return puff;
    });
    object.add(plant, target(1.5, 1));
    const { touch, age } = sinceTouch();
    return {
        object,
        touch,
        update(time) {
            const t = age(time);
            // Gone in a puff, then back, as if nothing had happened.
            const size = t < 0.1 ? 1 + t * 4 : t < 4 ? 0.001 : Math.min(1, (t - 4) / 1.2);
            plant.scale.set(size, size * (1 + Math.sin(time * 1.7) * 0.02), size);
            const out = 1 - Math.exp(-t * 2.2), fade = Math.max(0, 1 - t / 2.6);
            for (const puff of puffs) {
                puff.position.copy(puff.userData.way as THREE.Vector3).multiplyScalar(out * 1.5);
                puff.scale.setScalar(0.5 + out * 1.6);
                puff.material.opacity = fade * 0.55;
            }
        },
    };
}
