import { ComponentType, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUp, Terminal as TerminalIcon } from "lucide-react";
import { IconCloud } from "@/components/ui/interactive-icon-cloud";
import { slugs } from "@/components/about/CloudTech";
import Dialogue from "./Dialogue";
import { Nav, Page, PropId, skillPage, story } from "./story";
import { Archway, Campfire, Chest, CrystalBall, Lectern, Raven, Tablet } from "./props";

const FONTS = "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=IM+Fell+English:ital@0;1&display=swap";
const cinzel = "font-['Cinzel',serif]";

// World units are CSS pixels: x right, y down, z towards the viewer. The floor is at y = FLOOR, eyes at y = 0.
const FLOOR = 260;
const CEILING = -520;
const ROOM = { left: -850, right: 850, back: -1450, front: 450 };
const PERSPECTIVE = 700;
const WALK_MS = 1600;

type Prop = { id: PropId; label: string; x: number; z: number; face: number; w: number; h: number; Art: ComponentType };

// face: the direction the prop looks at, in degrees (0 = towards the entrance).
const PROPS: Prop[] = [
    { id: "hearth", label: "Campfire · About me", x: 0, z: -650, face: 0, w: 240, h: 200, Art: Campfire },
    { id: "tablet", label: "Carved stone · My journey", x: -560, z: -820, face: 40, w: 200, h: 330, Art: Tablet },
    { id: "crystals", label: "Crystal ball · Skills", x: 560, z: -840, face: -40, w: 220, h: 300, Art: CrystalBall },
    { id: "chest", label: "Chest · Projects", x: -260, z: -1220, face: 10, w: 260, h: 200, Art: Chest },
    { id: "lectern", label: "Scroll · CV", x: 270, z: -1200, face: -10, w: 180, h: 300, Art: Lectern },
    { id: "raven", label: "Raven · Contact", x: 680, z: -360, face: -70, w: 180, h: 320, Art: Raven },
    { id: "archway", label: "Passage · Way out", x: -720, z: -330, face: 70, w: 260, h: 340, Art: Archway },
];

const deg = (rad: number) => (rad * 180) / Math.PI;
type Pose = { x: number; y: number; z: number; yaw: number; pitch: number };

/** Camera standing at (x, y, z) and looking at a point. */
function lookAt(x: number, y: number, z: number, tx: number, ty: number, tz: number): Pose {
    const dx = tx - x, dy = ty - y, dz = tz - z;
    return { x, y, z, yaw: deg(Math.atan2(dx, -dz)), pitch: -deg(Math.atan2(dy, Math.hypot(dx, dz))) };
}

const HOME = lookAt(0, 0, 380, 0, 120, -700);

/** Where the visitor stops in front of a prop: along its facing direction, at a distance that fits its height. */
function poseFor(p: Prop): Pose {
    const d = Math.max(300, p.h * 1.25);
    const f = (p.face * Math.PI) / 180;
    return lookAt(p.x + Math.sin(f) * d, 40, p.z + Math.cos(f) * d, p.x, FLOOR - p.h / 2, p.z);
}

// Faint stone grain, drawn by an SVG noise filter.
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.18'/%3E%3C/svg%3E")`;

/** A flat surface of the room, centred on (x, y, z). */
function Plane({ x, y, z, w, h, rotate, style, className = "" }: { x: number; y: number; z: number; w: number; h: number; rotate: string; style?: React.CSSProperties; className?: string }) {
    return (
        <div
            className={`absolute left-0 top-0 pointer-events-none ${className}`}
            style={{ width: w, height: h, transformOrigin: "0 0", transform: `translate3d(${x}px, ${y}px, ${z}px) ${rotate} translate(-50%, -50%)`, backgroundImage: GRAIN, ...style }}
        />
    );
}

