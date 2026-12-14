import { ComponentType, memo, PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Bookcase from "./Bookcase";
import { Desk, DESK, Parchment } from "./Desk";
import Dialogue from "./Dialogue";
import { Narrator, Places, StepBack, Torchlight } from "./Hud";
import Raven from "./Raven";
import { CarriedCv, UnrolledCv } from "./Resume";
import { Banner, Beam, Candelabrum, Chain, Placed, Remains, Rock, Rug, Torch } from "./scenery";
import Sheet from "./Sheet";
import { exitPages, NARRATION } from "./story";
import { INK, inkFrame, masonry } from "./texture";
import { Billboard, CEILING_HEIGHT, CrystalBall, Fountain, Hole, Lite, Plane, ViewProps, WALK_MS, Yaw } from "./props";

const FONTS = "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Grenze+Gotisch:wght@600&family=IM+Fell+English:ital@0;1&display=swap";

// World units are CSS pixels: x right, y down, z towards the entrance. The floor is at y = FLOOR.
// Scale: one unit is about 0.53 cm. The visitor's eyes are at EYES (1.65 m), the ceiling at 3.2 m.
const FLOOR = 260;
const CEILING = FLOOR - CEILING_HEIGHT;
const ROOM = { left: -540, right: 540, back: -800, front: 350 };
const EYES = 310;
/** Below this, on its shorter side, the screen is a phone: wider lens, and content shown on a Sheet. */
const PHONE = 600;
/** How far the visitor can turn their head from the entrance, in degrees. */
const LOOK = { yaw: 48, pitch: 14 };

type PropId = "bookcase" | "parchment" | "ball" | "fountain" | "raven" | "hole";
const DESK_Z = -560;
/**
 * y: height of what the prop stands on. scale: from the units the prop is drawn in to the room's; focus is in the prop's units.
 * hides: props standing between the visitor and this one, put away meanwhile.
 * focus: where the visitor looks when standing at the prop: centre height above the floor, offset to the right (x), how far it sticks out (dz), how steeply to look down (tilt) and the size to fit on screen. */
type Prop = { id: PropId; label: string; x: number; y?: number; z: number; scale?: number; face: number; View: ComponentType<ViewProps>; focus: { x?: number; y: number; dz?: number; tilt: number; w: number; h: number }; hides?: PropId[] };

// The bookcase faces the entrance, the desk stands before it with the crystal ball and the parchment on it.
// On the sides: the hole and the fountain to the left, the raven to the right.
// face: the direction the prop looks at, in degrees (0 = towards the entrance).
const PROPS: Prop[] = [
    { id: "fountain", label: "Fountain · About me", x: -350, z: -640, scale: 0.6, face: 20, View: Fountain, focus: { y: 80, tilt: 58, w: 360, h: 330 } },
    { id: "parchment", label: "Parchment · My journey", x: 0, z: DESK_Z, face: 0, View: Parchment, focus: { x: -36, y: DESK.h, dz: 12, tilt: 62, w: 250, h: 172 }, hides: ["ball"] },
    { id: "bookcase", label: "Bookcase · Projects", x: 0, z: ROOM.back + 2, scale: 1 / 3, face: 0, View: Bookcase, focus: { y: 870, dz: 170, tilt: 0, w: 1330, h: 1250 }, hides: ["ball"] },
    { id: "ball", label: "Crystal ball · Skills", x: 138, y: DESK.h, z: DESK_Z - 14, scale: 0.25, face: -12, View: CrystalBall, focus: { y: 172, tilt: 0, w: 420, h: 480 } },
    { id: "raven", label: "Raven · Contact", x: 385, z: -330, scale: 0.55, face: -45, View: Raven, focus: { y: 270, tilt: 0, w: 380, h: 560 } },
    { id: "hole", label: "Hole · Way out", x: ROOM.left + 2, z: -430, scale: 0.85, face: 90, View: Hole, focus: { y: 150, tilt: 6, w: 380, h: 360 } },
];

/** Stones fallen from the wall around the hole. */
const RUBBLE = [
    { x: -490, z: -262, w: 84, h: 52 },
    { x: -440, z: -300, w: 46, h: 28 },
    { x: -500, z: -585, w: 70, h: 46 },
];

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
type Pose = { x: number; y: number; z: number; yaw: number; pitch: number };

/** Camera standing at (x, y, z) and looking at a point. */
function lookAt(x: number, y: number, z: number, tx: number, ty: number, tz: number): Pose {
    const dx = tx - x, dy = ty - y, dz = tz - z;
    return { x, y, z, yaw: deg(Math.atan2(dx, -dz)), pitch: -deg(Math.atan2(dy, Math.hypot(dx, dz))) };
}

const HOME = lookAt(0, FLOOR - EYES, 250, 0, FLOOR - 200, -650);

/** Where the visitor stands to use a prop: straight in front of its surface, close enough for it to fill the screen. */
function poseFor(p: Prop, vw: number, vh: number, perspective: number): Pose {
    const { scale = 1, y: base = 0 } = p;
    const { tilt } = p.focus;
    const y = base + p.focus.y * scale, dz = (p.focus.dz ?? 0) * scale, w = p.focus.w * scale, h = p.focus.h * scale;
    const f = rad(p.face);
    const dx = (p.focus.x ?? 0) * scale;
    const cx = p.x + Math.sin(f) * dz + Math.cos(f) * dx, cy = FLOOR - y, cz = p.z + Math.cos(f) * dz - Math.sin(f) * dx;
    const d = Math.max((w * perspective) / (0.88 * vw), (h * perspective) / (0.86 * vh));
    // Too far back for that tilt, the visitor would stand above the ceiling: look from lower down.
    const t = Math.min(rad(tilt), Math.asin(Math.min(1, (cy - CEILING - 60) / d)));
    return lookAt(cx + Math.sin(f) * Math.cos(t) * d, cy - Math.sin(t) * d, cz + Math.cos(f) * Math.cos(t) * d, cx, cy, cz);
}

const Scenery = memo(function Scenery() {
    return (
        <>
            {[-300, 300].map((x) => (
                <Placed key={x} x={x} y={FLOOR} z={ROOM.back + 2} scale={0.72}>
                    <Torch />
                </Placed>
            ))}
            {[-440, 440].map((x) => (
                <Placed key={x} x={x} y={FLOOR} z={ROOM.back + 2} scale={0.75}>
                    <Banner />
                </Placed>
            ))}
            <Placed x={0} y={FLOOR} z={DESK_Z + 40}>
                <Rug w={620} h={400} />
            </Placed>
            <Placed x={0} y={FLOOR} z={DESK_Z}>
                <Desk />
            </Placed>
            <Placed x={375} y={FLOOR} z={-690}>
                <Candelabrum />
            </Placed>
            {[-465, 465].map((x) => (
                <Placed key={x} x={x} y={CEILING} z={-600} scale={0.62}>
                    <Chain length={50} cage />
                </Placed>
            ))}
            {[-120, -400, -680].map((z) => (
                <Beam key={z} y={CEILING} z={z} w={ROOM.right - ROOM.left} />
            ))}
            {RUBBLE.map((r) => (
                <Placed key={r.z} x={r.x} y={FLOOR} z={r.z}>
                    <Billboard face={0}>
                        <Rock {...r} kind="boulder" />
                    </Billboard>
                </Placed>
            ))}
            <Placed x={-395} y={FLOOR} z={-350} scale={0.5}>
                <Remains candles={false} />
            </Placed>
        </>
    );
});

const Room = memo(function Room() {
    const width = ROOM.right - ROOM.left, depth = ROOM.front - ROOM.back, midZ = (ROOM.front + ROOM.back) / 2, midY = (FLOOR + CEILING) / 2;
    const wall = `linear-gradient(180deg, ${INK} 0%, rgba(6,4,3,0.45) 40%, rgba(6,4,3,0.1) 75%, rgba(6,4,3,0.6) 100%), url(${masonry([104, 88, 74], 17)}) 0 0 / 340px`;
    return (
        <>
            <Plane y={FLOOR} z={midZ} w={width} h={depth} rotate="rotateX(90deg)" style={{ background: `radial-gradient(ellipse at 50% 45%, transparent, rgba(6,4,3,0.8) 75%), url(${masonry([92, 76, 62], 29, 3)}) 0 0 / 330px` }} />
            <Plane y={CEILING} z={midZ} w={width} h={depth} rotate="rotateX(-90deg)" style={{ background: INK }} />
            <Plane y={midY} z={ROOM.back} w={width} h={CEILING_HEIGHT} style={{ background: wall }} />
            <Plane x={ROOM.left} y={midY} z={midZ} w={depth} h={CEILING_HEIGHT} rotate="rotateY(90deg)" style={{ background: wall }} />
            <Plane x={ROOM.right} y={midY} z={midZ} w={depth} h={CEILING_HEIGHT} rotate="rotateY(-90deg)" style={{ background: wall }} />
            <Plane y={midY} z={ROOM.front} w={width} h={CEILING_HEIGHT} rotate="rotateY(180deg)" style={{ background: wall }} />
        </>
    );
});

const isPhone = (w: number, h: number) => Math.min(w, h) < PHONE;

export default function Cave({ onClassic, onTerminal }: { onClassic: () => void; onTerminal: () => void }) {
    const [focus, setFocus] = useState<PropId | null>(null);
    const [walking, setWalking] = useState(false);
    const [hover, setHover] = useState<string | null>(null);
    const [steps, setSteps] = useState(0);
    const [reading, setReading] = useState(false); // the CV is unrolled
    const [aside, setAside] = useState<string | null>(null); // what the narrator says about the torch, until the next walk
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
        return () => {
            window.removeEventListener("resize", fit);
            clearTimeout(timer.current);
        };
    }, []);

    const phone = isPhone(view.w, view.h);
    const landscape = view.w > view.h;
    const perspective = phone ? 430 : 700;
    // The part of the screen the prop is framed in: what the Sheet leaves free on a phone.
    const stage =
        !focus
            ? { x: view.w / 2, y: view.h * (phone && landscape ? 0.36 : 0.43), w: view.w, h: view.h } // above the narrator and the seals
            : !phone || focus === "hole"
            ? { x: view.w / 2, y: view.h / 2, w: view.w, h: view.h }
            : landscape
              ? { x: view.w * 0.21, y: view.h * 0.55, w: view.w * 0.42, h: view.h * 0.9 }
              : { x: view.w / 2, y: view.h * 0.23, w: view.w, h: view.h * 0.32 };

    const prop = PROPS.find((p) => p.id === focus);
    const pose = useMemo(() => {
        const p = prop ? poseFor(prop, stage.w, stage.h, perspective) : HOME;
        // Turn the short way round: pick the yaw closest to the previous one.
        const yaw = p.yaw + 360 * Math.round((lastYaw.current - p.yaw) / 360);
        lastYaw.current = yaw;
        return { ...p, yaw };
    }, [prop, stage.w, stage.h, perspective]);

    /* Looking around from the entrance, by dragging. Written straight to the style: no render per move. */
    const scene = useRef<HTMLDivElement>(null);
    const look = useRef({ yaw: 0, pitch: 0 });
    const drag = useRef<{ x: number; y: number; yaw: number; pitch: number; moved: boolean } | null>(null);
    const dragged = useRef(false); // the click that ends a drag must not walk anywhere
    const camera = () =>
        `translateZ(${perspective}px) rotateX(${pose.pitch + look.current.pitch}deg) rotateY(${pose.yaw + look.current.yaw}deg) translate3d(${-pose.x}px, ${-pose.y}px, ${-pose.z}px)`;
    const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));
    const walk = `${WALK_MS}ms ease-in-out`;

    const onPointerDown = (e: PointerEvent) => {
        dragged.current = false;
        if (focus || walking || reading || !e.isPrimary) return;
        drag.current = { x: e.clientX, y: e.clientY, ...look.current, moved: false };
    };
    const onPointerMove = (e: PointerEvent) => {
        const d = drag.current;
        if (!d || !e.isPrimary || !scene.current) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(dx, dy) < 8) return;
        d.moved = dragged.current = true;
        const perPixel = deg(Math.atan(1 / perspective));
        look.current = { yaw: clamp(d.yaw - dx * perPixel, LOOK.yaw), pitch: clamp(d.pitch + dy * perPixel, LOOK.pitch) };
        scene.current.style.transition = "transform 80ms linear";
        scene.current.style.transform = camera();
    };
    const onPointerEnd = () => {
        drag.current = null;
    };

    const walkTo = (id: PropId | null) => {
        if (id === focus) return;
        clearTimeout(timer.current);
        look.current = { yaw: 0, pitch: 0 };
        if (scene.current) scene.current.style.transition = `transform ${walk}`;
        setFocus(id);
        setHover(null);
        setAside(null);
        setSteps((n) => n + 1);
        setWalking(true);
        timer.current = setTimeout(() => setWalking(false), WALK_MS);
    };

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && !reading && focus && focus !== "hole" && walkTo(null);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    const closeCv = useCallback(() => setReading(false), []);
    const arrived = !walking && focus !== null;
    const line = aside ?? NARRATION[focus ?? "home"];
    return (
        <div
            className={`fixed inset-0 z-50 overflow-hidden bg-[#060403] text-stone-200 font-['IM_Fell_English',serif] select-none ${focus ? "" : "touch-none cursor-grab active:cursor-grabbing"}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onClickCapture={(e) => {
                if (!dragged.current) return;
                dragged.current = false;
                e.stopPropagation();
            }}
            onClick={(e) => e.target === e.currentTarget && focus && walkTo(null)}
        >
            {/* Bends the words under the water. Still on purpose: animating it redraws the fountain every frame. */}
            <svg className="absolute w-0 h-0" aria-hidden>
                <filter id="cave-ripple">
                    <feTurbulence type="fractalNoise" baseFrequency="0.015 0.06" numOctaves="2" seed="4" />
                    <feDisplacementMap in="SourceGraphic" scale="4" />
                </filter>
            </svg>

            <Lite.Provider value={phone}>
                <Yaw.Provider value={pose.yaw}>
                    <div className="absolute inset-0 pointer-events-none" style={{ perspective, perspectiveOrigin: `${stage.x}px ${stage.y}px`, transition: `perspective-origin ${walk}` }}>
                        <div className={`absolute inset-0 ${walking ? "animate-[walk_0.45s_ease-in-out_infinite]" : ""}`} style={{ transformStyle: "preserve-3d" }}>
                            {/* Moves with the vanishing point, so the prop walks to the middle of the stage. */}
                            <div className="absolute left-0 top-0" style={{ transformStyle: "preserve-3d", transform: `translate(${stage.x}px, ${stage.y}px)`, transition: `transform ${walk}` }}>
                                <div ref={scene} className="absolute left-0 top-0" style={{ transformStyle: "preserve-3d", transform: camera(), transition: `transform ${walk}` }}>
                                    <Room />
                                    <Scenery />
                                    {PROPS.map((p) => (
                                        <div
                                            key={p.id}
                                            role="button"
                                            tabIndex={focus ? -1 : 0}
                                            aria-label={p.label}
                                            onClick={() => focus !== p.id && walkTo(p.id)}
                                            onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && walkTo(p.id)}
                                            onPointerEnter={(e) => e.pointerType === "mouse" && setHover(p.id)}
                                            onPointerLeave={() => setHover(null)}
                                            className={`absolute left-0 top-0 pointer-events-auto outline-none ${focus === p.id ? "" : "cursor-pointer"}`}
                                            style={{ visibility: prop?.hides?.includes(p.id) ? "hidden" : undefined, transition: `visibility 0s ${WALK_MS / 2}ms`, transformStyle: "preserve-3d", transform: `translate3d(${p.x}px, ${FLOOR - (p.y ?? 0)}px, ${p.z}px) rotateY(${p.face}deg) scale3d(${p.scale ?? 1}, ${p.scale ?? 1}, ${p.scale ?? 1})` }}
                                        >
                                            {/* Light gathering at the foot of what the visitor points at. */}
                                            <Plane y={-2} w={380 / (p.scale ?? 1)} h={280 / (p.scale ?? 1)} rotate="rotateX(90deg)" className={`pointer-events-none rounded-full transition-opacity duration-300 bg-[radial-gradient(closest-side,rgba(255,170,60,0.55),transparent)] ${hover === p.id && !focus ? "opacity-100" : "opacity-0"}`} />
                                            <p.View arrived={arrived && focus === p.id} focused={arrived && focus === p.id && !phone} face={p.face} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </Yaw.Provider>
            </Lite.Provider>

            {/* Embers, then the ink closing in from the edges: over the scene, never catching clicks. */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {Array.from({ length: phone ? 6 : 12 }, (_, i) => (
                    <span
                        key={i}
                        className="absolute bottom-[-10px] w-[5px] h-[5px] rotate-45 bg-[#f08a1d] animate-[ember_linear_infinite]"
                        style={{ left: `${(i * 37) % 100}%`, animationDuration: `${8 + (i % 5) * 2}s`, animationDelay: `${-(i * 1.7)}s` }}
                    />
                ))}
            </div>
            <img src={inkFrame()} alt="" draggable={false} className={`pointer-events-none absolute inset-0 w-full h-full max-w-none transition-transform ${focus ? "scale-[1.15]" : "scale-[1.06]"}`} style={{ transitionDuration: `${WALK_MS}ms` }} />

            <Torchlight x={stage.x} steps={steps} reading={focus !== null || reading} onRelight={() => setAside(NARRATION.relit)} onDark={() => setAside(NARRATION.dark)} />

            {focus === null && (
                <div className={`absolute z-30 inset-x-0 bottom-0 ${phone ? "pt-10 pb-3 space-y-3" : "pt-24 pb-5 space-y-4"} pointer-events-none [&>nav]:pointer-events-auto bg-gradient-to-t from-[#060403] via-[#060403]/70 to-transparent animate-in fade-in duration-1000`}>
                    <Narrator line={hover ? NARRATION[hover] : line} />
                    {steps === 0 && !(phone && landscape) && <p className="text-center text-[14px] text-[#b79a68] [text-shadow:0_0_4px_#000]">{phone ? "Drag to look around. Tap something to approach it." : "Drag to look around, click something to approach it."}</p>}
                    <Places places={PROPS} onGo={(id) => (id === "cv" ? setReading(true) : walkTo(id as PropId))} onHover={setHover} />
                </div>
            )}

            {focus && focus !== "hole" && !phone && (
                <>
                    <StepBack onClick={() => walkTo(null)} />
                    <div className="pointer-events-none absolute z-30 inset-x-0 bottom-3">
                        <Narrator line={line} />
                    </div>
                </>
            )}
            {focus && focus !== "hole" && phone && arrived && <Sheet key={focus} id={focus} line={line} landscape={landscape} onClose={() => walkTo(null)} />}
            {!phone && focus !== "hole" && <CarriedCv onOpen={() => setReading(true)} />}
            {reading && <UnrolledCv onClose={closeCv} />}
            {focus === "hole" && !walking && <Dialogue pages={exitPages({ terminal: onTerminal, classic: onClassic, stay: () => walkTo(null) })} onLeave={() => walkTo(null)} />}
        </div>
    );
}
