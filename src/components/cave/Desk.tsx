import { CSSProperties, ReactNode, useMemo, useState } from "react";
import { Billboard, cinzel, gothic, Ornament, Plane, Shadow, ViewProps, when } from "./props";
import { Flame } from "./scenery";
import { JOURNEY } from "./story";
import { grain, INK, rng, wood } from "./texture";

/** Top of the desk above the floor (75 cm), and its size. Its origin is on the floor, in the middle. */
export const DESK = { w: 390, h: 141, d: 172 };

/** The desk and what lies on it, apart from the crystal ball and the parchment, which are props of their own. */
export function Desk() {
    const { w, h, d } = DESK;
    const planks = wood([112, 68, 40], 9);
    const oak = (shade: number) => `linear-gradient(rgba(6,4,3,${shade}), rgba(6,4,3,${shade})), url(${planks}) 0 0 / 180px 90px`;
    const edge = `inset 0 0 0 3px ${INK}`;
    const ink = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round" } as const;
    return (
        <>
            <Shadow w={w + 120} h={d + 120} />
            <Plane y={-h} w={w} h={d} rotate="rotateX(90deg)" className="pointer-events-none" style={{ background: oak(0.1), boxShadow: edge }} />
            <Plane y={-h + 7} z={d / 2} w={w} h={14} className="pointer-events-none" style={{ background: oak(0), boxShadow: edge }} />
            <Plane y={-(h - 14) / 2} z={d / 2 - 8} w={w - 24} h={h - 14} className="pointer-events-none" style={{ background: oak(0.35), boxShadow: edge }}>
                {[0, 1, 2].map((i) => (
                    <div key={i} className="absolute top-[14px] bottom-[16px] w-[30%]" style={{ left: `${2.5 + i * 32.5}%`, background: oak(0.5), boxShadow: `${edge}, inset 0 0 0 8px rgba(128,80,46,0.5), inset 0 0 0 10px ${INK}` }} />
                ))}
            </Plane>
            {[-1, 1].map((s) => (
                <Plane key={s} x={s * (w / 2 - 12)} y={-(h - 14) / 2} w={d - 16} h={h - 14} rotate="rotateY(90deg)" className="pointer-events-none" style={{ background: oak(0.5), boxShadow: edge }} />
            ))}
            <Standing x={178} z={-66} w={44} h={66} box="0 0 88 132">
                <path d="M46 92 C30 60 40 20 78 -6 C84 30 70 66 50 94 Z" fill="#cfc3a6" {...ink} />
                <path d="M47 96 C50 60 60 28 76 0" stroke={INK} strokeWidth="2.5" fill="none" />
                <path d="M18 130 L14 102 L30 90 L30 80 L58 80 L58 90 L74 102 L70 130 Z" fill="#23303a" {...ink} />
                <path d="M24 124 L22 106 L34 97" stroke="#7f95a0" strokeWidth="4" fill="none" />
            </Standing>
            <Standing x={-172} z={-60} w={28} h={54} box="0 0 56 108">
                <path d="M12 104 L15 30 C20 22 38 22 42 30 L46 104 Z" fill="#c8b489" {...ink} />
                <path d="M32 26 C46 26 42 44 43 60 L46 104 L32 104 Z" fill="#94815a" />
                <path d="M2 100 L54 100 L48 108 L8 108 Z" fill="#7d5a2b" {...ink} />
            </Standing>
            <Standing x={-172} z={-59} y={-44} w={14} h={22}>
                <Flame className="w-full h-full" />
            </Standing>
            <Plane x={-150} y={-h - 30} z={-70} w={330} h={240} className="pointer-events-none rounded-full animate-[flicker_3s_ease-in-out_infinite] bg-[radial-gradient(closest-side,rgba(255,150,50,0.28),transparent)]" />
        </>
    );
}

/** A small sprite standing on the desk. */
function Standing({ x, y = 0, z, w, h, box, children }: { x: number; y?: number; z: number; w: number; h: number; box?: string; children: ReactNode }) {
    return (
        <div className="absolute left-0 top-0" style={{ transformStyle: "preserve-3d", transform: `translate3d(${x}px, ${-DESK.h + y}px, ${z}px)` }}>
            <Billboard face={0}>
                <Plane y={-h / 2} w={w} h={h} className="pointer-events-none">
                    {box ? (
                        <svg viewBox={box} className="w-full h-full overflow-visible" aria-hidden>
                            {children}
                        </svg>
                    ) : (
                        children
                    )}
                </Plane>
            </Billboard>
        </div>
    );
}

/* ─────────────────────────────── Parchment · journey ─────────────────────────────── */

const DRAWN = 4; // the sheet is drawn four times larger than it lies, for the writing
const SHEET = 124;
const T = -DESK.h, F = DESK.d / 2;

