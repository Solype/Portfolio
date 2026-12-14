import { fetchSimpleIcons } from "react-icon-cloud";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { slugs2 as skills } from "@/components/about/CloudTech";
import { at, clock, inked, merged, painted, rod, toon, turned } from "./ink";

const R = 2.25; // of the glass
const Y = 3.05; // of its centre
const ORBIT = 1.55;
const LOGO = 0.72;
const TEXT = 1.8; // radius of the disc the words are written on
const RING = 2.04; // where the other logos drift while a skill is read
const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Skill = (typeof skills)[string];

const GLASS = `
    varying vec3 vN, vV;
    void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal;
        vV = -view.xyz;
        gl_Position = projectionMatrix * view;
    }`;

/** A logo as a solid, centred, facing +z, about LOGO units wide. */
function extrude(path: string): THREE.BufferGeometry {
    const { paths } = new SVGLoader().parse(`<svg viewBox="0 0 24 24"><path d="${path}"/></svg>`);
    const shapes = paths.flatMap((p) => SVGLoader.createShapes(p));
    const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 4, bevelEnabled: false, curveSegments: 2 });
    geometry.translate(-12, -12, -2);
    // SVG has y down: a half turn keeps the faces the right way round, a mirror would not.
    geometry.rotateX(Math.PI);
    return geometry.scale(LOGO / 24, LOGO / 24, LOGO / 24);
}

/** Brand colour, lifted until it can be read against the violet. */
function legible(hex: string): THREE.Color {
    const color = new THREE.Color(`#${hex.replace("#", "")}`);
    const hsl = { h: 0, s: 0, l: 0 };
    color.getHSL(hsl, THREE.SRGBColorSpace);
    const luminance = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
    if (luminance < 0.2) color.setHSL(hsl.h, Math.min(hsl.s, 0.85), hsl.s < 0.15 ? 0.82 : Math.max(hsl.l, 0.64), THREE.SRGBColorSpace);
    return color;
}

/** Offline, a skill is a small slab with its name engraved on both faces. */
function tablet(name: string): { geometry: THREE.BufferGeometry; material: THREE.MeshToonMaterial } {
    const map = painted(256, 112, (ctx) => {
        ctx.fillStyle = "#b7a688";
        ctx.fillRect(0, 0, 256, 112);
        ctx.strokeStyle = ctx.fillStyle = "#24160c";
        ctx.lineWidth = 5;
        ctx.strokeRect(12, 12, 232, 88);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let size = 52; size > 20; size -= 2) {
            ctx.font = `700 ${size}px Cinzel`;
            if (ctx.measureText(name).width < 212) break;
        }
        ctx.fillText(name, 128, 59);
    });
    const geometry = new THREE.BoxGeometry(LOGO * 1.25, LOGO * 0.55, 0.12);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < 16; i++) uv.setXY(i, 0.02, 0.5); // the edges are bare stone
    geometry.clearGroups();
    return { geometry, material: toon(0xffffff, { map, emissive: 0x2a2030 }) };
}

/**
 * Writes a skill in a disc: every line is as wide as the circle allows at its height, at the largest size that fits.
 * Long texts leave less room to the logo: the result says whether they did.
 */
function write(ctx: CanvasRenderingContext2D, skill: Skill): boolean {
    const half = ctx.canvas.width / 2, unit = half / TEXT;
    ctx.clearRect(0, 0, half * 2, half * 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const radius = half * 0.98;
    const chord = (top: number, bottom: number) => 2 * Math.sqrt(Math.max(0, radius ** 2 - Math.max(Math.abs(top - half), Math.abs(bottom - half)) ** 2));
    const level = 0.19 * unit;
    let top = half - 0.98 * unit, name = 0.46 * unit; // under the logo

    const layout = (size: number): { text: string; y: number }[] | null => {
        ctx.font = `${size}px "IM Fell English"`;
        const lines: { text: string; y: number }[] = [];
        const step = size * 1.05;
        let y = top + name + level * 1.35;
        for (const paragraph of [String(skill.description), ...skill.uses.map((u) => `• ${u}`)]) {
            let line = "";
            for (const word of paragraph.split(" ")) {
                const longer = line ? `${line} ${word}` : word;
                if (line && ctx.measureText(longer).width > chord(y, y + step)) {
                    lines.push({ text: line, y: y + size * 0.82 });
                    y += step;
                    line = word;
                } else line = longer;
            }
            if (ctx.measureText(line).width > chord(y, y + step)) return null;
            lines.push({ text: line, y: y + size * 0.82 });
            y += step + size * 0.2;
        }
        return lines;
    };
    let size = 0.25 * unit;
    let lines = layout(size);
    const shrink = (least: number) => {
        while (!lines && size > least * unit) lines = layout((size -= 0.003 * unit));
    };
    shrink(0.2);
    const long = !lines;
    if (long) {
        size = 0.22 * unit;
        top = half - 1.24 * unit;
        name = 0.4 * unit;
        shrink(0.1);
    }

    ctx.shadowColor = "#a05cff";
    ctx.shadowBlur = 0.07 * unit;
    ctx.fillStyle = "#f6ecff";
    ctx.font = `600 ${name}px "Grenze Gotisch"`;
    ctx.fillText(skill.title, half, top + name * 0.8);
    ctx.font = `${size}px "IM Fell English"`;
    for (const { text, y } of lines ?? []) ctx.fillText(text, half, y);
    ctx.fillStyle = ctx.strokeStyle = "#e6b95f";
    ctx.font = `700 ${level}px Cinzel`;
    const label = skill.level.toUpperCase(), y = top + name + level * 0.85;
    ctx.fillText(label, half, y);
    const gap = ctx.measureText(label).width / 2 + level * 0.5;
    ctx.lineWidth = level * 0.1;
    for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(half + side * gap, y - level * 0.34);
        ctx.lineTo(half + side * (gap + level * 2), y - level * 0.34);
        ctx.stroke();
    }
    return long;
}

