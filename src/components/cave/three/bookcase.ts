import * as THREE from "three";
import { PROJECTS } from "../story";
import { LEATHER } from "../style";
import { grain, rng, wood } from "../texture";
import { at, Color, dispose, inked, merged, painted, slab, tiled, toon, toonSlab, turned } from "./ink";

const W = 15, D = 4, POST = 0.6, BOARD = 0.35;
const BASE = 5.6; // top of the cupboard, where the lowest shelf starts
const SHELF = 4.65;
const LEAN = 0.14;
const CURIO = 2.6; // room a curio needs
const BRASS = 0xb98f4c, PARCHMENT = 0xd8c38f;
const CATEGORIES = [...new Set(PROJECTS.map((p) => p.category))];

/* ─────────────────────────────── Geometry helpers ─────────────────────────────── */

/** Gives a geometry one flat colour, so that parts of different colours can be merged. */
function tint(geometry: THREE.BufferGeometry, color: Color): THREE.BufferGeometry {
    const c = new THREE.Color(color);
    const count = geometry.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geometry;
}

/* ─────────────────────────────── Books ─────────────────────────────── */

type Size = { w: number; h: number; d: number };
const COVER = 0.11; // thickness of the boards
const BULGE = 0.24; // how far the spine rounds out
const OVERHANG = 0.1; // of the boards beyond the pages

// One texture for all the books: a cell per spine, then a strip with the edge of the pages and a white corner.
const ATLAS = { size: 2048, columns: 7, cellW: 292, cellH: 655, strip: 1975 };
const WHITE: [number, number] = [20 / ATLAS.size, 1 - 2012 / ATLAS.size];
const PAPER = { from: 80 / ATLAS.size, to: 2040 / ATLAS.size, v: WHITE[1] };

function paintSpine(ctx: CanvasRenderingContext2D, index: number, size: Size) {
    const { title } = PROJECTS[index];
    const { cellW: w, cellH: h } = ATLAS;
    const unit = h / size.h; // the cell is stretched on the spine: lettering is drawn in spine units
    const x = (index % ATLAS.columns) * w, y = Math.floor(index / ATLAS.columns) * h;
    const arc = size.w * 1.15;
    const rand = rng(index + 70);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = leather(index);
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(6,4,3,0.35)"; // wear
    for (let i = 0; i < 16; i++) ctx.fillRect(x + rand() * w, y + rand() * h, 3 + rand() * 4, 14 + rand() * 60);
    ctx.fillStyle = "#c9a35a";
    for (const t of BANDS) {
        for (const side of [-1, 1]) ctx.fillRect(x, y + h * (1 - t) + side * 0.13 * unit - 3, w, 6);
    }
    ctx.translate(x + w / 2, y + h * (1 - (BANDS[1] + BANDS[2]) / 2));
    ctx.scale(w / (arc * unit), 1);
    ctx.rotate(Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const room = (BANDS[2] - BANDS[1]) * h - 0.32 * unit;
    ctx.font = '600 100px "Grenze Gotisch"';
    const px = Math.min((100 * room) / ctx.measureText(title).width, 0.62 * unit, 0.72 * arc * unit);
    ctx.font = `600 ${px}px "Grenze Gotisch"`;
    ctx.lineJoin = "round";
    ctx.lineWidth = px * 0.16;
    ctx.strokeStyle = "#060403";
    ctx.strokeText(title, 0, 0);
    ctx.fillStyle = "#f2dca6";
    ctx.fillText(title, 0, 0);
    ctx.restore();
    ctx.fillStyle = "#c9a35a"; // a small lozenge at the foot
    const ly = y + h * (1 - (BANDS[0] + BANDS[1]) / 2);
    ctx.beginPath();
    ctx.moveTo(x + w / 2, ly - 22);
    ctx.lineTo(x + w / 2 + 34, ly);
    ctx.lineTo(x + w / 2, ly + 22);
    ctx.lineTo(x + w / 2 - 34, ly);
    ctx.fill();
}

/** Heights of the raised bands, as a share of the spine. */
const BANDS = [0.07, 0.2, 0.86, 0.95];

const shades = PROJECTS.map((_, i) => 0.5 + rng(i * 7 + 3)() * 0.3);
const leather = (index: number) => `#${new THREE.Color(LEATHER[PROJECTS[index].category] ?? "#5c1710").multiplyScalar(shades[index]).getHexString()}`;

const paperEdge = (ctx: CanvasRenderingContext2D) => {
    const rand = rng(5);
    ctx.fillStyle = "#cdb888";
    ctx.fillRect(60, ATLAS.strip, ATLAS.size, 80);
    for (let x = 60; x < ATLAS.size; x += 60 + rand() * 60) {
        ctx.fillStyle = rand() < 0.4 ? "#4a3620" : "#8d7650";
        ctx.fillRect(x, ATLAS.strip, 14 + rand() * 12, 80);
    }
};

/** Fills the uv and colour a part does not set itself: plain vertex colour, on the white corner of the atlas. */
function plain(geometry: THREE.BufferGeometry, color: Color): THREE.BufferGeometry {
    const uv = geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ...WHITE);
    geometry.deleteAttribute("face");
    return tint(geometry, color);
}

/** Half cylinder of leather, from `y` up over `h`, rounding out towards +z; `grow` makes it stand proud of the spine. */
function spinePart(size: Size, y: number, h: number, grow: number): THREE.BufferGeometry {
    const a = size.w / 2 + grow, b = BULGE + grow;
    const shape = new THREE.Shape();
    for (let i = 0; i <= 12; i++) {
        const t = (i / 12) * Math.PI;
        shape[i ? "lineTo" : "moveTo"](Math.cos(t) * a, -Math.sin(t) * b);
    }
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
    // Round, not faceted.
    const p = geometry.attributes.position, n = geometry.attributes.normal;
    const normal = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
        if (Math.abs(n.getY(i)) > 0.5 || p.getZ(i) < 1e-4) continue;
        normal.set(p.getX(i) / (a * a), 0, p.getZ(i) / (b * b)).normalize();
        n.setXYZ(i, normal.x, normal.y, normal.z);
    }
    return geometry.translate(0, y, size.d / 2 - BULGE);
}

