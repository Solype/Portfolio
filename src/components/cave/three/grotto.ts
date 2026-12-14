import * as THREE from "three";
import { rng, rock } from "../texture";
import { clock, painted, tiled, toon } from "./ink";

/*
 * The grotto: a wide chamber that narrows into a tunnel, bends and is lost in blue fog. No straight line:
 * walls, vault and floor are one noisy skin, pinched here and there into ribs of rock that give the depth.
 */

/** Colour of the far air: fog, background, and the haze drifting in the tunnel. */
export const AIR = 0x1d3040;
/** Where the shaft of cold light comes down. */
export const SHAFT = { x: 17, z: -9 };

/* Smooth 3D value noise in [-1, 1]. */
const lattice = (() => {
    const rand = rng(4);
    return Float32Array.from({ length: 4096 }, () => rand() * 2 - 1);
})();
const cell = (x: number, y: number, z: number) => lattice[(x * 73 + y * 179 + z * 283) & 4095];
function noise(x: number, y: number, z: number) {
    const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    const f = [x - ix, y - iy, z - iz].map((v) => v * v * (3 - 2 * v));
    const mix = THREE.MathUtils.lerp;
    const row = (dy: number, dz: number) => mix(cell(ix, iy + dy, iz + dz), cell(ix + 1, iy + dy, iz + dz), f[0]);
    return mix(mix(row(0, 0), row(1, 0), f[1]), mix(row(0, 1), row(1, 1), f[1]), f[2]);
}
const rough = (x: number, y: number, z: number) => noise(x, y, z) + noise(x * 2.1 + 9, y * 2.1, z * 2.1) * 0.5 + noise(x * 4.3, y * 4.3 + 5, z * 4.3) * 0.25;

const FRONT = 34, END = -112;
/** Ribs of rock across the tunnel: depth, how far they come in, thickness. */
const RIBS = [[6, 4.5, 4], [-17, 5, 3.6], [-34, 4, 3], [-50, 3.4, 3], [-68, 3, 3]];

const smooth = THREE.MathUtils.smoothstep;
/** The middle of the passage, its half width and its height, at a given depth. */
function section(z: number) {
    const into = 1 - smooth(z, -36, 4); // 0 in the chamber, 1 in the tunnel
    const pinch = RIBS.reduce((sum, [at, deep, thick]) => sum + deep * Math.exp(-(((z - at) / thick) ** 2)), 0);
    return {
        x: into * 8 + (1 - smooth(z, -105, -50)) * 13,
        w: THREE.MathUtils.lerp(36, 15.5, into) - pinch,
        h: THREE.MathUtils.lerp(36, 25, into) - pinch * 0.8,
    };
}

export function floorHeight(x: number, z: number) {
    const { x: cx, w } = section(z);
    const side = Math.abs(x - cx) / w;
    const stage = smooth(Math.max(Math.abs(x) - 22, -z - 8, z - 14), 0, 8); // level where the objects stand
    return (rough(x * 0.16, 3, z * 0.16) * 0.7 + 0.2) * stage + smooth(side, 0.72, 1.15) * 5;
}

/** Rows of points joined into a skin. `uv` in units, so that the rock keeps its scale. */
function skin(columns: number, rows: number, point: (u: number, v: number) => THREE.Vector3, flip: boolean, scale: number) {
    const position: number[] = [], uv: number[] = [], index: number[] = [];
    const before: THREE.Vector3[] = [];
    const along = new Float32Array(columns + 1);
    for (let j = 0; j <= rows; j++) {
        let across = 0;
        let previous: THREE.Vector3 | null = null;
        for (let i = 0; i <= columns; i++) {
            const p = point(i / columns, j / rows);
            if (previous) across += p.distanceTo(previous);
            if (j) along[i] += p.distanceTo(before[i]);
            position.push(p.x, p.y, p.z);
            uv.push(across / scale, along[i] / scale);
            previous = before[i] = p;
            if (i < columns && j < rows) {
                const a = j * (columns + 1) + i, b = a + 1, c = a + columns + 1, d = c + 1;
                index.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
            }
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
}

const depth = (v: number) => THREE.MathUtils.lerp(FRONT, END, v);

function walls() {
    return skin(
        96,
        150,
        (u, v) => {
            const z = depth(v), { x, w, h } = section(z);
            const a = Math.PI * (1 - u);
            const c = Math.cos(a), s = Math.sin(a);
            // Fuller than an ellipse at the hips, pointed at the vault.
            const px = Math.sign(c) * Math.abs(c) ** 0.75 * w, py = s ** 0.85 * h;
            const bump = rough(px * 0.085, py * 0.085, z * 0.085) * 4.2 + Math.abs(noise(px * 0.2, py * 0.07, z * 0.22)) * 2.2;
            const k = 1 - bump / Math.hypot(w, h) * 1.25;
            return new THREE.Vector3(x + px * k, py * k - 1.5, z);
        },
        false,
        15,
    );
}

function ground() {
    return skin(
        90,
        120,
        (u, v) => {
            const z = depth(v), { x, w } = section(z);
            const px = x + (u * 2 - 1) * w * 1.15;
            return new THREE.Vector3(px, floorHeight(px, z), z);
        },
        true,
        13,
    );
}

/** Cracked slabs of the floor. */
function slabs(): THREE.Texture {
    return painted(1024, 1024, (ctx) => {
        const rand = rng(77), n = 9, size = 1024;
        const seeds = Array.from({ length: n * n }, (_, i) => [((i % n) + 0.15 + rand() * 0.7) * (size / n), (Math.floor(i / n) + 0.15 + rand() * 0.7) * (size / n), rand()]);
        const img = ctx.createImageData(size, size);
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const wx = x + noise(x / 60, y / 60, 1) * 14, wy = y + noise(x / 60, y / 60, 7) * 14;
                let a = 1e9, b = 1e9, tone = 0, sx = 0, sy = 0;
                const gx = Math.floor((x / size) * n), gy = Math.floor((y / size) * n);
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        const s = seeds[((gy + dy + n) % n) * n + ((gx + dx + n) % n)];
                        const px = s[0] + Math.floor((gx + dx) / n) * size, py = s[1] + Math.floor((gy + dy) / n) * size;
                        const d = Math.hypot(wx - px, wy - py);
                        if (d < a) [b, a, tone, sx, sy] = [a, d, s[2], wx - px, wy - py];
                        else if (d < b) b = d;
                    }
                }
                const gap = b - a;
                const lit = -sx - sy > 28 ? 1.14 : sx + sy > 40 ? 0.74 : 1;
                const k = gap < 5 + tone * 4 ? 0.07 : (0.78 + tone * 0.3) * lit * (noise(x / 9, y / 9, 3) > 0.62 ? 0.82 : 1);
                img.data.set([176 * k, 190 * k, 202 * k, 255], (y * size + x) * 4);
            }
        }
        ctx.putImageData(img, 0, 0);
    }, true);
}

