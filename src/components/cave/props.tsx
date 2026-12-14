import { createContext, CSSProperties, HTMLAttributes, MouseEvent, ReactNode, useContext, useEffect, useState } from "react";
import { IconCloud } from "@/components/ui/interactive-icon-cloud";
import { slugs, slugs2 as skills } from "@/components/about/CloudTech";
import { ABOUT } from "./story";
import { INK, rock } from "./texture";

/*
 * Every prop is built in its own space: origin on the floor, x to the right, y down (so up is negative),
 * z towards the visitor. Cave places and turns it in the room.
 */

export const WALK_MS = 1600;
export const CEILING_HEIGHT = 600;
const glide = `transform ${WALK_MS}ms ease-in-out`;
export const cinzel = "font-['Cinzel',serif]";
/** Blackletter, for titles only. */
export const gothic = "font-['Grenze_Gotisch',serif] font-semibold";

/** The camera's yaw, so billboards (sprites) can keep facing the visitor. */
export const Yaw = createContext(0);
/** True on small screens: the costly animations only run when the visitor stands in front of them. */
export const Lite = createContext(false);
/** arrived: the visitor stands at the prop. focused: they can also use it directly (on phones a Sheet is used instead). */
export type ViewProps = { arrived: boolean; focused: boolean; face: number };

type PlaneProps = { x?: number; y?: number; z?: number; w: number; h: number; rotate?: string } & HTMLAttributes<HTMLDivElement>;

/** A flat surface centred on (x, y, z), turned by `rotate`. */
export function Plane({ x = 0, y = 0, z = 0, w, h, rotate = "", style, className = "", children, ...rest }: PlaneProps) {
    return (
        <div
            {...rest}
            className={`absolute left-0 top-0 ${className}`}
            style={{ width: w, height: h, transformOrigin: "0 0", transform: `translate3d(${x}px, ${y}px, ${z}px) ${rotate} translate(-50%, -50%)`, ...style }}
        >
            {children}
        </div>
    );
}

export function Group({ transform, style, children }: { transform: string; style?: CSSProperties; children: ReactNode }) {
    return (
        <div className="absolute left-0 top-0" style={{ transformStyle: "preserve-3d", transform, ...style }}>
            {children}
        </div>
    );
}

/** A group that turns to face the camera, whatever the prop's own direction. */
export function Billboard({ face, y = 0, z = 0, children }: { face: number; y?: number; z?: number; children: ReactNode }) {
    const yaw = useContext(Yaw);
    return (
        <Group transform={`translate3d(0, ${y}px, ${z}px) rotateY(${-yaw - face}deg)`} style={{ transition: glide }}>
            {children}
        </Group>
    );
}

/** An n-sided prism standing on y (its base), shaded as if lit from the front left. */
export function Cylinder({ r, h, n = 12, y = 0, texture, size = 220 }: { r: number; h: number; n?: number; y?: number; texture: string; size?: number }) {
    const w = 2 * r * Math.tan(Math.PI / n) + 1.5;
    return (
        <>
            {Array.from({ length: n }, (_, i) => {
                const a = (2 * Math.PI * i) / n;
                const lit = Math.cos(a + 0.6);
                const dark = lit > 0.75 ? 0.05 : lit > 0.25 ? 0.35 : 0.65; // three flat tones
                return (
                    <Plane
                        key={i}
                        x={Math.sin(a) * r}
                        y={y - h / 2}
                        z={Math.cos(a) * r}
                        w={w}
                        h={h}
                        rotate={`rotateY(${(a * 180) / Math.PI}deg)`}
                        style={{ background: `linear-gradient(rgba(0,0,0,${dark}) 70%, rgba(0,0,0,${dark + 0.25}) 70%), url(${texture}) ${i * 37}px 0 / ${size}px`, boxShadow: `inset 0 5px ${INK}, inset 0 -6px ${INK}` }}
                    />
                );
            })}
        </>
    );
}