/** Everything but the front board: back board, spine with its bands and title, pages. */
function coreGeometry(index: number, size: Size): THREE.BufferGeometry {
    const { w, h, d } = size;
    const color = leather(index);
    const boardD = d - BULGE;
    const back = plain(at(slab(COVER, h, boardD), -w / 2 + COVER / 2, h / 2, -BULGE / 2), color);

    const spine = plain(spinePart(size, 0, h, 0), 0xffffff);
    const p = spine.attributes.position, n = spine.attributes.normal, uv = spine.attributes.uv;
    const cellX = (index % ATLAS.columns) * ATLAS.cellW, cellY = Math.floor(index / ATLAS.columns) * ATLAS.cellH;
    for (let i = 0; i < p.count; i++) {
        const cap = Math.abs(n.getY(i)) > 0.5;
        const t = cap ? 0.02 : 1 - Math.atan2(Math.max(0, p.getZ(i) - boardD + d / 2) / BULGE, p.getX(i) / (w / 2)) / Math.PI;
        const s = cap ? 0.5 : p.getY(i) / h;
        uv.setXY(i, (cellX + 12 + t * (ATLAS.cellW - 24)) / ATLAS.size, 1 - (cellY + 6 + (1 - s) * (ATLAS.cellH - 12)) / ATLAS.size);
    }
    const darker = new THREE.Color(color).multiplyScalar(0.75);
    const bands = BANDS.map((t) => plain(spinePart(size, t * h - 0.07, 0.14, 0.05), darker));

    const pw = w - 2 * COVER - 0.02;
    const pages = plain(at(slab(pw, h - 2 * OVERHANG, boardD - OVERHANG), 0, h / 2, (OVERHANG - BULGE) / 2), 0xffffff);
    const pp = pages.attributes.position, puv = pages.attributes.uv;
    for (let i = 0; i < pp.count; i++) puv.setXY(i, PAPER.from + (pp.getX(i) / pw + 0.5) * (PAPER.to - PAPER.from) * (pw / 1.5), PAPER.v);
    return merged([back, spine, ...bands, pages]);
}

/** The front board with its hinge at the origin, lying towards -z; a tooled frame stands out on the leather. */
function frontGeometry(index: number, { h, d }: Size): THREE.BufferGeometry {
    const z = d - BULGE;
    const gold = 0xa5813f, inset = 0.28, t = 0.05;
    const rule = (rh: number, rd: number, y: number, rz: number) => plain(at(slab(0.03, rh, rd), 0.008, y, rz), gold);
    return merged([
        plain(at(slab(COVER, h, z), -COVER / 2, h / 2, -z / 2), leather(index)),
        rule(t, z - 2 * inset, inset, -z / 2),
        rule(t, z - 2 * inset, h - inset, -z / 2),
        rule(h - 2 * inset, t, h / 2, -inset),
        rule(h - 2 * inset, t, h / 2, -z + inset),
        plain(at(slab(0.04, 0.62, 0.62), 0.005, h / 2, -z / 2, Math.PI / 4), gold),
    ]);
}

/** A page surface, and the invisible hand-sized targets over its links. */
type Surface = { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshToonMaterial>; page: number; links: THREE.Object3D[] };
/** The leaf being turned: its two faces follow the same bend. */
type Leaf = { group: THREE.Group; recto: THREE.Mesh<THREE.BufferGeometry, THREE.MeshToonMaterial>; verso: THREE.Mesh<THREE.BufferGeometry, THREE.MeshToonMaterial> };
type Opened = { group: THREE.Group; hinge: THREE.Group; gutter: THREE.Mesh; left: Surface; right: Surface; leaf: Leaf };
/** A book seen closed is a single mesh; its moving parts are only made the first time it opens. */
type Parts = { closed: THREE.Mesh; opened?: Opened; text?: Written };
const partsOf = new WeakMap<THREE.Group, Parts>();
const OPEN = THREE.MathUtils.degToRad(172); // how far the cover swings

function pickable(root: THREE.Object3D, pick: string) {
    root.traverse((o) => {
        if (!o.userData.outline) o.userData.pick = pick;
    });
}

function makeBook(index: number, size: Size, material: THREE.Material): THREE.Group {
    const book = new THREE.Group();
    const front = frontGeometry(index, size).translate(size.w / 2, 0, size.d / 2 - BULGE);
    const closed = inked(merged([coreGeometry(index, size), front]), material, 2.2);
    closed.userData.pick = `book:${index}`;
    book.add(closed);
    book.userData.size = size;
    book.userData.index = index;
    partsOf.set(book, { closed });
    return book;
}