function Room() {
    const width = ROOM.right - ROOM.left, depth = ROOM.front - ROOM.back, height = FLOOR - CEILING;
    const midZ = (ROOM.front + ROOM.back) / 2, midY = (FLOOR + CEILING) / 2;
    const wall = "linear-gradient(180deg, #120d0a 0%, #2a211b 55%, #1a1410 100%)";
    return (
        <>
            <Plane x={0} y={FLOOR} z={midZ} w={width} h={depth} rotate="rotateX(90deg)"
                style={{ backgroundColor: "#16110d", backgroundImage: `${GRAIN}, radial-gradient(circle at 50% 38%, rgba(251,146,60,0.35) 0, rgba(120,53,15,0.18) 22%, transparent 55%)` }} />
            <Plane x={0} y={CEILING} z={midZ} w={width} h={depth} rotate="rotateX(-90deg)" style={{ backgroundColor: "#0a0706" }} />
            <Plane x={0} y={midY} z={ROOM.back} w={width} h={height} rotate=""
                style={{ background: `${GRAIN}, radial-gradient(ellipse at 50% 90%, rgba(251,146,60,0.18), transparent 60%), ${wall}`, clipPath: "polygon(0 6%, 8% 0, 16% 9%, 27% 2%, 38% 10%, 50% 3%, 61% 11%, 72% 1%, 84% 8%, 93% 2%, 100% 7%, 100% 100%, 0 100%)" }} />
            <Plane x={ROOM.left} y={midY} z={midZ} w={depth} h={height} rotate="rotateY(90deg)" style={{ background: `${GRAIN}, ${wall}` }} />
            <Plane x={ROOM.right} y={midY} z={midZ} w={depth} h={height} rotate="rotateY(-90deg)" style={{ background: `${GRAIN}, ${wall}` }} />
        </>
    );
}

function PropView({ prop, active, onWalk }: { prop: Prop; active: boolean; onWalk: () => void }) {
    const { Art } = prop;
    return (
        <button
            onClick={onWalk}
            aria-label={prop.label}
            className="group absolute left-0 top-0 outline-none pointer-events-auto"
            style={{
                width: prop.w,
                height: prop.h,
                transformOrigin: "0 0", // so the translate below anchors the feet, whatever the rotation
                transform: `translate3d(${prop.x}px, ${FLOOR}px, ${prop.z}px) rotateY(${prop.face}deg) translate(-50%, -100%)`,
            }}
        >
            <div className={`w-full h-full transition duration-300 group-hover:[filter:drop-shadow(0_0_18px_rgba(251,191,36,0.8))] group-focus-visible:[filter:drop-shadow(0_0_18px_rgba(251,191,36,0.8))] ${active ? "[filter:drop-shadow(0_0_14px_rgba(251,191,36,0.6))]" : ""}`}>
                <Art />
            </div>
            <span className={`${cinzel} absolute left-1/2 -translate-x-1/2 -top-10 whitespace-nowrap px-3 py-1 bg-black/70 border border-amber-700/60 text-amber-200 text-sm opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition`}>
                {prop.label}
            </span>
        </button>
    );
}