/** The vision: violet mist filling the glass, and the words forming in it. */
function makeVision() {
    const texture = painted(1024, 1024, () => {});
    texture.colorSpace = THREE.NoColorSpace; // the shader writes screen colours directly
    const ctx = (texture.image as HTMLCanvasElement).getContext("2d")!;
    const uniforms = { uTime: clock, uText: { value: texture }, uMist: { value: 0 }, uWords: { value: 0 } };
    const mesh = new THREE.Mesh(
        new THREE.CircleGeometry(TEXT, 48),
        new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms,
            vertexShader: `
                varying vec2 vUv;
                void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            fragmentShader: `
                uniform float uTime, uMist, uWords;
                uniform sampler2D uText;
                varying vec2 vUv;
                float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
                float soft(vec2 p) {
                    vec2 i = floor(p), f = fract(p);
                    f = f * f * (3.0 - 2.0 * f);
                    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
                }
                void main() {
                    vec2 p = vUv - 0.5;
                    float r = length(p) * 2.0;
                    float a = uTime * 0.12 + r * 1.4;
                    vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
                    float m = soft(q * 6.0 + 3.0) * 0.65 + soft(q * 13.0) * 0.35;
                    vec3 c = m > 0.66 ? vec3(0.2, 0.1, 0.32) : m > 0.46 ? vec3(0.15, 0.07, 0.25) : vec3(0.11, 0.045, 0.19);
                    float mist = uMist * 0.94 * smoothstep(1.0, 0.86, r + (m - 0.5) * 0.12 + (1.0 - uMist) * 0.8);
                    // The words bead out of the mist rather than fade in.
                    vec4 t = texture2D(uText, vUv);
                    float words = t.a * smoothstep(0.0, 0.35, uWords * 1.35 - soft(vUv * 26.0));
                    gl_FragColor = vec4(mix(c, t.rgb, words), max(mist, words));
                }`,
        }),
    );
    mesh.position.z = 0.5;
    mesh.renderOrder = 1; // before the glass
    mesh.visible = false;
    mesh.userData.pick = "skill:";
    return {
        mesh,
        uniforms,
        write(skill: Skill): boolean {
            texture.needsUpdate = true;
            return write(ctx, skill);
        },
    };
}

type Logo = {
    skill: Skill;
    mesh: THREE.Mesh;
    home: THREE.Vector3;
    facing: THREE.Quaternion;
    material: THREE.MeshToonMaterial;
    color: THREE.Color;
    emissive: THREE.Color;
    chosen: number;
};

/**
 * The crystal ball, every skill turning inside it. A logo's `userData.pick` is `skill:<title>`; once a skill is
 * shown, the words in the glass answer `skill:`, with no title. `update` needs the camera to keep them facing it.
 */
export function makeBall(): { object: THREE.Group; update(time: number, camera?: THREE.Camera): void; focus(on: boolean): void; show(title: string | null): void } {
    const object = new THREE.Group();
    const near = { value: 0 }, shown = { value: 0 };
    let wanted = 0;

    // Stand: a brass foot, a collar, and four claws closing on the glass.
    const brass: THREE.BufferGeometry[] = [turned([[0, 0], [1.5, 0], [1.6, 0.18], [1.35, 0.36], [0.75, 0.5], [0.62, 0.72], [0.95, 0.82], [1, 0.95], [0.85, 0.9], [0.5, 0.76], [0, 0.72]], 28)];
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const on = (angle: number, r: number): [number, number, number] => [Math.cos(a) * Math.sin(angle) * r, Y - Math.cos(angle) * r, Math.sin(a) * Math.sin(angle) * r];
        const claw = rod([[Math.cos(a) * 0.7, 0.66, Math.sin(a) * 0.7], on(0.5, R + 0.22), on(0.8, R + 0.24), on(1.08, R + 0.21), on(1.2, R + 0.13)], 0.17, 16, 7);
        // Tapers to a point.
        const p = claw.attributes.position as THREE.BufferAttribute, uv = claw.attributes.uv;
        const tip = new THREE.Vector3(...on(1.22, R + 0.06)), v = new THREE.Vector3();
        for (let k = 0; k < p.count; k++) {
            v.fromBufferAttribute(p, k).lerp(tip, THREE.MathUtils.smoothstep(uv.getX(k), 0.72, 1));
            p.setXYZ(k, v.x, v.y, v.z);
        }
        brass.push(claw, at(new THREE.SphereGeometry(0.24, 10, 8), ...on(0.52, R + 0.28)));
    }
    const stand = inked(merged(brass), toon(0xa5813f));
    object.add(stand);

    // The far side of the glass: opaque, so the hall never shows through.
    const sphere = new THREE.SphereGeometry(R, 40, 26);
    const back = new THREE.Mesh(
        sphere,
        new THREE.ShaderMaterial({
            side: THREE.BackSide,
            vertexShader: GLASS,
            fragmentShader: `
                varying vec3 vN, vV;
                void main() {
                    float f = -dot(normalize(vN), normalize(vV));
                    vec3 c = f > 0.86 ? vec3(0.27, 0.15, 0.39) : f > 0.62 ? vec3(0.19, 0.1, 0.29) : vec3(0.11, 0.05, 0.18);
                    gl_FragColor = vec4(c, 1.0);
                }`,
        }),
    );
    const front = new THREE.Mesh(
        sphere,
        new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { uNear: near, uShown: shown },
            vertexShader: GLASS,
            fragmentShader: `
                uniform float uNear, uShown;
                varying vec3 vN, vV;
                void main() {
                    vec3 n = normalize(vN), v = normalize(vV);
                    float f = dot(n, v);
                    vec4 c = f > 0.8 ? vec4(0.5, 0.3, 0.72, 0.1) : f > 0.56 ? vec4(0.38, 0.2, 0.58, 0.24) : f > 0.34 ? vec4(0.22, 0.1, 0.36, 0.5) : vec4(0.12, 0.05, 0.2, 0.8);
                    c.a *= 1.0 - 0.45 * uNear;
                    if (f < 0.2) c = vec4(0.024, 0.016, 0.012, 1.0);
                    // Hard highlights: a window of light, and its small echo opposite.
                    vec2 p = mat2(0.74, 0.67, -0.67, 0.74) * (n.xy - vec2(-0.48, 0.55));
                    if (dot(p * vec2(6.6, 3.1), p * vec2(6.6, 3.1)) < 1.0) c = vec4(0.86, 0.8, 0.95, 0.62 - 0.4 * uShown);
                    vec2 q = mat2(0.74, 0.67, -0.67, 0.74) * (n.xy - vec2(0.55, -0.52));
                    if (dot(q * vec2(14.0, 6.5), q * vec2(14.0, 6.5)) < 1.0) c = vec4(0.8, 0.7, 0.92, 0.4 - 0.28 * uShown);
                    gl_FragColor = c;
                }`,
        }),
    );
    front.renderOrder = 2;
    front.raycast = () => {}; // clicks go through the glass, to the skills
    for (const m of [back, front]) {
        m.position.y = Y;
        object.add(m);
    }

    const center = new THREE.Vector3(0, Y, 0);
    const vision = makeVision();
    const facing = new THREE.Group(); // always turned to the visitor, whatever the way the ball is held
    facing.position.copy(center);
    facing.add(vision.mesh);
    object.add(facing);

    const logos: Logo[] = [];
    const fill = (icons: Record<string, { path: string; hex: string }>) => {
        const all = Object.values(skills);
        all.forEach((skill, i) => {
            const icon = icons[skill.image];
            let mesh: THREE.Mesh;
            let material: THREE.MeshToonMaterial;
            if (icon) {
                const color = legible(icon.hex);
                material = toon(color, { emissive: color.clone().multiplyScalar(0.35) });
                mesh = inked(extrude(icon.path), material, 1.4);
            } else {
                const slab = tablet(skill.title);
                material = slab.material;
                mesh = inked(slab.geometry, material, 1.4);
            }
            mesh.castShadow = mesh.receiveShadow = false;
            // Evenly over the sphere, facing out.
            const y = 1 - (2 * (i + 0.5)) / all.length, a = i * Math.PI * (3 - Math.sqrt(5)), r = Math.sqrt(1 - y * y);
            const home = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(ORBIT);
            mesh.lookAt(home);
            object.add(mesh);
            logos.push({ skill, mesh, home, facing: mesh.quaternion.clone(), material, color: material.color.clone(), emissive: material.emissive.clone(), chosen: 0 });
        });
    };
    fetchSimpleIcons({ slugs: Object.values(skills).map((s) => s.image) })
        .then(({ simpleIcons }) => fill(simpleIcons))
        .catch(() => fill({}));

    let current: Skill | null = null; // what the visitor asked for
    let written: Skill | null = null; // what the glass says
    let tight = false; // a long text, under a smaller logo
    let last = 0;
    const dark = new THREE.Color(0x34214a), black = new THREE.Color(0);
    const eye = new THREE.Vector3(), up = new THREE.Vector3(), spot = new THREE.Vector3(), top = new THREE.Vector3(0, 1.4, 0.85);
    const turn = new THREE.Quaternion(), held = new THREE.Quaternion(), look = new THREE.Matrix4();
    const ease = (t: number) => t * t * (3 - 2 * t);

    return {
        object,
        update(time, camera) {
            const dt = THREE.MathUtils.clamp(time - last, 0, 0.05);
            last = time;
            /** Goes from 0 to 1, or back, in so many seconds. */
            const move = (value: number, on: boolean, seconds: number) => (still ? Number(on) : THREE.MathUtils.clamp(value + (on ? dt : -dt) / seconds, 0, 1));
            near.value = move(near.value, wanted === 1, 0.7);
            shown.value = move(shown.value, current !== null, 0.7);
            const { uniforms, mesh: words } = vision;
            uniforms.uWords.value = move(uniforms.uWords.value, current !== null && current === written && shown.value > 0.4, current === written ? 0.5 : 0.2);
            if (current && current !== written && uniforms.uWords.value === 0) {
                written = current;
                tight = vision.write(written);
                top.y = tight ? 1.5 : 1.4;
                if (still) uniforms.uWords.value = 1;
            }
            uniforms.uMist.value = ease(shown.value);
            words.visible = shown.value > 0;

            if (camera) {
                object.getWorldQuaternion(held).invert();
                camera.getWorldPosition(eye);
                up.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(turn));
                object.localToWorld(spot.copy(center));
                facing.quaternion.setFromRotationMatrix(look.lookAt(eye, spot, up)).premultiply(held);
            }
            // Four claws alike: a quarter turn at most keeps them on each side of the words.
            const seen = eye.set(0, 0, 1).applyQuaternion(facing.quaternion);
            const yaw = Math.atan2(seen.x, seen.z), quarter = Math.PI / 2;
            const off = (yaw - Math.round(yaw / quarter) * quarter) * ease(shown.value);
            stand.rotation.y = still ? off : THREE.MathUtils.lerp(stand.rotation.y, off, 1 - Math.exp(-10 * dt));

            const k = ease(shown.value);
            turn.setFromEuler(new THREE.Euler(0.25, time * 0.16, 0));
            logos.forEach((logo, i) => {
                const { mesh, skill } = logo;
                logo.chosen = move(logo.chosen, skill === current, 0.6);
                const c = ease(logo.chosen);
                const a = (i / logos.length) * Math.PI * 2 + time * 0.07;
                spot.set(Math.cos(a) * RING, Math.sin(a) * RING, -0.25).lerp(top, c).applyQuaternion(facing.quaternion);
                mesh.position.copy(logo.home).applyQuaternion(turn).lerp(spot, k).add(center);
                mesh.quaternion.copy(turn).multiply(logo.facing).slerp(facing.quaternion, k);
                mesh.scale.setScalar(THREE.MathUtils.lerp(1 + 0.2 * ease(near.value), THREE.MathUtils.lerp(0.43, tight ? 0.62 : 0.95, c), k));
                logo.material.color.copy(logo.color).lerp(dark, k * (1 - c) * 0.6);
                logo.material.emissive.copy(logo.emissive).lerp(black, k * (1 - c) * 0.8);
                mesh.userData.pick = skill === current ? "skill:" : `skill:${skill.title}`;
            });
        },
        focus(on) {
            wanted = on ? 1 : 0;
        },
        show(title) {
            current = title ? (skills[title] ?? Object.values(skills).find((s) => s.title === title) ?? null) : null;
        },
    };
}