function openedParts(book: THREE.Group) {
    const parts = partsOf.get(book)!;
    if (parts.opened) return parts.opened;
    const size = book.userData.size as Size, index = book.userData.index as number;
    const material = parts.closed.material;
    const group = new THREE.Group(), hinge = new THREE.Group();
    hinge.position.set(size.w / 2, 0, size.d / 2 - BULGE);
    hinge.add(inked(frontGeometry(index, size), material));

    const leafW = pageWidth(size), leafH = pageHeight(size);
    const surface = (pick: string, turn: number): Surface => {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(leafW, leafH), toon(PARCHMENT));
        mesh.rotation.y = turn;
        mesh.receiveShadow = true;
        mesh.userData.pick = pick;
        return { mesh, page: -1, links: [] };
    };
    const left = surface("page:prev", -Math.PI / 2), right = surface("page:next", Math.PI / 2);
    left.mesh.position.set(-COVER - 0.006, size.h / 2, -leafW / 2);
    right.mesh.position.set(size.w / 2 - COVER, size.h / 2, (OVERHANG - BULGE) / 2);

    const face = (side: THREE.Side) => {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(leafW, leafH, BENDS, 1), toon(PARCHMENT, { side }));
        mesh.raycast = () => {};
        mesh.frustumCulled = false;
        return mesh;
    };
    const leaf = { group: new THREE.Group(), recto: face(THREE.FrontSide), verso: face(THREE.BackSide) };
    const mirrored = leaf.verso.geometry.attributes.uv; // read from the other side
    for (let i = 0; i < mirrored.count; i++) mirrored.setX(i, 1 - mirrored.getX(i));
    leaf.recto.castShadow = true;
    leaf.group.add(leaf.recto, leaf.verso);
    leaf.group.visible = false;

    // The first page rises to meet the cover, and hides the inside of the spine.
    const [x0, z0, x1, z1] = [size.w / 2 + COVER + 0.04, size.d / 2 - BULGE + 0.06, size.w / 2 - COVER + 0.004, size.d / 2 - BULGE - 0.09];
    const gutter = new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), leafH), toon(0x6b5030));
    gutter.position.set((x0 + x1) / 2, size.h / 2, (z0 + z1) / 2);
    gutter.rotation.y = Math.atan2(z0 - z1, x0 - x1);
    gutter.raycast = () => {};

    const core = inked(coreGeometry(index, size), material);
    pickable(core, `book:${index}`);
    pickable(hinge, `book:${index}`);
    hinge.add(left.mesh);
    group.add(core, hinge, right.mesh, leaf.group, gutter);
    group.visible = false;
    book.add(group);
    return (parts.opened = { group, hinge, gutter, left, right, leaf });
}

const pageWidth = (size: Size) => size.d - BULGE - OVERHANG;
const pageHeight = (size: Size) => size.h - 2 * OVERHANG;

/** Opens the front cover: 0 closed, 1 wide open. */
export function openBook(book: THREE.Group, amount: number): void {
    const parts = partsOf.get(book);
    if (!parts || (amount <= 0 && !parts.opened)) return;
    const { group, hinge, gutter } = openedParts(book);
    gutter.visible = amount > 0.85;
    group.visible = amount > 0;
    parts.closed.visible = amount <= 0;
    hinge.rotation.y = -OPEN * amount;
}

/** Where a page of the open book is, in the book's own space, and the rotation that shows it flat: 0 left, 1 right, null both. */
export function pageView(book: THREE.Group, side: 0 | 1 | null): { center: THREE.Vector3; w: number; h: number; turn: THREE.Euler } {
    const size = book.userData.size as Size;
    const w = pageWidth(size), gutter = size.d / 2 - BULGE;
    const right = new THREE.Vector3(size.w / 2 - COVER, size.h / 2, gutter - w / 2);
    const left = new THREE.Vector3(-COVER, size.h / 2, -w / 2).applyAxisAngle(UP, -OPEN).add(new THREE.Vector3(size.w / 2, 0, gutter));
    const tilt = Math.PI - OPEN;
    if (side === null) return { center: left.add(right).multiplyScalar(0.5), w: 2 * w + 2 * OVERHANG, h: size.h, turn: new THREE.Euler(0, -Math.PI / 2 - tilt / 2, 0) };
    return side ? { center: right, w, h: size.h, turn: new THREE.Euler(0, -Math.PI / 2, 0) } : { center: left, w, h: size.h, turn: new THREE.Euler(0, -Math.PI / 2 - tilt, 0) };
}
const UP = new THREE.Vector3(0, 1, 0);

/* ─────────────────────────────── Turning the pages ─────────────────────────────── */

const BENDS = 28;

/** Bends the leaf: `t` goes from 0, lying on the right page, to 1, lying on the left one. The free edge leads. */
function bend({ recto, verso }: Leaf, size: Size, t: number) {
    const w = pageWidth(size), h = pageHeight(size), step = w / BENDS;
    const lift = 0.012; // off the page it lies on
    const from = [size.w / 2 - COVER + lift, size.d / 2 - BULGE], to = [size.w / 2 + COVER + lift, size.d / 2 - BULGE];
    let x = THREE.MathUtils.lerp(from[0], to[0], t), z = THREE.MathUtils.lerp(from[1], to[1], t);
    for (let i = 0; i <= BENDS; i++) {
        const s = i / BENDS;
        const angle = OPEN * THREE.MathUtils.smoothstep(t * 1.55 - 0.55 * (1 - s), 0, 1);
        if (i) {
            x += Math.sin(angle) * step;
            z -= Math.cos(angle) * step;
        }
        for (const { geometry } of [recto, verso]) {
            const { position, normal } = geometry.attributes;
            for (const row of [0, 1]) {
                position.setXYZ(row * (BENDS + 1) + i, x, size.h / 2 + (0.5 - row) * h, z);
                normal.setXYZ(row * (BENDS + 1) + i, Math.cos(angle), 0, Math.sin(angle));
            }
            position.needsUpdate = normal.needsUpdate = true;
        }
    }
}

