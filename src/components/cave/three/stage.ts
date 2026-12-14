import * as THREE from "three";
import { makeBall } from "./ball";
import { closePages, makeBookcase, openBook, pageView, turnTo, writePages } from "./bookcase";
import { makeCarriedCv } from "./carriedCv";
import { makeCandelabrum, makeRubble } from "./clutter";
import { makeDesk, makeOpenParchment, makeParchment } from "./desk";
import { clock, dispose, lights, setCanvasSize } from "./ink";
import { AIR, floorHeight, makeGrotto, SHAFT } from "./grotto";
import { makeBoulders, makeFern, makeRoots, makeStalactite, makeTotem, makeWeb } from "./nature";
import { makeRaven } from "./raven";
import { makePylon, makeRing, makeShroom } from "./secrets";
import { makeAltar, makeTriptych } from "./triptych";

/*
 * The stage: the study set up at the mouth of a tunnel, seen from a fixed place. An object that is clicked
 * comes to the visitor, who can turn it. The page decides what is focused and tells the stage.
 */

export type Rect = { x: number; y: number; w: number; h: number }; // centre and size, in CSS pixels
export type Stage = {
    /** Size of the canvas, and the part of the screen where a focused object is shown. */
    resize(w: number, h: number, rect: Rect): void;
    focus(id: string | null): void;
    /** Takes a book out of the bookcase, or puts it back. */
    take(index: number | null): void;
    /** How much the torch gives, from 0 to 1. */
    light(level: number): void;
    /** Opens the detail of a skill inside the crystal ball, or closes it. */
    show(skill: string | null): void;
    /** Moves along what is being read, in CSS pixels. */
    scroll(pixels: number): void;
    /** Turns to the next (1) or the previous (-1) page of the book, or panel of the triptych. */
    step(by: number): void;
    dispose(): void;
};

const FOV = 28;
const EYE = new THREE.Vector3(0, 17, 84);
const LOOK_Y = 9.5; // below the middle of the scene: the bottom of the screen belongs to the narrator
const MIN_WIDTH = 30; // what a narrow screen must at least show of the cave; the rest is reached by dragging
const HALF_HALL = 31;
const NEAR = 24; // distance of a focused object
const VEIL = 34; // distance of the dark veil behind it
const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const ease = (t: number) => t * t * (3 - 2 * t);
const damp = (from: number, to: number, speed: number, dt: number) => THREE.MathUtils.lerp(from, to, 1 - Math.exp(-speed * dt));

/** Where the reader is in a book or a triptych: which page, out of how many. Null when there is nothing to turn. */
export type Leaf = { at: number; to: number; of: number } | null;

/** What is looked at in an object: the point in the middle, the size that must fit, and which way to hold it. */
type View = { center: THREE.Vector3; w: number; h: number; turn: THREE.Euler };
/** Narrowest a page may get on screen, in CSS pixels. Under that it overflows, and scrolls. */
const READABLE = 320;

/** An object that can come to the visitor. `center`: the point it turns around. `turn`: how it is first shown; `w`, `h`: what must fit on screen. */
type Actor = {
    object: THREE.Object3D;
    home: { p: THREE.Vector3; q: THREE.Quaternion; s: number };
    view: View;
    min: number; // narrowest it may get on screen, in CSS pixels
    near: number; // 0 at home, 1 in front of the visitor
    wanted: boolean;
    hover: number;
};

