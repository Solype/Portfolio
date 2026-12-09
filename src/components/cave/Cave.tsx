import { ComponentType, useEffect, useMemo, useRef, useState } from "react";
import Dialogue from "./Dialogue";
import { exitPages } from "./story";
import { rock } from "./texture";
import { Billboard, Book, CEILING_HEIGHT, cinzel, CrystalBall, Fountain, Group, Hole, Plane, Raven, Rock, Scroll, Stele, Torch, ViewProps, WALK_MS, Yaw } from "./props";

const FONTS = "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=IM+Fell+English:ital@0;1&display=swap";

// World units are CSS pixels: x right, y down, z towards the entrance. The floor is at y = FLOOR.
const FLOOR = 260;
const CEILING = FLOOR - CEILING_HEIGHT;
const ROOM = { left: -850, right: 850, back: -1450, front: 450 };
const PERSPECTIVE = 700;

type PropId = "fountain" | "stele" | "ball" | "book" | "scroll" | "raven" | "hole";
/** focus: where the visitor looks when standing at the prop: centre height above the floor, how far it sticks out (dz), how steeply to look down (tilt) and the size to fit on screen. */
type Prop = { id: PropId; label: string; x: number; z: number; face: number; View: ComponentType<ViewProps>; focus: { y: number; dz?: number; tilt: number; w: number; h: number } };

// face: the direction the prop looks at, in degrees (0 = towards the entrance).
const PROPS: Prop[] = [
    { id: "fountain", label: "Fountain · About me", x: 0, z: -560, face: 0, View: Fountain, focus: { y: 80, tilt: 58, w: 360, h: 330 } },
    { id: "stele", label: "Carved stele · My journey", x: -600, z: -980, face: 32, View: Stele, focus: { y: 330, dz: 30, tilt: 0, w: 500, h: 690 } },
    { id: "ball", label: "Crystal ball · Skills", x: 580, z: -940, face: -38, View: CrystalBall, focus: { y: 340, tilt: 0, w: 420, h: 440 } },
    { id: "book", label: "Book · Projects", x: -120, z: -1260, face: 4, View: Book, focus: { y: 215, dz: 14, tilt: 55, w: 640, h: 500 } },
    { id: "scroll", label: "Scroll · CV", x: 420, z: -1446, face: 0, View: Scroll, focus: { y: 420, tilt: 0, w: 520, h: 740 } },
    { id: "raven", label: "Raven · Contact", x: 690, z: -400, face: -65, View: Raven, focus: { y: 250, tilt: 0, w: 380, h: 500 } },
    { id: "hole", label: "Hole · Way out", x: ROOM.left + 2, z: -420, face: 90, View: Hole, focus: { y: 150, tilt: 6, w: 380, h: 360 } },
];

const ROCKS: { x: number; z: number; w: number; h: number; kind: "boulder" | "stalagmite" | "stalactite" }[] = [
    { x: -780, z: -1300, w: 260, h: 200, kind: "boulder" },
    { x: 780, z: -1250, w: 220, h: 300, kind: "stalagmite" },
    { x: -760, z: -100, w: 200, h: 150, kind: "boulder" },
    { x: 790, z: 0, w: 160, h: 260, kind: "stalagmite" },
    { x: -40, z: -1400, w: 180, h: 140, kind: "boulder" },
    { x: 620, z: -1380, w: 120, h: 180, kind: "stalagmite" },
    { x: -200, z: -150, w: 90, h: 260, kind: "stalactite" },
    { x: 380, z: -200, w: 110, h: 300, kind: "stalactite" },
    { x: -520, z: -1200, w: 80, h: 220, kind: "stalactite" },
    { x: 520, z: -300, w: 100, h: 240, kind: "stalactite" },
    { x: -420, z: -700, w: 70, h: 180, kind: "stalactite" },
];

const TORCHES = [
    { x: ROOM.left + 2, z: -1050, face: 90 },
    { x: ROOM.right - 2, z: -1250, face: -90 },
    { x: -620, z: ROOM.back + 2, face: 0 },
];

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
type Pose = { x: number; y: number; z: number; yaw: number; pitch: number };

/** Camera standing at (x, y, z) and looking at a point. */
function lookAt(x: number, y: number, z: number, tx: number, ty: number, tz: number): Pose {
    const dx = tx - x, dy = ty - y, dz = tz - z;
    return { x, y, z, yaw: deg(Math.atan2(dx, -dz)), pitch: -deg(Math.atan2(dy, Math.hypot(dx, dz))) };
}

const HOME = lookAt(0, FLOOR - 310, 420, 0, FLOOR - 120, -700);