/** Turns to a spread; between two whole numbers, a leaf is on its way. Page 0 is the left page of spread 0. */
export function turnTo(book: THREE.Group, spread: number): void {
    const parts = partsOf.get(book);
    if (!parts?.opened || !parts.text) return;
    const { opened: { left, right, leaf }, text } = parts;
    const at = THREE.MathUtils.clamp(spread, 0, text.pages.length / 2 - 1);
    const whole = Math.abs(at - Math.round(at)) < 0.002;
    const n = whole ? Math.round(at) : Math.floor(at);
    show(text, left, 2 * n);
    show(text, right, whole ? 2 * n + 1 : 2 * n + 3);
    leaf.group.visible = !whole;
    if (!whole) {
        dress(leaf.recto.material, pageTexture(text, 2 * n + 1));
        dress(leaf.verso.material, pageTexture(text, 2 * n + 2));
        bend(leaf, book.userData.size as Size, at - n);
    } else if (text.ahead !== n) {
        // The neighbours are painted before they are asked for, one at a time, so that turning never stutters.
        text.ahead = n;
        [2 * n + 2, 2 * n + 3, 2 * n - 1, 2 * n - 2].forEach((page, i) => setTimeout(() => parts.text === text && text.pages[page] && pageTexture(text, page), 250 + i * 60));
    }
    for (const surface of [left, right]) for (const link of surface.links) link.visible = whole;
}

function dress(material: THREE.MeshToonMaterial, map: THREE.Texture | null) {
    if (material.map === map) return;
    if (!material.map !== !map) material.needsUpdate = true;
    material.map = map;
    material.color.set(map ? 0xffffff : PARCHMENT);
}

function show(text: Written, surface: Surface, page: number) {
    dress(surface.mesh.material, pageTexture(text, page));
    if (surface.page === page) return;
    surface.page = page;
    clearLinks(surface);
    const { width, height } = surface.mesh.geometry.parameters;
    const k = width / PAGE_W;
    for (const { x, y, w, url } of text.pages[page].links) {
        const target = new THREE.Mesh(new THREE.PlaneGeometry(w * k, LINK_H * k), new THREE.MeshBasicMaterial({ visible: false }));
        target.position.set((x + w / 2) * k - width / 2, height / 2 - y * k, 0.02);
        target.userData.pick = `link:${url}`;
        surface.mesh.add(target);
        surface.links.push(target);
    }
}

function clearLinks(surface: Surface) {
    for (const link of surface.links) {
        link.removeFromParent();
        dispose(link);
    }
    surface.links = [];
}

/* ─────────────────────────────── What is written in them ─────────────────────────────── */

const PAGE_W = 1024; // canvas pixels
const LINK_H = 132;
const INKWELL = "#2b1d10", RED = "#7c150e";
const body = (px: number, italic = false) => `${italic ? "italic " : ""}${px}px "IM Fell English"`;
const gothicFont = (px: number) => `600 ${px}px "Grenze Gotisch"`;

type Line = { text: string; font: string; color: string; x: number; y: number; centered?: boolean };
type PageText = { end?: number; lines: Line[]; rules: { x: number; y: number; w: number; red?: boolean }[]; links: { x: number; y: number; w: number; url: string }[]; last?: boolean };
type Written = { index: number; height: number; pages: PageText[]; textures: (THREE.Texture | undefined)[]; picture: HTMLImageElement | null; fibres: HTMLImageElement | null; ahead: number };

const loadImage = (src: string) =>
    new Promise<HTMLImageElement | null>((resolve) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = src;
    });

/** Breaks a text into lines, with the current font. The room left may depend on the line. */
function wrap(ctx: CanvasRenderingContext2D, text: string, room: (line: number) => number): string[] {
    const lines = [""];
    for (const word of text.split(/\s+/)) {
        const last = lines.length - 1;
        const line = `${lines[last]} ${word}`.trim();
        if (lines[last] && ctx.measureText(line).width > room(last)) lines.push(word);
        else lines[last] = line;
    }
    return lines;
}

/** Margins of a page: more room on the side of the gutter. Even pages are on the left. */
const margins = (page: number) => (page % 2 ? { x: 112, w: PAGE_W - 112 - 72 } : { x: 72, w: PAGE_W - 72 - 112 });

/** The frame of the picture facing the title. */
function pictureBox(picture: HTMLImageElement | null, height: number) {
    const { x, w } = margins(0);
    const h = Math.min(w / (picture ? picture.width / picture.height : 1.6), height * 0.5);
    return { x, w, h, y: height * 0.35 - h / 2 };
}

/** Lays the whole project out, as many pages as it takes; closer lines when that saves turning a page for next to nothing. */
function layOut(index: number, height: number): PageText[] {
    const [easy, tight] = [write(index, height, 46, 55), write(index, height, 45, 50)];
    return tight.length < easy.length ? tight : easy;
}

