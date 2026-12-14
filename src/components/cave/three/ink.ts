import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/*
 * The look of the cave: real volumes, shaded in a few flat tones, with a black ink line around every shape.
 * One unit is 10 cm; y is up; every model stands on y = 0 and faces +z, towards the visitor.
 */

export const INK = 0x060403;

/** Shared by every material: seconds since the start, and the height of the canvas in CSS pixels. */
export const clock = { value: 0 };
const canvasSize = { value: new THREE.Vector2(1440, 810) };
export const setCanvasSize = (w: number, h: number) => canvasSize.value.set(w, h);

const ramp = (() => {
    const tones = new Uint8Array([70, 70, 150, 150, 225, 255]);
    const texture = new THREE.DataTexture(tones, tones.length, 1, THREE.RedFormat);
    texture.minFilter = texture.magFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
    return texture;
})();

export type Color = THREE.ColorRepresentation;
type ToonOptions = { map?: THREE.Texture; side?: THREE.Side; emissive?: Color; vertexColors?: boolean; transparent?: boolean; opacity?: number };

/** Flat-toned material. Meshes that share a colour should share the material. */
export function toon(color: Color, options: ToonOptions = {}): THREE.MeshToonMaterial {
    return new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...options });
}

/** Toon material that also inks the edges of each face of a `slab`, so boxes read as drawn. */
export function toonSlab(color: Color, options: ToonOptions & { line?: number } = {}): THREE.MeshToonMaterial {
    const { line = 0.07, ...rest } = options;
    const material = toon(color, rest);
    material.onBeforeCompile = (shader) => {
        shader.uniforms.uLine = { value: line };
        shader.vertexShader = shader.vertexShader
            .replace("#include <common>", "#include <common>\nattribute vec4 face;\nvarying vec4 vFace;")
            .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFace = face;");
        shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", "#include <common>\nuniform float uLine;\nvarying vec4 vFace;")
            .replace(
                "#include <map_fragment>",
                `#include <map_fragment>
                vec2 toEdge = min(vFace.xy, vFace.zw - vFace.xy);
                float edge = min(toEdge.x, toEdge.y);
                float soft = fwidth(edge);
                diffuseColor.rgb *= smoothstep(uLine - soft, uLine + soft, edge) * 0.96 + 0.04;`,
            );
    };
    material.customProgramCacheKey = () => "slab";
    return material;
}

/**
 * A box for `toonSlab`. Its uv are in units (1 uv = `grain` units), so a repeating texture keeps its scale on every face.
 * The grain runs along the longest side of each face.
 */
export function slab(w: number, h: number, d: number, grain = 4): THREE.BufferGeometry {
    const geometry = new THREE.BoxGeometry(w, h, d);
    const uv = geometry.attributes.uv as THREE.BufferAttribute;
    const face = new Float32Array(uv.count * 4);
    const sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < uv.count; i++) {
        const [a, b] = sizes[Math.floor(i / 4)];
        const u = uv.getX(i) * a, v = uv.getY(i) * b;
        face.set([u, v, a, b], i * 4);
        if (a >= b) uv.setXY(i, u / grain, v / grain);
        else uv.setXY(i, v / grain, u / grain);
    }
    geometry.setAttribute("face", new THREE.BufferAttribute(face, 4));
    return geometry;
}

/* ─────────────────────────────── Outlines ─────────────────────────────── */

/** The ink line: the back of the mesh, pushed out along its normals by a constant width on screen. */
function outlineMaterial(width: number, instanced = false): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { uWidth: { value: width }, uColor: { value: new THREE.Color(INK) }, uSize: canvasSize },
        defines: instanced ? { INSTANCED: "" } : {},
        vertexShader: `
            uniform float uWidth;
            uniform vec2 uSize;
            void main() {
                vec4 p = vec4(position, 1.0);
                vec3 n = normal;
                #ifdef INSTANCED
                    p = instanceMatrix * p;
                    n = mat3(instanceMatrix) * n;
                #endif
                vec4 clip = projectionMatrix * modelViewMatrix * p;
                vec2 dir = (projectionMatrix * vec4(normalize(mat3(modelViewMatrix) * n), 0.0)).xy;
                float len = length(dir);
                if (len > 1e-5) clip.xy += dir / len * uWidth * 2.0 / uSize * clip.w * min(1.0, uSize.y / 700.0 + 0.2) * min(1.0, len * 4.0);
                gl_Position = clip;
            }`,
        fragmentShader: `uniform vec3 uColor; void main() { gl_FragColor = vec4(uColor, 1.0); }`,
    });
}

const outlines = new Map<string, THREE.ShaderMaterial>();
function sharedOutline(width: number, instanced: boolean) {
    const key = `${width}:${instanced}`;
    if (!outlines.has(key)) outlines.set(key, outlineMaterial(width, instanced));
    return outlines.get(key)!;
}

/** Same shape with normals shared at the corners: otherwise the line of a box would open at its edges. */
function closedNormals(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
    const bare = new THREE.BufferGeometry();
    bare.setAttribute("position", geometry.attributes.position);
    if (geometry.index) bare.setIndex(geometry.index);
    const merged = mergeVertices(bare, 1e-3);
    merged.computeVertexNormals();
    return merged;
}

/** A mesh with its ink line (in CSS pixels). Casts and receives shadows. */
export function inked(geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], width = 2.6): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    if (width > 0) {
        const line = new THREE.Mesh(closedNormals(geometry), sharedOutline(width, false));
        line.raycast = () => {};
        line.userData.outline = true;
        mesh.add(line);
    }
    return mesh;
}