/** A horizontal disc at height y (negative = up), seen from above. */
export function Disc({ r, y, style, className = "", children, ...rest }: { r: number; y: number } & HTMLAttributes<HTMLDivElement>) {
    return (
        <Plane {...rest} y={y} w={2 * r} h={2 * r} rotate="rotateX(90deg)" className={`rounded-full ${className}`} style={style}>
            {children}
        </Plane>
    );
}

/** Soft contact shadow on the floor. */
export function Shadow({ w, h, z = 0 }: { w: number; h: number; z?: number }) {
    return <Plane y={-1} z={z} w={w} h={h} rotate="rotateX(90deg)" className="rounded-full bg-[radial-gradient(closest-side,rgba(0,0,0,0.75),transparent)]" />;
}

/** Runs only once the visitor stands at the prop; before that, the click walks there. */
export const when = (focused: boolean, run: () => void) => (e: MouseEvent) => {
    if (!focused) return;
    e.stopPropagation();
    run();
};

/** An engraver's rule: two blades and a lozenge. */
export function Ornament({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 160 16" className={className} fill="currentColor" aria-hidden>
            <path d="M0 8 L62 5 L68 8 L62 11 Z M160 8 L98 5 L92 8 L98 11 Z M80 0 L88 8 L80 16 L72 8 Z" />
        </svg>
    );
}

/* ─────────────────────────────── Fountain · about ─────────────────────────────── */

const FR = 170, FH = 92;

export function Fountain({ focused }: ViewProps) {
    const [index, setIndex] = useState(0);
    const [ripples, setRipples] = useState<{ x: number; y: number; k: number }[]>([]);
    const stone = rock([138, 130, 118], 11, 3);
    const section = ABOUT[index];
    const touch = when(focused, () => setIndex((index + 1) % ABOUT.length));

    return (
        <>
            <Shadow w={2 * FR + 120} h={2 * FR + 120} />
            <Cylinder r={FR} h={FH} n={18} texture={stone} />
            <Cylinder r={FR - 18} h={FH - 4} n={18} texture={stone} />
            <Disc
                r={FR + 8}
                y={-FH}
                style={{
                    background: `radial-gradient(circle, ${INK} ${FR - 13}px, transparent ${FR - 12}px), url(${stone}) 0 0 / 180px`,
                    boxShadow: `inset 0 0 0 5px ${INK}`,
                    maskImage: `radial-gradient(circle, transparent ${FR - 19}px, #000 ${FR - 18}px)`,
                    WebkitMaskImage: `radial-gradient(circle, transparent ${FR - 19}px, #000 ${FR - 18}px)`,
                }}
            />
            {/* The water, and the words in it. */}
            <Disc
                r={FR - 18}
                y={-FH + 12}
                onClick={(e) => {
                    touch(e);
                    if (focused) setRipples((r) => [...r.slice(-3), { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY, k: Date.now() }]);
                }}
                className="overflow-hidden cursor-pointer shadow-[inset_0_0_40px_rgba(0,0,0,0.9)]"
                style={{ background: "radial-gradient(circle at 46% 44%, #24575a 0 30%, #1a4448 30.6% 52%, #11302f 52.6% 74%, #081917 74.6%)" }}
            >
                <div className="absolute inset-[-50%] opacity-40 animate-[caustics_14s_linear_infinite] bg-[radial-gradient(circle_at_30%_30%,rgba(180,255,240,0.5)_0,transparent_9%),radial-gradient(circle_at_70%_60%,rgba(180,255,240,0.4)_0,transparent_8%),radial-gradient(circle_at_45%_80%,rgba(180,255,240,0.35)_0,transparent_7%)] bg-[length:120px_120px]" />
                <span className="absolute left-[38%] top-[22px] w-24 h-9 rounded-[50%] border-2 border-teal-100/40 animate-[ripple_1.4s_ease-out_infinite]" />
                <span className="absolute left-[38%] top-[22px] w-24 h-9 rounded-[50%] border-2 border-teal-100/30 animate-[ripple_1.4s_ease-out_0.7s_infinite]" />
                {ripples.map((r) => (
                    <span key={r.k} className="absolute w-40 h-40 -ml-20 -mt-20 rounded-full border-2 border-teal-50/60 animate-[ripple_1.2s_ease-out_forwards]" style={{ left: r.x, top: r.y }} />
                ))}
                <div key={index} className="absolute inset-0 flex flex-col items-center justify-center text-center px-14 pt-10 animate-in fade-in duration-1000 [filter:url(#cave-ripple)]">
                    <h3 className={`${gothic} text-[25px] leading-none text-teal-50/90 [text-shadow:0_0_10px_rgba(160,255,240,0.6)]`}>{section.heading}</h3>
                    <p className="mt-2 whitespace-pre-line text-[12.5px] leading-snug text-teal-50/80 [text-shadow:0_0_6px_rgba(120,230,220,0.5)]">{section.text}</p>
                    <span className="mt-3 flex gap-1.5">
                        {ABOUT.map((_, i) => (
                            <i key={i} className={`block w-1.5 h-1.5 rounded-full ${i === index ? "bg-teal-100" : "bg-teal-100/25"}`} />
                        ))}
                    </span>
                </div>
            </Disc>
        </>
    );
}