/** Drifting banks of haze, and the beam of the shaft, both lit from within. */
const AIR_VERTEX = `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const AIR_NOISE = `
    uniform float uTime;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n2(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float cloud(vec2 p) { return n2(p) * 0.55 + n2(p * 2.1 + 4.0) * 0.3 + n2(p * 4.3) * 0.15; }`;

function haze(x: number, y: number, z: number, w: number, h: number, strength: number, color: number): THREE.Mesh {
    const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: clock, uColor: { value: new THREE.Color(color) }, uStrength: { value: strength }, uSeed: { value: z } },
        vertexShader: AIR_VERTEX,
        fragmentShader: `${AIR_NOISE}
            uniform vec3 uColor;
            uniform float uStrength, uSeed;
            void main() {
                float c = cloud(vUv * vec2(5.0, 2.5) + vec2(uTime * 0.035 + uSeed, uTime * 0.012));
                vec2 edge = smoothstep(0.0, 0.3, vUv) * smoothstep(0.0, 0.45, 1.0 - vUv);
                gl_FragColor = vec4(uColor, smoothstep(0.25, 0.8, c) * edge.x * edge.y * uStrength);
                #include <colorspace_fragment>
            }`,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.raycast = () => {};
    return mesh;
}

function beam(): THREE.Group {
    const group = new THREE.Group();
    const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: clock },
        vertexShader: `
            varying vec2 vUv;
            varying float vFacing;
            void main() {
                vUv = uv;
                vec4 view = modelViewMatrix * vec4(position, 1.0);
                vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-view.xyz)));
                gl_Position = projectionMatrix * view;
            }`,
        fragmentShader: `${AIR_NOISE}
            varying float vFacing;
            void main() {
                float dust = cloud(vec2(vUv.x * 14.0, vUv.y * 1.6 + uTime * 0.02));
                float a = smoothstep(0.05, 0.95, vFacing) * (0.05 + 0.11 * vUv.y) * (0.55 + 0.75 * dust) * smoothstep(0.0, 0.12, vUv.y);
                gl_FragColor = vec4(vec3(0.5, 0.7, 0.92) * a, 1.0);
                #include <colorspace_fragment>
            }`,
    });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 8, 36, 40, 1, true), material);
    cone.position.set(2.4, 17.6, -1.5);
    cone.rotation.z = -0.14;
    const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(26, 19),
        new THREE.MeshBasicMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            map: painted(256, 256, (ctx) => {
                for (const [r, a] of [[126, 0.08], [98, 0.09], [66, 0.12], [34, 0.12]]) {
                    ctx.fillStyle = `rgba(110,165,215,${a})`;
                    ctx.beginPath();
                    for (let k = 0; k <= 40; k++) {
                        const t = (k / 40) * Math.PI * 2, rr = r * (0.9 + 0.1 * noise(Math.cos(t) * 2 + r, Math.sin(t) * 2, 2));
                        ctx.lineTo(128 + Math.cos(t) * rr, 128 + Math.sin(t) * rr);
                    }
                    ctx.fill();
                }
            }),
        }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.12;
    group.add(cone, pool);
    group.traverse((o) => (o.raycast = () => {}));
    group.position.set(SHAFT.x, 0, SHAFT.z);
    return group;
}

export function makeGrotto(): THREE.Group {
    const group = new THREE.Group();
    const stone = new THREE.Mesh(walls(), toon(0x5f7082, { map: tiled(rock([190, 196, 204], 7, 4)), side: THREE.DoubleSide }));
    const floor = new THREE.Mesh(ground(), toon(0x76889a, { map: slabs() }));
    stone.receiveShadow = floor.receiveShadow = true;
    group.add(stone, floor, beam());
    group.add(haze(8, 7, -26, 60, 22, 0.4, 0x35526a), haze(9, 8, -44, 60, 30, 0.65, 0x4a6d86), haze(12, 10, -64, 70, 40, 0.95, 0x6a91aa), haze(0, 2.5, -9, 80, 9, 0.3, 0x3d5c73));
    // Daylight, somewhere past the bend. The tunnel is the way out.
    const way = new THREE.Mesh(new THREE.PlaneGeometry(17, 15), new THREE.MeshBasicMaterial({ visible: false }));
    way.position.set(8, 8, -30);
    way.userData.pick = "hole";
    group.add(way);
    return group;
}