function write(index: number, height: number, size: number, leading: number): PageText[] {
    const project = PROJECTS[index];
    const ctx = document.createElement("canvas").getContext("2d")!;
    const blank = (): PageText => ({ lines: [], rules: [], links: [] });
    const bottom = height - 130, top = 150;

    // Facing the title: the picture, where it comes from, and who was there.
    const front = blank();
    const box = margins(0), middle = box.x + box.w / 2;
    let y = 96; // from the foot of the picture, whose shape is not known yet
    const caption = (text: string, font: string, step: number) => {
        ctx.font = font;
        for (const line of wrap(ctx, text, () => box.w - 40)) {
            front.lines.push({ text: line, font, color: INKWELL, x: middle, y, centered: true });
            y += step;
        }
        y += 22;
    };
    if (project.badge) caption(project.badge, body(48, true), 56);
    if (project.team.length > 1) caption(`With ${project.team.join(", ")}`, body(size), leading);

    const pages = [front, blank()];
    const here = () => pages[pages.length - 1];
    const margin = () => margins(pages.length - 1);
    const turn = () => {
        pages.push(blank());
        y = top;
    };
    const { x, w } = margins(1);
    y = 128;
    const heading = (text: string, font: string, color: string, step: number) => {
        ctx.font = font;
        for (const line of wrap(ctx, text, () => w)) {
            here().lines.push({ text: line, font, color, x, y });
            y += step;
        }
    };
    heading([project.category, project.when].filter(Boolean).join(" · "), "700 34px Cinzel", INKWELL, 44);
    ctx.font = gothicFont(118);
    const large = Math.max(84, Math.min(118, (118 * w) / ctx.measureText(project.title).width));
    y += large * 0.62;
    heading(project.title, gothicFont(large), RED, large * 0.9);
    y -= large * 0.28;
    heading(project.subtitle, body(48, true), INKWELL, 54);
    here().rules.push({ x, y: y - 22, w });
    y += 52;

    project.lines.filter((l) => l.trim()).forEach((paragraph, i) => {
        const bullet = paragraph.startsWith("• ");
        let text = bullet ? paragraph.slice(2) : paragraph;
        let cap = 0;
        if (i === 0 && !bullet && /^[A-Z]/.test(text)) {
            const font = gothicFont(leading * 2.35);
            ctx.font = font;
            cap = ctx.measureText(text[0]).width + 14;
            here().lines.push({ text: text[0], font, color: RED, x, y: y + leading });
            text = text.slice(1);
        }
        const indent = (line: number) => (bullet ? 38 : line < 2 ? cap : 0);
        ctx.font = body(size);
        const lines = wrap(ctx, text, (line) => w - indent(line));
        if (lines.length > 1 && y + leading > bottom) turn(); // no line left alone at the foot of a page
        lines.forEach((line, k) => {
            if (y > bottom) turn();
            if (bullet && k === 0) here().lines.push({ text: "•", font: body(size), color: RED, x: margin().x + 6, y });
            here().lines.push({ text: line, font: body(size), color: INKWELL, x: margin().x + indent(k), y });
            y += leading;
        });
        y += bullet ? 8 : leading * 0.36;
    });

    let across = 0; // links follow each other on a line while they fit
    y += 20;
    for (const { label, url } of project.links) {
        const font = body(54);
        ctx.font = font;
        const line = `† ${label}`, width = ctx.measureText(line).width, dagger = ctx.measureText("† ").width;
        if (across && across + width > w) {
            across = 0;
            y += LINK_H;
        }
        if (y + LINK_H / 2 > bottom + 20) turn();
        const left = margin().x + across;
        here().lines.push({ text: line, font, color: RED, x: left, y: y + 18 });
        here().rules.push({ x: left + dagger, y: y + 30, w: width - dagger, red: true });
        here().links.push({ x: left - 20, y, w: width + 40, url });
        across += width + 56;
    }
    here().end = y + (project.links.length ? LINK_H : 40);
    if (pages.length % 2) pages.push({ ...blank(), last: true });
    return pages;
}

/** The canvas of one page, painted the first time it is seen. */
function pageTexture(text: Written, page: number): THREE.Texture {
    return (text.textures[page] ??= painted(PAGE_W, text.height, (ctx) => {
        const h = text.height, right = page % 2 === 1, { lines, rules, end, last } = text.pages[page];
        const project = PROJECTS[text.index];
        ctx.fillStyle = "#ddc999";
        ctx.fillRect(0, 0, PAGE_W, h);
        if (text.fibres) {
            ctx.globalCompositeOperation = "multiply";
            for (let x = 0; x < PAGE_W; x += 420) for (let y = 0; y < h; y += 420) ctx.drawImage(text.fibres, x, y, 420, 420);
            ctx.globalCompositeOperation = "source-over";
        }
        const shade = ctx.createLinearGradient(right ? 0 : PAGE_W, 0, right ? PAGE_W : 0, 0);
        shade.addColorStop(0, "rgba(50,28,10,0.6)");
        shade.addColorStop(0.1, "rgba(70,40,15,0)");
        shade.addColorStop(0.95, "rgba(70,40,15,0)");
        shade.addColorStop(1, "rgba(70,40,15,0.3)");
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, PAGE_W, h);

        const { x, y, w, h: ph } = pictureBox(text.picture, h);
        const foot = page ? 0 : y + ph;
        if (page === 0) {
            ctx.fillStyle = "#060403";
            ctx.fillRect(x - 20, y - 20, w + 40, ph + 40);
            ctx.fillStyle = "#a5813f";
            ctx.fillRect(x - 12, y - 12, w + 24, ph + 24);
            ctx.fillStyle = "#060403";
            ctx.fillRect(x - 5, y - 5, w + 10, ph + 10);
            if (text.picture) {
                const k = Math.max(w / text.picture.width, ph / text.picture.height), sw = w / k, sh = ph / k;
                ctx.filter = "sepia(0.25) contrast(1.05)";
                ctx.drawImage(text.picture, (text.picture.width - sw) / 2, (text.picture.height - sh) / 2, sw, sh, x, y, w, ph);
                ctx.filter = "none";
            }
        }
        if (last) {
            ctx.textAlign = "center";
            ctx.fillStyle = RED;
            ctx.font = gothicFont(120);
            ctx.fillText("Finis", PAGE_W / 2, h * 0.47);
            ctx.font = body(48, true);
            ctx.fillStyle = INKWELL;
            ctx.fillText(project.title, PAGE_W / 2, h * 0.47 + 110);
            ornament(ctx, PAGE_W / 2, h * 0.47 + 44, 190);
            ctx.textAlign = "left";
        }
        for (const { text: words, font, color, x, y, centered } of lines) {
            ctx.font = font;
            ctx.fillStyle = color;
            ctx.textAlign = centered ? "center" : "left";
            ctx.fillText(words, x, y + foot);
        }
        for (const { x, y, w, red } of rules) {
            ctx.fillStyle = red ? RED : "rgba(43,29,16,0.8)";
            ctx.fillRect(x, y, w, 4);
        }
        if (end && h - end > 420) {
            ctx.fillStyle = "rgba(43,29,16,0.75)"; // the story is over: a full stop, in the room that is left
            ornament(ctx, margins(page).x + margins(page).w / 2, Math.min((end + h - 100) / 2, end + 260), 170);
        }
        ctx.textAlign = "center";
        ctx.fillStyle = INKWELL;
        ctx.font = body(36, true);
        if (page) ctx.fillText(String(page + 1), PAGE_W / 2, h - 52);

        ctx.strokeStyle = "#060403";
        ctx.lineWidth = 10;
        ctx.strokeRect(0, 0, PAGE_W, h);
        if (right ? page < text.pages.length - 1 : page > 0) corner(ctx, right, h);
    }));
}