/* ─────────────────────────────── Crystal ball · skills ─────────────────────────────── */

const BALL = 380;

export function CrystalBall({ arrived, focused, face }: ViewProps) {
    const lite = useContext(Lite);
    const [skill, setSkill] = useState<string | null>(null);
    const s = skill ? skills[skill] : undefined;
    useEffect(() => {
        if (!focused) setSkill(null);
    }, [focused]);

    return (
        <>
            <Disc r={96} y={-1} style={{ background: "radial-gradient(closest-side, rgba(150,90,220,0.5), transparent)" }} className="scale-[2.6]" />
            <Disc r={66} y={-3} style={{ background: "#5a3d1c", boxShadow: `inset 0 0 0 5px ${INK}` }} />
            <Billboard face={face} y={-6}>
                <Plane y={-BALL / 2 + 26} w={BALL} h={BALL} className="rounded-full">
                    {/* Glass body: dark core, violet depth, rim light. */}
                    <div className="absolute inset-0 rounded-full border-[7px] border-[#060403] bg-[radial-gradient(circle_at_42%_40%,rgba(66,36,94,0.93)_0_38%,rgba(44,22,68,0.95)_38.6%_56%,rgba(28,13,46,0.95)_56.6%)] shadow-[0_0_90px_rgba(130,70,190,0.45)]" />
                    <div className="absolute inset-[6%] rounded-full opacity-50 animate-[spin_24s_linear_infinite] bg-[conic-gradient(from_0deg,transparent,rgba(200,170,255,0.35),transparent_35%,rgba(160,120,255,0.25),transparent_70%)] blur-md" />
                    <div className={`absolute inset-[9%] rounded-full overflow-hidden transition duration-500 ${s ? "opacity-0 pointer-events-none" : focused ? "" : "pointer-events-none"}`}>
                        <div className="w-full h-full [&>div]:!p-0 [&>div]:!h-full flex items-center justify-center">
                            {(arrived || !lite) && <IconCloud iconSlugs={slugs} theme="dark" onIconClick={(t) => focused && skills[t.title] && setSkill(t.title)} />}
                        </div>
                    </div>
                    {s && (
                        <div
                            onClick={when(focused, () => setSkill(null))}
                            className="absolute inset-[12%] rounded-full flex flex-col items-center justify-center text-center px-6 cursor-pointer animate-in fade-in zoom-in-75 duration-700"
                        >
                            <h3 className={`${gothic} text-[30px] leading-none text-violet-50 [text-shadow:0_0_12px_rgba(190,160,255,0.9)]`}>{s.title}</h3>
                            <p className="text-[11px] uppercase tracking-[0.25em] text-violet-200/80 mb-2">{s.level}</p>
                            <p className="text-[12px] leading-snug text-violet-50/90">{s.description}</p>
                            <ul className="mt-2 text-[10.5px] leading-snug text-violet-100/75 space-y-0.5">
                                {s.uses.slice(0, 3).map((u) => (
                                    <li key={u}>✦ {u}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {/* Reflections on the glass, over everything, never catching clicks. */}
                    <div className="pointer-events-none absolute left-[14%] top-[13%] w-[26%] h-[11%] rounded-[50%] rotate-[-42deg] bg-[#d9c7ee]/45" />
                    <div className="pointer-events-none absolute right-[15%] bottom-[17%] w-[14%] h-[5%] rounded-[50%] rotate-[-42deg] bg-[#d9c7ee]/25" />
                </Plane>
                {/* Bronze claws holding the ball. */}
                <Plane y={-30} w={240} h={80} className="pointer-events-none">
                    <svg viewBox="0 0 240 80" className="w-full h-full overflow-visible">
                        <path d="M70 80 C60 50 40 30 26 4 C50 22 78 40 96 70 Z" fill="#7d5a2b" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
                        <path d="M170 80 C180 50 200 30 214 4 C190 22 162 40 144 70 Z" fill="#7d5a2b" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
                        <path d="M104 80 C108 54 114 34 120 14 C126 34 132 54 136 80 Z" fill="#7d5a2b" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
                        <ellipse cx="120" cy="76" rx="60" ry="8" fill="#5a3d1c" stroke={INK} strokeWidth="5" />
                    </svg>
                </Plane>
            </Billboard>
        </>
    );
}

/* ─────────────────────────────── Hole · way out ─────────────────────────────── */

export function Hole() {
    const stone = rock([150, 144, 136], 41, 4);
    const rim = "polygon(8% 100%, 2% 70%, 7% 42%, 18% 20%, 34% 6%, 52% 0, 70% 8%, 84% 22%, 94% 44%, 97% 72%, 92% 100%)";
    const mouth = "polygon(16% 100%, 12% 72%, 18% 46%, 28% 28%, 42% 16%, 56% 13%, 70% 22%, 80% 38%, 86% 60%, 86% 82%, 82% 100%)";
    return (
        <>
            <Plane y={-150} z={2} w={330} h={300} className="cursor-pointer" style={{ clipPath: rim, background: INK }}>
                <div className="absolute inset-[7px] bottom-0" style={{ clipPath: rim, background: `url(${stone}) 0 0 / 200px` }} />
                <div className="absolute inset-0 scale-[1.06] origin-bottom" style={{ clipPath: mouth, background: INK }} />
                <div className="absolute inset-0" style={{ clipPath: mouth, background: "radial-gradient(ellipse at 55% 42%, #e4e6dc 0 11%, #9fb0b4 12% 21%, #46575f 22% 36%, #18222a 37% 54%, #060403 55%)" }} />
            </Plane>
            {/* Cold daylight spilling onto the floor, and dust in it. */}
            <Plane y={-2} z={170} w={420} h={360} rotate="rotateX(90deg)" className="pointer-events-none rounded-full bg-[radial-gradient(closest-side,rgba(170,200,235,0.22),transparent)]" />
            <Plane y={-170} z={120} w={300} h={260} className="pointer-events-none overflow-hidden">
                {Array.from({ length: 10 }, (_, i) => (
                    <span key={i} className="absolute w-1 h-1 rounded-full bg-sky-100/70 animate-[dust_linear_infinite]" style={{ left: `${10 + ((i * 41) % 80)}%`, top: `${(i * 29) % 90}%`, animationDuration: `${6 + (i % 4) * 2}s`, animationDelay: `${-i}s` }} />
                ))}
            </Plane>
        </>
    );
}