/**
 * The way the parchment runs, as [x, y, z] of its middle: from its roll at the back of the desk, over the top,
 * down the front, then in waves across the floor. Strips are sheared, so it can wander sideways without a gap.
 */
const COURSE = [
    [-104, T - 9, -74],
    [-101, T - 1.5, -62],
    [-88, T - 1.5, F + 1],
    [-86, T + 4, F + 5],
    [-76, -74, F + 8],
    [-58, -17, F + 24],
    [-48, -2, F + 42],
    [-34, -10, F + 62],
    [-18, -2, F + 84],
    [4, -8, F + 106],
    [16, -3, F + 124],
];
const WRITING = 1; // index of the strip that lies flat on the desk

/** A ragged outline whose corners stay put, so that strips meet. */
function torn(seed: number, height: number): string {
    const rand = rng(seed);
    const steps = Math.max(1, Math.round(height / 60));
    const side = (base: number, sign: number) => Array.from({ length: steps - 1 }, (_, i) => `calc(${base}% + ${sign * Math.round(rand() * 9)}px) ${((i + 1) / steps) * 100}%`);
    return `polygon(0 0, 100% 0, ${[...side(100, -1), "100% 100%", "0 100%", ...side(0, 1).reverse()].join(", ")})`;
}

const parchment = (shade: number): CSSProperties => ({ background: `linear-gradient(rgba(30,16,6,${shade}), rgba(30,16,6,${shade})), url(${grain(9)}) 0 0 / 300px, #d3bd8b`, backgroundBlendMode: "normal, multiply, normal" });

function Strip({ i, children }: { i: number; children?: ReactNode }) {
    const [a, b] = [COURSE[i], COURSE[i + 1]];
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const run = Math.hypot(dy, dz);
    const h = run * DRAWN, k = 1 / DRAWN;
    const [sx, uy, uz] = [dx / run, dy / run, dz / run];
    // Columns: across the sheet, along it (sheared), and out of it.
    const m = [k, 0, 0, 0, sx * k, uy * k, uz * k, 0, 0, -uz * k, uy * k, 0, a[0], a[1], a[2], 1].map((v) => v.toFixed(5));
    const w = SHEET * DRAWN;
    const shade = i === WRITING ? 0 : uy > 0.5 ? 0.3 : uy < -0.05 ? 0.06 : 0.22; // lit from above
    const shape = torn(i + 3, h);
    return (
        <div className="absolute left-0 top-0" style={{ width: w, height: h + 2, transformOrigin: "0 0", transform: `matrix3d(${m.join(",")}) translateX(-50%)` }}>
            <div className="absolute inset-y-0 -inset-x-[8px]" style={{ background: INK, clipPath: shape }} />
            <div className="absolute inset-0" style={{ clipPath: shape, ...parchment(shade) }}>
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(70,40,15,0.55),transparent_9%_91%,rgba(70,40,15,0.6))]" />
                {children}
            </div>
        </div>
    );
}

/** The roll left at an end of the sheet. */
function Roll({ at, turn }: { at: number[]; turn: number }) {
    return (
        <Plane x={at[0]} y={at[1] - 4} z={at[2]} w={SHEET + 6} h={17} rotate={`rotateY(${turn}deg)`} className="rounded-[4px]" style={{ background: "linear-gradient(#e3d0a0 0 35%, #b79f6c 35% 72%, #7d6840 72%)", boxShadow: `inset 0 0 0 2.5px ${INK}` }} />
    );
}

/** The travels, sketched on the part of the sheet that hangs: every city of the journey, joined by a dotted line. */
function Map() {
    const stops: [string, number, number][] = [
        ["Paris", 130, 70],
        ["Barcelona", 90, 190],
        ["Berlin", 270, 50],
        ["Seoul", 400, 170],
    ];
    return (
        <svg viewBox="0 0 496 260" className="absolute inset-0 w-full h-full overflow-visible" fill="none" stroke="#3a2411" strokeWidth="3" strokeLinecap="round" aria-hidden>
            <path d="M130 70 C90 110 70 150 90 190 M90 190 C170 180 240 120 270 50 M270 50 C340 30 420 90 400 170" strokeDasharray="3 11" strokeWidth="4" />
            {stops.map(([name, x, y]) => (
                <g key={name}>
                    <path d={`M${x - 10} ${y - 10} L${x + 10} ${y + 10} M${x + 10} ${y - 10} L${x - 10} ${y + 10}`} stroke="#7c150e" strokeWidth="5" />
                    <text x={x + 16} y={y - 12} fill="#3a2411" stroke="none" fontSize="27" fontStyle="italic">
                        {name}
                    </text>
                </g>
            ))}
            <path d="M36 236 L60 206 L78 232 L98 198 L122 238 M330 226 q10 -12 20 0 t20 0 t20 0 M350 242 q10 -12 20 0 t20 0" />
        </svg>
    );
}