export default function Cave({ onClassic, onTerminal }: { onClassic: () => void; onTerminal: () => void }) {
    const [target, setTarget] = useState<PropId | null>(null);
    const [walking, setWalking] = useState(false);
    const [dialogue, setDialogue] = useState<{ pages: Page[]; key: number } | null>(null);
    const [scale, setScale] = useState(1);

    useEffect(() => {
        if (document.querySelector(`link[href="${FONTS}"]`)) return;
        document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONTS }));
    }, []);

    // Shrink the whole scene on small screens.
    useEffect(() => {
        const fit = () => setScale(Math.min(1, window.innerWidth / 1100, window.innerHeight / 720));
        fit();
        window.addEventListener("resize", fit);
        return () => window.removeEventListener("resize", fit);
    }, []);

    const show = useCallback((pages: Page[]) => setDialogue((d) => ({ pages, key: (d?.key ?? 0) + 1 })), []);
    const nav: Nav = useMemo(
        () => ({
            show,
            leave: () => {
                setDialogue(null);
                setTarget(null);
                setWalking(true);
                setTimeout(() => setWalking(false), WALK_MS);
            },
            terminal: onTerminal,
            classic: onClassic,
        }),
        [show, onTerminal, onClassic],
    );

    useEffect(() => show(story("intro", nav)), [show, nav]);

    const walkTo = (id: PropId) => {
        if (id === target && !walking) return show(story(id, nav));
        setDialogue(null);
        setTarget(id);
        setWalking(true);
        setTimeout(() => {
            setWalking(false);
            show(story(id, nav));
        }, WALK_MS);
    };

    const prop = PROPS.find((p) => p.id === target);
    const pose = prop ? poseFor(prop) : HOME;
    const camera = `translateZ(${PERSPECTIVE}px) rotateX(${pose.pitch}deg) rotateY(${pose.yaw}deg) translate3d(${-pose.x}px, ${-pose.y}px, ${-pose.z}px)`;
    const gazing = target === "crystals" && !walking && dialogue !== null;

    return (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black text-stone-200 font-['IM_Fell_English',serif] select-none">
            {/* The 3D scene: the world moves opposite to the camera. */}
            <div className="absolute inset-0 pointer-events-none" style={{ perspective: PERSPECTIVE, transform: `scale(${scale})` }}>
                <div className={`absolute inset-0 ${walking ? "animate-[walk_0.45s_ease-in-out_infinite]" : ""}`} style={{ transformStyle: "preserve-3d" }}>
                    <div
                        className="absolute left-1/2 top-1/2"
                        style={{ transformStyle: "preserve-3d", transform: camera, transition: `transform ${WALK_MS}ms ease-in-out` }}
                    >
                        <Room />
                        {PROPS.map((p) => (
                            <PropView key={p.id} prop={p} active={p.id === target} onWalk={() => walkTo(p.id)} />
                        ))}
                    </div>
                </div>
            </div>

            {/* Firelight flicker and vignette, over the scene but not catching clicks. */}
            <div className="pointer-events-none absolute inset-0 animate-[flicker_2.5s_ease-in-out_infinite] bg-[radial-gradient(ellipse_at_50%_70%,rgba(251,146,60,0.12),transparent_60%)]" />
            <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_200px_rgba(0,0,0,0.95)]" />
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {Array.from({ length: 16 }, (_, i) => (
                    <span
                        key={i}
                        className="absolute bottom-[-10px] w-1 h-1 rounded-full bg-amber-400 shadow-[0_0_6px_2px_rgba(251,146,60,0.7)] animate-[ember_linear_infinite]"
                        style={{ left: `${35 + ((i * 37) % 30)}%`, animationDuration: `${7 + (i % 5) * 2}s`, animationDelay: `${-(i * 1.3)}s` }}
                    />
                ))}
            </div>

            {/* The crystal ball, up close: the same skill cloud as the classic site, inside the glass. */}
            {gazing && (
                <div className="absolute left-1/2 top-[4vh] -translate-x-1/2 w-[min(52vh,86vw)] aspect-square rounded-full overflow-hidden border-2 border-violet-300/50 bg-[radial-gradient(circle_at_38%_32%,rgba(245,243,255,0.35),rgba(109,40,217,0.55)_45%,rgba(30,27,75,0.92)_80%)] shadow-[0_0_80px_rgba(167,139,250,0.6),inset_0_0_60px_rgba(30,27,75,0.9)] animate-in fade-in zoom-in-90 duration-700 select-auto">
                    <div className="w-full h-full flex items-center justify-center p-[8%]">
                        <IconCloud iconSlugs={slugs} theme="dark" onIconClick={(t) => show(skillPage(t.title, nav))} />
                    </div>
                </div>
            )}

            <nav className={`${cinzel} absolute top-4 right-4 z-50 flex gap-2 text-sm`}>
                <button onClick={onTerminal} className="flex items-center gap-2 px-3 py-2 bg-black/60 border border-stone-700 hover:border-stone-400">
                    <TerminalIcon className="w-4 h-4" /> Shell
                </button>
                <button onClick={onClassic} className="flex items-center gap-2 px-3 py-2 bg-black/60 border border-stone-700 hover:border-stone-400">
                    <ArrowUp className="w-4 h-4" /> Surface
                </button>
            </nav>

            {dialogue && !walking && <Dialogue key={dialogue.key} pages={dialogue.pages} onLeave={nav.leave} />}
        </div>
    );
}