export function createStage(canvas: HTMLCanvasElement, on: { pick(id: string): void; hover(id: string | null): void; leaf(leaf: Leaf): void }, phone: boolean): Stage {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(AIR);
    scene.fog = new THREE.Fog(AIR, EYE.z - 4, EYE.z + 66);
    const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 260);
    camera.position.copy(EYE);
    scene.add(camera);

    const { group: lamps, key, fill } = lights();
    if (phone) key.shadow.mapSize.set(1024, 1024);
    scene.add(lamps);
    // Cold light from above and behind for the cave; the warmth comes from the flames.
    key.color.set(0xa9c6e6);
    key.position.set(16, 36, 22);
    fill.color.set(0x7fa3c4);
    fill.groundColor.set(0x26323e);
    const base = { key: 1.15, fill: 0.8 };
    const sky = new THREE.SpotLight(0x9fcdf5, 420, 70, 0.32, 0.5, 1.2);
    sky.position.set(SHAFT.x + 5, 38, SHAFT.z - 3);
    sky.target.position.set(SHAFT.x, 0, SHAFT.z);
    scene.add(sky, sky.target);
    // Held near the object the visitor is looking at.
    const lantern = new THREE.PointLight(0xffc98a, 0, 60, 0.6);
    lantern.position.set(-9, 8, -10);
    camera.add(lantern);

    /* ── The set ── */
    const put = <T extends THREE.Object3D>(object: T, x: number, y: number, z: number, yaw = 0, scale = 1): T => {
        object.position.set(x, y, z);
        object.rotation.y = yaw;
        object.scale.setScalar(scale);
        scene.add(object);
        return object;
    };
    put(makeGrotto(), 0, 0, 0);
    const DESK = { x: -8, z: 5.5, yaw: 0.12 };
    put(makeDesk(), DESK.x, 0, DESK.z, DESK.yaw);
    put(makeCandelabrum(), -21, 0, -0.5, 0.4);
    put(makeRubble(3), 3.5, 0, -7);
    // The cave has been taking the place back for a long time.
    put(makeTotem(2), -29, -0.5, -4, 0.5);
    put(makeTotem(5), 5.5, -0.5, -32, -0.3, 0.8);
    put(makeBoulders(4), 29, -0.4, -8, 0.4);
    put(makeBoulders(9), -33, -0.4, 9, 1.8);
    for (const [seed, x, z, size] of [[1, -27, 10, 1], [2, 32, 11, 1.3], [3, 9, -12, 0.7], [4, 27, -3, 0.8], [5, -24.5, -6, 0.8], [6, 15.5, 16, 0.6]]) put(makeFern(seed), x, floorHeight(x, z), z, seed * 1.3, size);
    for (const [seed, x, y, z] of [[1, -25, 32, 6], [2, 21, 33, 4], [3, 5, 27, -16]]) put(makeRoots(seed), x, y, z, seed);
    for (const [seed, x, y, z] of [[1, -32, 32, 2], [2, 12, 31, -14], [3, 30, 32, -2]]) put(makeStalactite(seed), x, y, z, seed);
    put(makeWeb(1), -20, 25, -5, 0.3, 1.2);
    put(makeWeb(2), 25.5, 22.5, -2, -0.4);

    const fires = [
        { at: [-21, 18, 2], power: 60 },
        { at: [DESK.x - 6, 12, 8], power: 55 },
    ].map(({ at, power }) => {
        const light = new THREE.PointLight(0xff9a4a, power, 34, 1.25);
        light.position.set(at[0], at[1], at[2]);
        light.userData.power = power;
        scene.add(light);
        return light;
    });

    const bookcase = makeBookcase();
    const ball = makeBall();
    const triptych = makeTriptych();
    put(makeAltar(), SHAFT.x, 0, SHAFT.z, -0.12);
    const raven = makeRaven();
    const parchment = put(makeParchment(), DESK.x, 0, DESK.z, DESK.yaw);
    parchment.userData.id = "parchment";
    const page = makeOpenParchment();

    const actor = (object: THREE.Object3D, x: number, y: number, z: number, yaw: number, turn: [number, number], scale = 1, from = 0, min = 0): Actor => {
        put(object, 0, 0, 0);
        const box = new THREE.Box3().setFromObject(object);
        box.min.y = Math.max(box.min.y, from);
        const size = box.getSize(new THREE.Vector3());
        put(object, x, y, z, yaw, scale);
        return {
            object,
            home: { p: object.position.clone(), q: object.quaternion.clone(), s: scale },
            view: { center: box.getCenter(new THREE.Vector3()), w: Math.hypot(size.x, size.z * 0.6), h: size.y, turn: new THREE.Euler(turn[0], turn[1], 0) },
            min,
            near: 0,
            wanted: false,
            hover: 0,
        };
    };
    const actors: Record<string, Actor> = {
        bookcase: actor(bookcase.object, -9, 0, -5.5, 0.12, [0.02, -0.1], 1, 0, READABLE),
        ball: actor(ball.object, DESK.x + 7 * Math.cos(DESK.yaw), 7.5, DESK.z - 7 * Math.sin(DESK.yaw), 0, [0.1, 0]),
        triptych: actor(triptych.object, SHAFT.x + 0.17, 5.03, SHAFT.z - 1.4, -0.12, [0, 0]),
        raven: actor(raven.object, 24, 0, 5, -0.35, [0.02, -0.1], 0.84, 7.5), // framed on the bird, not on its post
    };
    for (const [id, a] of Object.entries(actors)) a.object.userData.id = id;
    actors.ball.view.w = 4.6; // round: it needs no room to turn
    // Left there by visitors from other worlds.
    const secrets = { ring: makeRing(), pylon: makePylon(), shroom: makeShroom() };
    put(secrets.ring.object, 8.2, 0, 9, 0.3);
    put(secrets.pylon.object, 10.2, 1.5, -24, 0.4, 0.9);
    put(secrets.shroom.object, -23, floorHeight(-23, 8.5), 8.5, 0.2, 0.85);
    for (const [id, s] of Object.entries(secrets)) s.object.userData.id = id;
    const ballLight = new THREE.PointLight(0x9a5cff, 14, 12, 1.2);
    ballLight.position.set(DESK.x + 7, 11, 9);
    scene.add(ballLight);

    page.object.visible = false;
    camera.add(page.object);

    const veil = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0x060403, transparent: true, opacity: 0, depthWrite: false }));
    veil.position.z = -VEIL;
    veil.raycast = () => {};
    camera.add(veil);

    const carried = phone ? null : makeCarriedCv();
    if (carried) {
        carried.userData.id = "cv";
        camera.add(carried);
    }

    /* ── State ── */
    const size = { w: 1, h: 1 };
    let rect: Rect = { x: 0.5, y: 0.5, w: 1, h: 1 };
    let focused: string | null = null;
    let level = 1;
    const spin = { yaw: 0, pitch: 0, speed: 0 }; // how the visitor holds the object
    const pan = { x: 0, goal: phone ? -3 : 0 };
    const pointer = { x: 0, y: 0 };
    const hover = { id: null as string | null, dirty: false, px: 0, py: 0 };
    const reading = { near: 0, offset: 0, goal: 0, window: 1, perUnit: 1 };

    /* Books leave their shelf for the scene, and go back to it. */
    type Out = { book: THREE.Group; index: number; place: THREE.Matrix4; near: number; open: number; wanted: boolean; page: number; spread: number; view: View };
    const out: Out[] = [];
    const inHand = () => out.find((b) => b.wanted);
    const shelved = bookcase.books.map((b) => b.position.z);
    let panel = 1; // of the triptych, when they are read one at a time
    let wings = 0; // 1 when they are open
    /** How far down an object too tall for the screen has been scrolled, and how much of it is out of sight. */
    const tall = { y: 0, goal: 0, over: 0 };
    const single = (pages: number) => rect.w * 0.92 < pages * READABLE * 0.94;

    const tell = () => {
        const b = inHand();
        if (b) {
            const of = b.book.userData.pages as number;
            if (of <= 2 && !single(2)) on.leaf(null);
            else on.leaf(single(2) ? { at: b.page, to: b.page, of } : { at: b.page & ~1, to: b.page | 1, of });
        } else on.leaf(focused === "triptych" && single(3) ? { at: panel, to: panel, of: 3 } : null);
    };
    const step = (by: number) => {
        const b = inHand();
        tall.goal = 0;
        if (b) {
            const next = single(2) ? b.page + by : (b.page & ~1) + by * 2;
            if (next >= 0 && next < (b.book.userData.pages as number)) b.page = next;
        } else if (focused === "triptych") panel = THREE.MathUtils.clamp(panel + by, 0, 2);
        tell();
    };
    /** Brings a view closer to another one. */
    const glide = (view: View, to: View, dt: number) => {
        const k = still ? 1 : 1 - Math.exp(-9 * dt);
        view.center.lerp(to.center, k);
        view.w = THREE.MathUtils.lerp(view.w, to.w, k);
        view.h = THREE.MathUtils.lerp(view.h, to.h, k);
        view.turn.setFromQuaternion(q.setFromEuler(view.turn).slerp(q2.setFromEuler(to.turn), k));
    };

    const unitsPerPixel = (distance: number) => (2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / size.h;
    /** A point of the screen, at some distance in front of the camera, in world space. */
    const onScreen = (px: number, py: number, distance: number) => {
        const k = unitsPerPixel(distance);
        return camera.localToWorld(new THREE.Vector3((px - size.w / 2) * k, (size.h / 2 - py) * k, -distance));
    };
    const v = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), m = new THREE.Matrix4();
    const held = (turn: THREE.Euler) => {
        camera.getWorldQuaternion(q);
        q.multiply(q2.setFromEuler(e.set(spin.pitch, spin.yaw, 0, "XYZ")));
        return q.multiply(q2.setFromEuler(turn));
    };
    /** Puts an object between its home and the visitor's hands. */
    const carry = (object: THREE.Object3D, from: { p: THREE.Vector3; q: THREE.Quaternion; s: number }, { center, w, h, turn }: View, near: number, min: number) => {
        const k = ease(near);
        const start = center.clone().multiplyScalar(from.s).applyQuaternion(from.q).add(from.p);
        const perPixel = unitsPerPixel(NEAR);
        const scale = Math.max(Math.min((rect.w * perPixel * 0.92) / w, (rect.h * perPixel * 0.94) / h), (min * perPixel) / w);
        if (min) tall.over = Math.max(0, (h * scale) / perPixel - rect.h * 0.94);
        const at = start.lerp(onScreen(rect.x, rect.y + (min ? tall.over / 2 - tall.y : 0), NEAR), k);
        object.quaternion.copy(from.q).slerp(held(turn), k);
        const s = THREE.MathUtils.lerp(from.s, scale, k);
        object.scale.setScalar(s);
        object.position.copy(at).sub(v.copy(center).multiplyScalar(s).applyQuaternion(object.quaternion));
    };

    /* ── Pointer ── */
    const ray = new THREE.Raycaster();
    /** What lies under a point of the screen: the id of an object on the stage, or of a part of the focused one. */
    const under = (x: number, y: number): string | null => {
        ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
        const book = inHand()?.book;
        for (const hit of ray.intersectObjects(book ? [book] : scene.children, true)) {
            let pick: string | null = null, id: string | null = null;
            for (let o: THREE.Object3D | null = hit.object; o; o = o.parent) {
                if (!o.visible) pick = id = "";
                pick ??= (o.userData.pick as string) ?? null;
                id ??= (o.userData.id as string) ?? null;
            }
            if (pick === "" || id === "") continue; // hidden
            if (id === "cv") return "cv";
            if (book) return pick?.startsWith("book:") ? "self:book" : (pick ?? "self:book");
            if (focused === null) return id ?? pick;
            if (id === focused) return pick ?? `self:${id}`;
        }
        return null;
    };
    let drag: { x: number; y: number; lastX: number; lastY: number; moved: boolean } | null = null;
    const local = (event: PointerEvent) => {
        const box = canvas.getBoundingClientRect();
        return [event.clientX - box.left, event.clientY - box.top];
    };
    const onDown = (event: PointerEvent) => {
        if (!event.isPrimary) return;
        const [x, y] = local(event);
        drag = { x, y, lastX: x, lastY: y, moved: false };
        canvas.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
        if (!event.isPrimary) return;
        const [x, y] = local(event);
        if (event.pointerType === "mouse") {
            pointer.x = (x / size.w) * 2 - 1;
            pointer.y = (y / size.h) * 2 - 1;
            Object.assign(hover, { dirty: !drag, px: x, py: y });
        }
        if (!drag) return;
        const dx = x - drag.lastX, dy = y - drag.lastY;
        if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 7) return;
        drag.moved = true;
        Object.assign(drag, { lastX: x, lastY: y });
        if (focused === "parchment") reading.goal -= dy / reading.perUnit;
        else if (tall.over > 0) {
            tall.goal -= dy;
            spin.yaw += dx * 0.004;
        }
        else if (focused && focused !== "hole") {
            spin.yaw += dx * 0.009;
            spin.speed = THREE.MathUtils.clamp(dx * 0.4, -2.5, 2.5);
            spin.pitch = THREE.MathUtils.clamp(spin.pitch + dy * 0.006, -0.9, 0.9);
        } else pan.goal -= dx * unitsPerPixel(EYE.z);
    };
    const onUp = (event: PointerEvent) => {
        if (!drag || !event.isPrimary) return;
        const { moved } = drag;
        const [endX, endY] = local(event);
        const dx = endX - drag.x, dy = endY - drag.y;
        drag = null;
        if (moved) {
            // A swipe across something that has pages turns them.
            if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy) && (inHand() || (focused === "triptych" && single(3)))) step(dx < 0 ? 1 : -1);
            return;
        }
        const hit = under(...(local(event) as [number, number]));
        if (hit === "self:raven") raven.caw();
        else if (hit === "page:next" || hit === "page:prev") step(hit === "page:next" ? 1 : -1);
        else if (hit?.startsWith("panel:")) {
            panel = Number(hit.slice(6));
            tall.goal = 0;
            tell();
        } else if (hit && !hit.startsWith("self:")) {
            secrets[hit as keyof typeof secrets]?.touch();
            on.pick(hit);
        }
        else if (!hit && focused) on.pick("away");
    };
    const onLeave = () => {
        Object.assign(pointer, { x: 0, y: 0 });
        setHover(null);
    };
    const onWheel = (event: WheelEvent) => {
        event.preventDefault();
        scroll(event.deltaMode ? event.deltaY * 30 : event.deltaY);
    };
    const scroll = (pixels: number) => {
        if (focused === "parchment") reading.goal += pixels / reading.perUnit;
        else tall.goal += pixels;
    };
    const setHover = (id: string | null) => {
        canvas.style.cursor = id && !id.startsWith("self:") && !(id.startsWith("panel:") && !single(3)) ? "pointer" : "grab";
        const shown = focused === null || (id?.startsWith("book:") && !inHand()) ? id : null;
        if (shown === hover.id) return;
        hover.id = shown;
        on.hover(shown);
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", () => (drag = null));
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    /* ── Every frame ── */
    let last = performance.now();
    const frame = (now: number) => {
        const dt = THREE.MathUtils.clamp((now - last) / 1000, 0, 0.05);
        last = now;
        if (!still) clock.value += dt;
        const t = clock.value;

        // The visitor leans with the pointer, pans by dragging, and steps up to the tunnel.
        const half = unitsPerPixel(EYE.z) * size.w * 0.5;
        const reach = Math.max(0, HALF_HALL - half);
        pan.goal = THREE.MathUtils.clamp(pan.goal, -reach, reach);
        const leaving = focused === "hole";
        pan.x = damp(pan.x, leaving ? 10 : pan.goal, 5, dt);
        const lean = still || focused ? 0 : 1;
        camera.position.x = damp(camera.position.x, pan.x + pointer.x * 2.2 * lean, 4, dt);
        camera.position.y = damp(camera.position.y, EYE.y - pointer.y * 0.9 * lean - (leaving ? 4 : 0), 4, dt);
        camera.position.z = damp(camera.position.z, leaving ? 40 : EYE.z, 3, dt);
        camera.lookAt(camera.position.x * 0.35 + pan.x * 0.65, LOOK_Y, leaving ? -30 : 0);
        camera.updateMatrixWorld();

        // Let go, a turned object keeps some of its momentum, then sways.
        if (!drag) {
            spin.yaw += spin.speed * dt;
            spin.speed = damp(spin.speed, 0, 3, dt);
        }

        const bookOut = out.some((b) => b.wanted);
        // What is read comes back to face the reader.
        if (!drag && (bookOut || focused === "triptych")) {
            spin.speed = 0;
            spin.yaw = damp(spin.yaw, 0, 5, dt);
            spin.pitch = damp(spin.pitch, 0, 5, dt);
        }
        tall.goal = THREE.MathUtils.clamp(tall.goal, 0, tall.over);
        tall.y = damp(tall.y, tall.goal, 12, dt);
        tall.over = 0;
        const one = single(3), [left, , right] = triptych.panels;
        if (actors.triptych.wanted) {
            const p = triptych.panels[panel];
            const facing = new THREE.Euler();
            actors.triptych.min = one ? READABLE : 0;
            glide(actors.triptych.view, one ? { ...p, turn: facing } : { center: triptych.panels[1].center, w: right.center.x - left.center.x + right.w, h: p.h * 1.05, turn: facing }, dt);
        }
        wings = THREE.MathUtils.clamp(wings + (actors.triptych.wanted && actors.triptych.near > 0.4 ? dt : -dt) / (still ? 0.01 : 0.8), 0, 1);
        triptych.open(ease(wings));
        // The back of a bookcase is of no use to anyone.
        if (focused === "bookcase" && !bookOut) spin.yaw = THREE.MathUtils.clamp(spin.yaw, -0.7, 1.2);
        for (const [id, a] of Object.entries(actors)) {
            const goal = a.wanted && !(id === "bookcase" && bookOut) ? 1 : 0;
            a.near = THREE.MathUtils.clamp(a.near + (goal ? dt : -dt) / (still ? 0.01 : 0.9), 0, 1);
            a.hover = damp(a.hover, hover.id === id ? 1 : 0, 10, dt);
            carry(a.object, { ...a.home, s: a.home.s * (1 + 0.035 * a.hover) }, a.view, a.near, a.wanted ? a.min : 0);
        }
        // The book under the pointer comes a little out of the row.
        bookcase.books.forEach((b, i) => {
            if (b.parent === bookcase.object) b.position.z = damp(b.position.z, shelved[i] + (hover.id === `book:${i}` ? 0.7 : 0), 12, dt);
        });
        bookcase.object.updateMatrixWorld(true);
        for (let i = out.length - 1; i >= 0; i--) {
            const b = out[i];
            b.near = THREE.MathUtils.clamp(b.near + (b.wanted ? dt : -dt) / (still ? 0.01 : 0.9), 0, 1);
            b.open = THREE.MathUtils.clamp(b.open + (b.wanted && b.near > 0.75 ? dt : -dt * 2) / 0.8, 0, 1);
            const k = ease(b.open);
            openBook(b.book, k);
            const from = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 };
            m.multiplyMatrices(bookcase.object.matrixWorld, b.place).decompose(from.p, from.q, v);
            from.s = v.x;
            const goal = b.page >> 1;
            b.spread = still ? goal : b.spread + THREE.MathUtils.clamp(goal - b.spread, -dt / 0.7, dt / 0.7);
            turnTo(b.book, b.spread);
            const alone = single(2);
            if (b.open > 0) glide(b.view, pageView(b.book, alone ? ((b.page & 1) as 0 | 1) : null), dt);
            carry(b.book, from, b.view, b.near, b.wanted && b.open > 0 ? (alone ? READABLE : 2 * READABLE * 0.94) : 0);
            if (!b.wanted && b.near === 0) {
                openBook(b.book, 0);
                closePages(b.book);
                bookcase.object.add(b.book);
                b.place.decompose(b.book.position, b.book.quaternion, b.book.scale);
                out.splice(i, 1);
            }
        }

        // The parchment leaves the desk and unrolls in the hands.
        const reads = focused === "parchment";
        reading.near = THREE.MathUtils.clamp(reading.near + (reads ? dt : -dt) / (still ? 0.01 : 0.8), 0, 1);
        page.object.visible = reading.near > 0;
        parchment.visible = reading.near < 0.15;
        if (page.object.visible) {
            const k = ease(reading.near), perPixel = unitsPerPixel(NEAR);
            const width = Math.min(540, rect.w * 0.9, rect.h * 1.3) * perPixel;
            const scale = width / 10;
            reading.perUnit = scale / perPixel;
            reading.window = (rect.h * 0.8) / reading.perUnit;
            reading.goal = THREE.MathUtils.clamp(reading.goal, 0, Math.max(0, page.length - reading.window));
            reading.offset = damp(reading.offset, reading.goal, 12, dt);
            page.show(reading.offset, Math.max(0.4, reading.window * ease(Math.max(0, reading.near * 2 - 1))));
            page.object.scale.setScalar(scale * (0.35 + 0.65 * k));
            page.object.position.set((rect.x - size.w / 2) * perPixel, (size.h / 2 - rect.y) * perPixel - (1 - k) * 7, -NEAR);
            page.object.rotation.set(0.05 - pointer.y * 0.05, pointer.x * 0.16 + (still ? 0 : Math.sin(t * 0.6) * 0.02), 0);
        }

        const near = Math.max(reading.near, ...Object.values(actors).map((a) => a.near), ...out.map((b) => b.near));
        (veil.material as THREE.MeshBasicMaterial).opacity = 0.84 * ease(near);
        veil.visible = near > 0;

        if (carried) {
            const lift = hover.id === "cv" ? 1 : 0;
            carried.userData.lift = damp((carried.userData.lift as number) ?? 0, lift, 8, dt);
            const perPixel = unitsPerPixel(NEAR), s = (210 * perPixel) / 10;
            carried.scale.setScalar(s);
            carried.position.set((size.w / 2 - 105) * perPixel, (-size.h / 2 + 10 + (carried.userData.lift as number) * 34) * perPixel, -NEAR);
            carried.rotation.set(0.5, 0.5 + (still ? 0 : Math.sin(t * 0.8) * 0.08), -0.25);
            carried.visible = focused === null;
        }

        // The torch carried by the visitor lights the study; the candles only flicker.
        const glow = THREE.MathUtils.lerp(level, Math.max(level, 0.85), near);
        key.intensity = damp(key.intensity, base.key * (0.12 + 0.88 * glow), 3, dt);
        fill.intensity = damp(fill.intensity, base.fill * (0.2 + 0.8 * glow), 3, dt);
        fires.forEach((f, i) => (f.intensity = (f.userData.power as number) * (1 + Math.sin(t * 9 + i * 2) * 0.08 + Math.sin(t * 23 + i) * 0.05) * (0.25 + 0.75 * level)));

        lantern.intensity = 26 * ease(near);

        ball.update(t, camera);
        triptych.update(t);
        raven.update(t);
        for (const s of Object.values(secrets)) s.update(t);
        bookcase.update(t);
        if (hover.dirty) {
            hover.dirty = false;
            setHover(under(hover.px, hover.py));
        }
        renderer.render(scene, camera);
    };
    renderer.setAnimationLoop(frame);

    const putBack = () => out.forEach((b) => (b.wanted = false));
    return {
        resize(w, h, r) {
            if (w === size.w && h === size.h && r.x === rect.x && r.y === rect.y && r.w === rect.w && r.h === rect.h) return;
            Object.assign(size, { w, h });
            rect = r;
            tell();
            renderer.setSize(w, h, false);
            setCanvasSize(w, h);
            camera.aspect = w / h;
            const narrow = 2 * Math.atan(MIN_WIDTH / 2 / (EYE.z) / camera.aspect);
            camera.fov = Math.max(FOV, THREE.MathUtils.radToDeg(narrow));
            camera.updateProjectionMatrix();
        },
        focus(id) {
            if (id === focused) return;
            focused = id;
            putBack();
            setHover(null);
            Object.assign(spin, { yaw: 0, pitch: 0, speed: 0 });
            for (const [name, a] of Object.entries(actors)) a.wanted = name === id;
            ball.focus(id === "ball");
            panel = 1;
            Object.assign(tall, { y: 0, goal: 0 });
            tell();
            if (id === "parchment") reading.offset = reading.goal = 0;
        },
        take(index) {
            if (inHand()?.index === index) return;
            putBack();
            Object.assign(tall, { y: 0, goal: 0 });
            Object.assign(spin, { yaw: 0, pitch: 0, speed: 0 });
            if (index === null) return tell();
            const back = out.find((b) => b.index === index);
            if (back) Object.assign(back, { wanted: true, page: single(2) ? 1 : 0 });
            else {
                const book = bookcase.books[index];
                void writePages(book, index);
                book.updateMatrix();
                const { h, d } = book.userData.size as { h: number; d: number };
                out.push({ book, index, place: book.matrix.clone(), near: 0, open: 0, wanted: true, page: single(2) ? 1 : 0, spread: 0, view: { center: new THREE.Vector3(0, h / 2, 0), w: d * 1.06, h, turn: new THREE.Euler(0.12, -Math.PI / 2 + 0.12, 0) } });
                scene.attach(book);
            }
            tell();
        },
        light(value) {
            level = value;
        },
        show(skill) {
            ball.show(skill);
        },
        scroll,
        step,
        dispose() {
            renderer.setAnimationLoop(null);
            dispose(scene);
            renderer.dispose();
        },
    };
}