/** Hasty lines of writing, not meant to be read. */
function Scribbles({ seed, h }: { seed: number; h: number }) {
    const d = useMemo(() => {
        const rand = rng(seed);
        let path = "";
        for (let y = 26; y < h - 8; y += 24) {
            let x = 44 + rand() * 18;
            const end = 300 + rand() * 150;
            while (x < end) {
                const n = 2 + Math.floor(rand() * 6);
                path += `M${x.toFixed(0)} ${y}`;
                for (let i = 0; i < n; i++) path += ` q3 ${(-5 - rand() * 8).toFixed(1)} 5 0 t5 ${(rand() * 2 - 1).toFixed(1)}`;
                x += n * 10 + 10;
            }
        }
        return path;
    }, [seed, h]);
    return (
        <svg className="absolute inset-0 w-full h-full" fill="none" stroke="#3a2411" strokeWidth="2" strokeOpacity="0.75" aria-hidden>
            <path d={d} />
        </svg>
    );
}

export function Parchment({ focused }: ViewProps) {
    const [selected, setSelected] = useState(0);
    const step = JOURNEY[selected];
    const tilt = [-1.2, 0.8, -0.5, 1.3, -0.9, 0.4, -1.4, 0.9];
    return (
        <>
            {COURSE.slice(0, -1).map((p, i) => {
                const next = COURSE[i + 1];
                const h = Math.hypot(next[1] - p[1], next[2] - p[2]) * DRAWN;
                return (
                    <Strip key={i} i={i}>
                        {i === WRITING ? (
                            <div className="absolute inset-0 pl-12 pr-10 pt-7 text-[#2b1a0c]">
                                {/* An overturned inkwell, some time ago. */}
                                <svg viewBox="0 0 120 100" className="pointer-events-none absolute right-3 bottom-4 w-28 opacity-80" fill="#160d08" aria-hidden>
                                    <path d="M40 30 C58 10 92 22 90 48 C102 62 78 84 60 74 C40 86 22 66 32 52 C26 42 32 34 40 30 Z" />
                                    <circle cx="104" cy="30" r="5" />
                                    <circle cx="18" cy="80" r="4" />
                                    <circle cx="98" cy="84" r="3" />
                                </svg>
                                <h3 className={`${gothic} text-[50px] leading-none text-center -rotate-1`}>The Path</h3>
                                <Ornament className="mx-auto mt-1 mb-3 w-44" />
                                <ol>
                                    {JOURNEY.map((j, n) => (
                                        <li key={j.when} style={{ transform: `rotate(${tilt[n % tilt.length]}deg) translateX(${((n * 7) % 5) * 3}px)` }}>
                                            <button
                                                onClick={when(focused, () => setSelected(n))}
                                                tabIndex={focused ? 0 : -1}
                                                className={`w-full py-[5px] text-left leading-tight ${n === selected ? "text-[#8c150c]" : "hover:text-[#8c150c]"}`}
                                            >
                                                <span className="block italic text-[16px] opacity-80">{j.when}</span>
                                                <span className={`${cinzel} block font-bold text-[18px] ${n === selected ? "underline decoration-2 underline-offset-4" : ""}`}>{j.what}</span>
                                            </button>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        ) : i === 3 ? (
                            <Map />
                        ) : (
                            h > 60 && <Scribbles seed={i} h={h} />
                        )}
                    </Strip>
                );
            })}
            <Roll at={COURSE[0]} turn={-4} />
            <Roll at={COURSE[COURSE.length - 1]} turn={12} />
            {/* A loose page, thrown over the edge of the parchment: the stage of the journey being read. */}
            <div
                className="absolute left-0 top-0"
                style={{ width: 400, height: 470, transformOrigin: "0 0", transform: `translate3d(28px, ${T - 3}px, 18px) rotateX(90deg) rotateZ(6deg) scale3d(0.25, 0.25, 0.25) translate(-50%, -50%)` }}
            >
                <div className="absolute -inset-[7px]" style={{ background: INK, clipPath: torn(40, 470) }} />
                <div className="absolute inset-0 px-9 py-8 text-[#2b1a0c]" style={{ clipPath: torn(40, 470), ...parchment(0), backgroundColor: "#e0cfa3" }}>
                    <div key={selected} className="h-full overflow-y-auto [scrollbar-width:none] animate-in fade-in duration-700">
                        <p className="italic text-[17px] opacity-80">{step.when}</p>
                        <h4 className={`${gothic} text-[32px] leading-none mb-3 text-[#8c150c]`}>{step.what}</h4>
                        {step.lines.map((l, i) => (
                            <p key={i} className="text-[18.5px] leading-snug mb-2">
                                {l}
                            </p>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}