/** Where the visitor stands to use a prop: straight in front of its surface, close enough for it to fill the screen. */
function poseFor(p: Prop, vw: number, vh: number): Pose {
    const { y, dz = 0, tilt, w, h } = p.focus;
    const f = rad(p.face), t = rad(tilt);
    const cx = p.x + Math.sin(f) * dz, cy = FLOOR - y, cz = p.z + Math.cos(f) * dz;
    const d = Math.max((w * PERSPECTIVE) / (0.88 * vw), (h * PERSPECTIVE) / (0.86 * vh));
    return lookAt(cx + Math.sin(f) * Math.cos(t) * d, cy - Math.sin(t) * d, cz + Math.cos(f) * Math.cos(t) * d, cx, cy, cz);
}

function Room() {
    const width = ROOM.right - ROOM.left, depth = ROOM.front - ROOM.back, midZ = (ROOM.front + ROOM.back) / 2, midY = (FLOOR + CEILING) / 2;
    const stone = rock([92, 82, 72], 7, 5);
    const wall = `linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 45%, rgba(0,0,0,0.55) 100%), url(${stone}) 0 0 / 320px`;
    return (
        <>
            <Plane y={FLOOR} z={midZ} w={width} h={depth} rotate="rotateX(90deg)" style={{ background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0.25), rgba(0,0,0,0.8) 75%), url(${rock([78, 70, 62], 3, 3)}) 0 0 / 260px` }} />
            <Plane y={CEILING} z={midZ} w={width} h={depth} rotate="rotateX(-90deg)" style={{ background: `linear-gradient(rgba(0,0,0,0.82), rgba(0,0,0,0.82)), url(${stone}) 0 0 / 400px` }} />
            <Plane y={midY} z={ROOM.back} w={width} h={CEILING_HEIGHT} style={{ background: wall }} />
            <Plane x={ROOM.left} y={midY} z={midZ} w={depth} h={CEILING_HEIGHT} rotate="rotateY(90deg)" style={{ background: wall }} />
            <Plane x={ROOM.right} y={midY} z={midZ} w={depth} h={CEILING_HEIGHT} rotate="rotateY(-90deg)" style={{ background: wall }} />
            <Plane y={midY} z={ROOM.front} w={width} h={CEILING_HEIGHT} rotate="rotateY(180deg)" style={{ background: wall }} />
        </>
    );
}

export default function Cave({ onClassic, onTerminal }: { onClassic: () => void; onTerminal: () => void }) {
    const [focus, setFocus] = useState<PropId | null>(null);
    const [walking, setWalking] = useState(false);
    const [hover, setHover] = useState<string | null>(null);
    const [moved, setMoved] = useState(false);
    const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight });
    const timer = useRef<ReturnType<typeof setTimeout>>();
    const lastYaw = useRef(HOME.yaw);

    useEffect(() => {
        if (document.querySelector(`link[href="${FONTS}"]`)) return;
        document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONTS }));
    }, []);

    useEffect(() => {
        const fit = () => setView({ w: window.innerWidth, h: window.innerHeight });
        window.addEventListener("resize", fit);
        return () => window.removeEventListener("resize", fit);
    }, []);

    const walkTo = (id: PropId | null) => {
        if (id === focus) return;
        clearTimeout(timer.current);
        setFocus(id);
        setMoved(true);
        setWalking(true);
        timer.current = setTimeout(() => setWalking(false), WALK_MS);
    };

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && focus && focus !== "hole" && walkTo(null);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    const prop = PROPS.find((p) => p.id === focus);
    const pose = useMemo(() => {
        const p = prop ? poseFor(prop, view.w, view.h) : HOME;
        // Turn the short way round: pick the yaw closest to the previous one.
        const yaw = p.yaw + 360 * Math.round((lastYaw.current - p.yaw) / 360);
        lastYaw.current = yaw;
        return { ...p, yaw };
    }, [prop, view]);
    const camera = `translateZ(${PERSPECTIVE}px) rotateX(${pose.pitch}deg) rotateY(${pose.yaw}deg) translate3d(${-pose.x}px, ${-pose.y}px, ${-pose.z}px)`;

    return (
        <div
            className="fixed inset-0 z-50 overflow-hidden bg-black text-stone-200 font-['IM_Fell_English',serif] select-none"
            onClick={(e) => e.target === e.currentTarget && focus && walkTo(null)}
        >
            {/* Shared SVG paint: rock pattern and shading for sprites, rippling for words under water. */}
            <svg className="absolute w-0 h-0" aria-hidden>
                <defs>
                    <pattern id="cave-rock" patternUnits="userSpaceOnUse" width="128" height="128">
                        <image href={rock([110, 98, 86], 19, 5, 128)} width="128" height="128" />
                    </pattern>
                    <linearGradient id="cave-shade" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#fff" stopOpacity="0.08" />
                        <stop offset="0.5" stopColor="#000" stopOpacity="0.35" />
                        <stop offset="1" stopColor="#000" stopOpacity="0.8" />
                    </linearGradient>
                    <filter id="cave-ripple">
                        <feTurbulence type="fractalNoise" baseFrequency="0.015 0.06" numOctaves="2" seed="4">
                            <animate attributeName="baseFrequency" dur="8s" values="0.015 0.06;0.02 0.075;0.015 0.06" repeatCount="indefinite" />
                        </feTurbulence>
                        <feDisplacementMap in="SourceGraphic" scale="5" />
                    </filter>
                </defs>
            </svg>

            <Yaw.Provider value={pose.yaw}>
                <div className="absolute inset-0 pointer-events-none" style={{ perspective: PERSPECTIVE }}>
                    <div className={`absolute inset-0 ${walking ? "animate-[walk_0.45s_ease-in-out_infinite]" : ""}`} style={{ transformStyle: "preserve-3d" }}>
                        <div className="absolute left-1/2 top-1/2" style={{ transformStyle: "preserve-3d", transform: camera, transition: `transform ${WALK_MS}ms ease-in-out` }}>
                            <Room />
                            {TORCHES.map((t) => (
                                <Group key={`${t.x}${t.z}`} transform={`translate3d(${t.x}px, ${FLOOR}px, ${t.z}px) rotateY(${t.face}deg)`}>
                                    <Torch />
                                </Group>
                            ))}
                            {ROCKS.map((r) => (
                                <Group key={`${r.x}${r.z}`} transform={`translate3d(${r.x}px, ${r.kind === "stalactite" ? CEILING : FLOOR}px, ${r.z}px)`}>
                                    <Billboard face={0}>
                                        <Rock {...r} />
                                    </Billboard>
                                </Group>
                            ))}
                            {PROPS.map((p) => (
                                <div
                                    key={p.id}
                                    role="button"
                                    tabIndex={0}
                                    aria-label={p.label}
                                    onClick={() => focus !== p.id && walkTo(p.id)}
                                    onKeyDown={(e) => e.key === "Enter" && walkTo(p.id)}
                                    onPointerEnter={() => setHover(p.label)}
                                    onPointerLeave={() => setHover(null)}
                                    className={`absolute left-0 top-0 pointer-events-auto outline-none ${focus === p.id ? "" : "cursor-pointer hover:[&_*]:brightness-125"}`}
                                    style={{ transformStyle: "preserve-3d", transform: `translate3d(${p.x}px, ${FLOOR}px, ${p.z}px) rotateY(${p.face}deg)` }}
                                >
                                    <p.View focused={focus === p.id && !walking} face={p.face} />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </Yaw.Provider>

            {/* Firelight, vignette and embers: over the scene, never catching clicks. */}
            <div className="pointer-events-none absolute inset-0 animate-[flicker_3s_ease-in-out_infinite] bg-[radial-gradient(ellipse_at_50%_80%,rgba(251,146,60,0.08),transparent_60%)]" />
            <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_220px_rgba(0,0,0,0.95)]" />
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {Array.from({ length: 12 }, (_, i) => (
                    <span
                        key={i}
                        className="absolute bottom-[-10px] w-1 h-1 rounded-full bg-amber-400 shadow-[0_0_6px_2px_rgba(251,146,60,0.7)] animate-[ember_linear_infinite]"
                        style={{ left: `${(i * 37) % 100}%`, animationDuration: `${8 + (i % 5) * 2}s`, animationDelay: `${-(i * 1.7)}s` }}
                    />
                ))}
            </div>

            <p className={`${cinzel} pointer-events-none absolute bottom-5 inset-x-0 text-center text-sm tracking-wider text-amber-100/70 [text-shadow:0_0_8px_#000]`}>
                {hover && focus === null
                    ? hover
                    : focus && focus !== "hole"
                      ? "Esc or click the darkness to step back"
                      : !moved
                        ? "Click on something to walk to it"
                        : ""}
            </p>

            {focus === "hole" && !walking && <Dialogue pages={exitPages({ terminal: onTerminal, classic: onClassic, stay: () => walkTo(null) })} onLeave={() => walkTo(null)} />}
        </div>
    );
}