/** A thin line swelling around a lozenge. */
function ornament(ctx: CanvasRenderingContext2D, x: number, y: number, half: number) {
    ctx.beginPath();
    ctx.moveTo(x - half, y);
    ctx.lineTo(x, y - 5);
    ctx.lineTo(x + half, y);
    ctx.lineTo(x, y + 5);
    ctx.moveTo(x - 18, y);
    ctx.lineTo(x, y - 18);
    ctx.lineTo(x + 18, y);
    ctx.lineTo(x, y + 18);
    ctx.fill();
}

/** The lower outer corner, curled by the thumbs of those who read on. */
function corner(ctx: CanvasRenderingContext2D, right: boolean, h: number) {
    const s = 104;
    ctx.save();
    ctx.translate(right ? PAGE_W : 0, h);
    ctx.scale(right ? 1 : -1, 1);
    ctx.fillStyle = "#8a7248"; // the page underneath
    ctx.fill(new Path2D(`M0 ${-s} L0 0 L${-s} 0 Z`));
    ctx.fillStyle = "rgba(6,4,3,0.35)"; // the shadow of the curl
    ctx.fill(new Path2D(`M0 ${-s - 14} L${-s - 14} 0 L${-s * 0.55} 0 L0 ${-s * 0.4} Z`));
    ctx.fillStyle = "#efdfb4";
    ctx.strokeStyle = "#060403";
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    const curl = new Path2D(`M0 ${-s} C${-s * 0.35} ${-s * 0.82} ${-s * 0.72} ${-s * 0.86} ${-s * 0.86} ${-s * 0.78} C${-s * 0.78} ${-s * 0.6} ${-s * 0.84} ${-s * 0.3} ${-s} 0 Z`);
    ctx.fill(curl);
    ctx.stroke(curl);
    ctx.restore();
}

/** Writes the whole project in its book. The number of pages is known at once; they are painted as they are seen. */
export async function writePages(book: THREE.Group, index: number): Promise<void> {
    openedParts(book);
    const parts = partsOf.get(book)!;
    if (parts.text) return;
    const size = book.userData.size as Size;
    const height = Math.round((PAGE_W * pageHeight(size)) / pageWidth(size));
    const text: Written = { index, height, pages: layOut(index, height), textures: [], picture: null, fibres: null, ahead: -1 };
    book.userData.pages = text.pages.length;
    const { image } = PROJECTS[index];
    const [picture, fibres] = await Promise.all([image ? loadImage(image) : null, loadImage(grain(5))]);
    if (parts.text) return; // asked for twice meanwhile
    Object.assign(text, { picture, fibres });
    parts.text = text;
    turnTo(book, 0);
}

/** Back on its shelf: the pages are wiped, to be written again if the book is ever reopened. */
export function closePages(book: THREE.Group): void {
    const parts = partsOf.get(book);
    if (!parts?.opened || !parts.text) return;
    const { left, right, leaf } = parts.opened;
    for (const surface of [left, right]) {
        clearLinks(surface);
        surface.page = -1;
        dress(surface.mesh.material, null);
    }
    for (const face of [leaf.recto, leaf.verso]) dress(face.material, null);
    leaf.group.visible = false;
    parts.text.textures.forEach((t) => t?.dispose());
    parts.text = undefined;
}

/* ─────────────────────────────── Curios ─────────────────────────────── */

/** An hourglass, sand running out. The glass itself is left to the caller, as it is see-through. */
function hourglass(x: number, y: number, z: number): THREE.BufferGeometry[] {
    const oak = 0x6b4524;
    const parts = [
        tint(turned([[0, 0], [0.85, 0], [0.85, 0.16], [0.7, 0.24], [0, 0.24]], 20), oak),
        tint(turned([[0, 2.36], [0.7, 2.36], [0.85, 2.44], [0.85, 2.6], [0, 2.6]], 20), oak),
        tint(turned([[0, 0.28], [0.5, 0.28], [0.46, 0.5], [0.12, 0.92], [0, 0.98]], 16), 0xc9a35a),
        tint(turned([[0, 1.34], [0.1, 1.42], [0.42, 1.8], [0.4, 1.86], [0, 1.74]], 16), 0xc9a35a),
        tint(turned([[0.02, 0.9], [0.02, 1.4]], 5), 0xc9a35a),
    ];
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        parts.push(tint(at(turned([[0.07, 0.2], [0.07, 1.1], [0.12, 1.3], [0.07, 1.5], [0.07, 2.4]], 7), Math.cos(a) * 0.68, 0, Math.sin(a) * 0.68), BRASS));
    }
    return parts.map((p) => p.translate(x, y, z));
}

const hourglassBulbs = () => turned([[0.5, 0.25], [0.56, 0.5], [0.42, 0.85], [0.1, 1.2], [0.07, 1.3], [0.1, 1.4], [0.42, 1.75], [0.56, 2.1], [0.5, 2.36]], 18);

