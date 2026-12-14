import * as THREE from "three";
import { paper, paperMaterials, rollIn, sheet } from "./desk";
import { at, inked, merged, painted, toon, turned } from "./ink";

const LENGTH = 10, R = 1.3;

/** The CV the visitor carries: rolled up, tied, sealed. Stands upright on y = 0, the seal to the front. */
export function makeCarriedCv(): THREE.Group {
    const group = new THREE.Group();
    const spiral = rollIn(0, 0, 0, R, 3.1);
    spiral.push([0, 0, 0]);
    const { geometry } = sheet(spiral, LENGTH, 0.07, 5, 170, 0, 0.35);
    at(geometry, 0, -R, 0); // centred on its axis
    at(geometry, 0, LENGTH / 2, 0, 0, 0, Math.PI / 2); // then upright
    geometry.rotateY(2.2); // the loose edge shows on one side
    const plain = painted(256, 256, (ctx) => paper(ctx, 256, 256));
    group.add(inked(geometry, paperMaterials(plain).reverse().map((m, i) => (i ? toon(0xd3bd8b) : m))));

    const ribbon = toon(0x7c150e);
    const band = turned([[R + 0.02, -0.42], [R + 0.1, -0.42], [R + 0.1, 0.42], [R + 0.02, 0.42]], 28);
    const tails = [-1, 1].map((s) => {
        const shape = new THREE.Shape([[0, 0], [0.62, 0], [0.66, -2.1], [0.33, -1.75], [0, -2.3]].map(([x, y]) => new THREE.Vector2(x, y)));
        return at(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), -0.3 + s * 0.2, 5.1, R + 0.14, 0, s * 0.25, s * 0.28);
    });
    group.add(inked(merged([at(band, 0, 5.2, 0), ...tails]), ribbon, 2));

    // Wax: an uneven disc with a raised rim, and the A pressed into relief.
    const blob = (r: number, seed: number) => new THREE.Shape(Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2, k = r * (1 + 0.07 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 5 + seed * 2));
        return new THREE.Vector2(Math.cos(a) * k, Math.sin(a) * k);
    }));
    const wax = new THREE.ExtrudeGeometry(blob(0.98, 1), { depth: 0.16, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 2 });
    const rim = new THREE.TorusGeometry(0.7, 0.07, 6, 28);
    const letter = new THREE.Shape([[-0.42, -0.42], [-0.12, 0.46], [0.12, 0.46], [0.42, -0.42], [0.22, -0.42], [0.14, -0.16], [-0.14, -0.16], [-0.22, -0.42]].map(([x, y]) => new THREE.Vector2(x, y)));
    letter.holes.push(new THREE.Path([[-0.08, 0], [0.08, 0], [0, 0.27]].map(([x, y]) => new THREE.Vector2(x, y))));
    const a = new THREE.ExtrudeGeometry(letter, { depth: 0.1, bevelEnabled: false });
    const z = R + 0.16;
    const seal = new THREE.Group();
    seal.add(inked(wax, toon(0xa51d14)), inked(merged([at(rim, 0, 0, 0.26), at(a, 0, 0, 0.24)]), toon(0xc43a2c), 1.2));
    seal.position.set(0, 5.2, z);
    seal.rotation.z = 0.12;
    group.add(seal);
    return group;
}