/** Many copies of one shape, with one ink line each. `place` sets the matrix (and colour) of copy `i`. */
export function inkedInstances(geometry: THREE.BufferGeometry, material: THREE.Material, count: number, place: (i: number, o: THREE.Object3D, color: THREE.Color) => void, width = 1.6): THREE.Group {
    const group = new THREE.Group();
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    const o = new THREE.Object3D(), color = new THREE.Color();
    for (let i = 0; i < count; i++) {
        o.position.set(0, 0, 0);
        o.rotation.set(0, 0, 0);
        o.scale.set(1, 1, 1);
        color.set(0xffffff);
        place(i, o, color);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        mesh.setColorAt(i, color);
    }
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    if (width > 0) {
        const line = new THREE.InstancedMesh(closedNormals(geometry), sharedOutline(width, true), count);
        line.instanceMatrix = mesh.instanceMatrix;
        line.frustumCulled = false;
        line.raycast = () => {};
        line.userData.outline = true;
        group.add(line);
    }
    return group;
}

/* ─────────────────────────────── Shapes ─────────────────────────────── */

/** Turned shape from its profile, as [radius, height] pairs from bottom to top. */
export const turned = (profile: [number, number][], segments = 24) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), segments);

/** Bent rod through the points. */
export const rod = (points: [number, number, number][], radius: number, segments = 24, sides = 8) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), segments, radius, sides);

/** Moves a geometry before merging it with others. */
export function at(geometry: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): THREE.BufferGeometry {
    return geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
}

/** One mesh instead of many: use it for parts that share a material and never move apart. */
export const merged = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;

/**
 * A flame `height` units tall standing at its origin: white-hot where it faces the visitor, red then ink at its edge,
 * whatever the angle. It sways by itself, on `clock`.
 */
export function flame(height: number): THREE.Mesh {
    const geometry = turned([[0, 0], [0.2, 0.03], [0.3, 0.16], [0.31, 0.3], [0.24, 0.48], [0.14, 0.68], [0.05, 0.88], [0, 1]], 20);
    const material = new THREE.ShaderMaterial({
        uniforms: { uTime: clock, uPhase: { value: Math.random() * 50 } },
        vertexShader: `
            uniform float uTime, uPhase;
            varying vec3 vNormal2, vView;
            varying float vHeight;
            void main() {
                vec3 p = position;
                vHeight = p.y;
                float t = uTime * 6.0 + uPhase;
                float k = p.y * p.y;
                p.x += (sin(t + p.y * 5.0) * 0.1 + sin(t * 1.7) * 0.05) * k;
                p.z += cos(t * 0.8 + p.y * 4.0) * 0.08 * k;
                p.y *= 1.0 + sin(t * 1.3) * 0.07;
                float a = atan(p.z, p.x);
                p.xz *= 1.0 + 0.14 * sin(a * 3.0 + t * 0.6 + p.y * 7.0) * smoothstep(0.1, 0.5, p.y);
                vec4 view = modelViewMatrix * vec4(p, 1.0);
                vNormal2 = normalMatrix * normal;
                vView = -view.xyz;
                gl_Position = projectionMatrix * view;
            }`,
        fragmentShader: `
            varying vec3 vNormal2, vView;
            varying float vHeight;
            void main() {
                float facing = dot(normalize(vNormal2), normalize(vView)) - max(0.0, vHeight - 0.35) * 0.9;
                vec3 c = facing > 0.78 ? vec3(1.0, 0.91, 0.66) : facing > 0.5 ? vec3(0.94, 0.54, 0.11) : facing > -0.12 + 0.3 * step(vHeight, 0.35) ? vec3(0.7, 0.14, 0.06) : vec3(0.024, 0.016, 0.012);
                gl_FragColor = vec4(c, 1.0);
                #include <colorspace_fragment>
            }`,
    });
    // The colours above are the ones seen on screen, so they skip the conversion from linear.
    material.fragmentShader = material.fragmentShader.replace("#include <colorspace_fragment>", "");
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(height);
    mesh.raycast = () => {};
    return mesh;
}

/* ─────────────────────────────── Textures ─────────────────────────────── */

/** Texture painted on a canvas. `repeat` for the ones that tile. */
export function painted(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void, repeat = false): THREE.CanvasTexture {
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    paint(canvas.getContext("2d")!);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    return texture;
}

/** Texture from one of the data URLs of ../texture.ts (rock, masonry, wood, grain). */
export function tiled(url: string, repeatX = 1, repeatY = 1): THREE.Texture {
    const texture = new THREE.TextureLoader().load(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = 8;
    return texture;
}

/** Frees everything under `root`. */
export function dispose(root: THREE.Object3D) {
    root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const m of mesh.material ? [mesh.material].flat() : []) {
            (m as THREE.MeshToonMaterial).map?.dispose();
            m.dispose();
        }
    });
}

/** The lights of the hall, also used by the test bench so that models look the same in both. */
export function lights(): { group: THREE.Group; key: THREE.DirectionalLight; fill: THREE.HemisphereLight } {
    const group = new THREE.Group();
    const key = new THREE.DirectionalLight(0xffdcb0, 3.4);
    key.position.set(-14, 34, 30);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -34, right: 34, top: 34, bottom: -12, near: 5, far: 90 });
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.06;
    const fill = new THREE.HemisphereLight(0xa39cc0, 0x6b4630, 1.7);
    group.add(key, key.target, fill);
    return { group, key, fill };
}