/** A round flask and a tall one, corked. */
function flasks(x: number, y: number, z: number): THREE.BufferGeometry[] {
    const label = new THREE.CylinderGeometry(0.385, 0.385, 0.6, 12, 1, true, -0.8, 1.6);
    return [
        tint(turned([[0, 0], [0.5, 0], [0.82, 0.35], [0.86, 0.7], [0.62, 1.12], [0.26, 1.4], [0.22, 2], [0.32, 2.04], [0.32, 2.16], [0, 2.16]], 20), 0x3f6b4a),
        tint(turned([[0, 2.1], [0.2, 2.1], [0.24, 2.45], [0, 2.47]], 10), 0x8a6a42),
        tint(at(turned([[0, 0], [0.36, 0], [0.38, 1.1], [0.16, 1.4], [0.15, 1.65], [0.23, 1.68], [0.23, 1.78], [0, 1.78]], 16), 1.15, 0, 0.3), 0x7c1f2a),
        tint(at(turned([[0, 1.74], [0.14, 1.74], [0.17, 1.98], [0, 2]], 8), 1.15, 0, 0.3), 0x8a6a42),
        tint(at(label, 1.15, 0.6, 0.3), PARCHMENT),
    ].map((p) => p.translate(x - 0.4, y, z));
}

/** Three rolled scrolls, piled, each tied with a red ribbon. */
function scrolls(x: number, y: number, z: number): THREE.BufferGeometry[] {
    const roll = (r: number, length: number) => {
        // Spiral cross-section: a ribbon of paper wound two and a half times.
        const shape = new THREE.Shape();
        const turn = (i: number) => (i / 44) * Math.PI * 5;
        const radius = (i: number) => r * (0.28 + (0.72 * i) / 44);
        for (let i = 0; i <= 44; i++) shape[i ? "lineTo" : "moveTo"](Math.cos(turn(i)) * radius(i), Math.sin(turn(i)) * radius(i));
        for (let i = 44; i >= 0; i--) shape.lineTo(Math.cos(turn(i)) * (radius(i) - r * 0.13), Math.sin(turn(i)) * (radius(i) - r * 0.13));
        const paper = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false }).translate(0, 0, -length / 2);
        const ribbon = new THREE.CylinderGeometry(r * 1.06, r * 1.06, 0.3, 18, 1, true).rotateX(Math.PI / 2);
        const core = new THREE.CylinderGeometry(r * 0.3, r * 0.3, length - 0.3, 10).rotateX(Math.PI / 2);
        return merged([tint(paper, PARCHMENT), tint(ribbon, 0x7c150e), tint(core, 0x6f5a38)]);
    };
    return [
        at(roll(0.52, 2.7), -0.55, 0.52, 0, 0, 0.05, 0.4),
        at(roll(0.5, 2.4), 0.5, 0.5, 0.1, 0, -0.08, 2),
        at(roll(0.46, 2.6), -0.02, 1.32, 0, 0, 0.16, 4.4),
    ].map((p) => p.translate(x, y, z));
}

/* ─────────────────────────────── The bookcase ─────────────────────────────── */

type Row = { books: { index: number; x: number; size: Size; lean: number }[]; curio: number | null };

/** Shelves are filled from alternate ends; the last book of a row leans on the others. */
const ROWS: Row[] = CATEGORIES.map((category, row) => {
    const rand = rng(row * 17 + 5);
    const side = row % 2 === 0 ? 1 : -1;
    const inner = W / 2 - POST;
    let edge = -inner + 0.12; // measured from the end the row starts at
    const all = PROJECTS.flatMap((p, index) => (p.category === category ? [index] : []));
    const books = all.map((index, i) => {
        const size = { w: 1.08 + rand() * 0.36, h: 3 + rand() * 0.6, d: 2.4 };
        const last = i === all.length - 1 && i > 0;
        if (last) edge += size.h * Math.sin(LEAN);
        const x = side * (edge + size.w / 2);
        edge += size.w + 0.05;
        return { index, x, size, lean: last ? side * LEAN : 0 };
    });
    return { books, curio: inner - edge > CURIO + 0.6 ? side * (edge + 0.7 + CURIO / 2) : null };
});


const shelfY = (row: number) => BASE + SHELF * (CATEGORIES.length - 1 - row);

export function makeBookcase(): { object: THREE.Group; books: THREE.Group[]; update(time: number): void } {
    const object = new THREE.Group();
    const top = BASE + SHELF * CATEGORIES.length;

    /* Carpentry: the frame in lit oak, what is inside it in darker oak. */
    const planks = tiled(wood([122, 74, 42], 5));
    const frame: THREE.BufferGeometry[] = [], inside: THREE.BufferGeometry[] = [];
    const plank = (list: THREE.BufferGeometry[], w: number, h: number, d: number, x: number, y: number, z: number) => list.push(at(slab(w, h, d), x, y, z));

    for (const s of [-1, 1]) {
        plank(frame, POST, top - 0.5, D, s * (W / 2 - POST / 2), (top - 0.5) / 2 + 0.5, 0);
        plank(frame, 0.16, top - BASE - 1.2, 0.2, s * (W / 2 - POST / 2), (top + BASE) / 2, D / 2 + 0.05); // reed on the post
        for (const z of [-1.3, 1.3]) plank(frame, 1.1, 0.6, 1.1, s * (W / 2 - 0.5), 0.3, z);
    }
    CATEGORIES.forEach((_, row) => plank(frame, W - 2 * POST, BOARD, D - 0.35, 0, shelfY(row) - BOARD / 2, 0.15));
    plank(inside, W - 2 * POST, top - BASE, 0.2, 0, (top + BASE) / 2, -D / 2 + 0.25);
    // The back, as seen when the bookcase is turned round: boards and two battens.
    for (let i = 0; i < 5; i++) plank(frame, (W - 0.1) / 5, top - 0.7, 0.16, ((i - 2) * (W - 0.1)) / 5, (top + 0.5) / 2 + 0.1, -D / 2 + 0.06);
    for (const y of [4, top - 4]) plank(frame, W - 0.4, 0.8, 0.2, 0, y, -D / 2 - 0.1);

    // Cupboard: a closed box, a skirting, two panelled doors.
    plank(inside, W - 2 * POST, BASE - 0.9, D - 0.7, 0, (BASE - 0.9) / 2 + 0.5, 0);
    plank(frame, W - 2 * POST, 0.5, 0.5, 0, 0.75, D / 2 - 0.3);
    const doorW = (W - 2 * POST - 0.2) / 2, doorH = BASE - BOARD - 1.1;
    for (const s of [-1, 1]) {
        const x = (s * (doorW + 0.1)) / 2, y = 1.05 + doorH / 2, z = D / 2 - 0.18, rail = 0.65;
        for (const k of [-1, 1]) {
            plank(frame, rail, doorH, 0.4, x + k * (doorW / 2 - rail / 2), y, z);
            plank(frame, doorW - 2 * rail, rail, 0.4, x, y + k * (doorH / 2 - rail / 2), z);
        }
        plank(inside, doorW - 2 * rail, doorH - 2 * rail, 0.12, x, y, z);
        plank(frame, doorW - 2 * rail - 1.1, doorH - 2 * rail - 1.1, 0.3, x, y, z);
    }

    // Cornice, in steps, under a shallow pediment.
    [[0.5, 0.2, 0.4], [0.35, 0.75, 0.7], [0.5, 1.3, 1], [0.25, 1.7, 1.25]].reduce((y, [h, , out]) => {
        plank(frame, W + out, h, D + out, 0, y + h / 2, 0);
        return y + h;
    }, top);

    object.add(inked(merged(frame), toonSlab(0xffffff, { map: planks }), 3), inked(merged(inside), toonSlab(0x7d736c, { map: planks }), 2));

    /* Brass: knobs, hinges, tags. */
    const brass = [-1, 1].flatMap((s) => [
        at(turned([[0, 0], [0.16, 0], [0.12, 0.16], [0.28, 0.3], [0.26, 0.48], [0, 0.56]], 12), s * 0.5, 3.2, D / 2, Math.PI / 2),
        ...[1.9, 4.3].map((y) => at(slab(0.22, 0.6, 0.14), s * (W / 2 - POST - 0.02), y, D / 2 + 0.04)),
    ]);
    const tag = { w: 2.7, h: 0.7 };
    CATEGORIES.forEach((_, row) => brass.push(at(slab(tag.w, tag.h, 0.14), 0, shelfY(row) - BOARD / 2, D / 2 + 0.04)));
    brass.forEach((g) => g.deleteAttribute("face"));
    object.add(inked(merged(brass), toon(BRASS), 2.2));

    const names = painted(512, 512, (ctx) => {
        const h = 512 / CATEGORIES.length;
        CATEGORIES.forEach((category, i) => {
            ctx.fillStyle = "#b98f4c";
            ctx.fillRect(0, i * h, 512, h);
            ctx.fillStyle = "#8c6a35";
            ctx.fillRect(0, (i + 0.55) * h, 512, 0.45 * h);
            ctx.fillStyle = "#1c120a";
            ctx.font = "700 84px Cinzel";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(category, 256, (i + 0.54) * h, 470);
        });
    });
    const faces = CATEGORIES.map((_, i) => {
        const g = new THREE.PlaneGeometry(tag.w - 0.16, tag.h - 0.16);
        const uv = g.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / CATEGORIES.length);
        return g.translate(0, shelfY(i) - BOARD / 2, D / 2 + 0.12);
    });
    object.add(new THREE.Mesh(merged(faces), toon(0xffffff, { map: names })));

    /* Curios, one per shelf, all in one mesh but the glass. */
    const curios: THREE.BufferGeometry[] = [];
    ROWS.forEach(({ curio }, row) => {
        if (curio === null) return;
        const make = [hourglass, flasks, null, scrolls][row % 4];
        if (!make) return;
        curios.push(...make(curio, shelfY(row), 0.35));
        if (make === hourglass) {
            const glass = new THREE.Mesh(hourglassBulbs(), toon(0x9db5ad, { transparent: true, opacity: 0.32 }));
            glass.position.set(curio, shelfY(row), 0.35);
            object.add(glass);
        }
    });
    if (curios.length) {
        for (const g of curios) for (const name of ["uv", "face"]) g.deleteAttribute(name);
        object.add(inked(merged(curios), toon(0xffffff, { vertexColors: true }), 2));
    }

    /* Books. */
    const sizes: Size[] = [];
    ROWS.forEach((row) => row.books.forEach((b) => (sizes[b.index] = b.size)));
    const atlas = painted(ATLAS.size, ATLAS.size, (ctx) => {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, ATLAS.size, ATLAS.size);
        PROJECTS.forEach((_, i) => paintSpine(ctx, i, sizes[i]));
        paperEdge(ctx);
    });
    const binding = toon(0xffffff, { map: atlas, vertexColors: true });
    const books: THREE.Group[] = [];
    ROWS.forEach((row, r) =>
        row.books.forEach(({ index, x, size, lean }) => {
            const book = makeBook(index, size, binding);
            const back = rng(index + 40)() * 0.25; // pushed in by different amounts
            book.position.set(x, shelfY(r) + (size.w / 2) * Math.abs(Math.sin(lean)), D / 2 - 0.25 - size.d / 2 - back);
            book.rotation.z = lean;
            books[index] = book;
            object.add(book);
        }),
    );
    return { object, books, update: () => {} };
}
