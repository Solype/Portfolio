import { createContext, CSSProperties, HTMLAttributes, MouseEvent, ReactNode, useContext, useEffect, useState } from "react";
import { IconCloud } from "@/components/ui/interactive-icon-cloud";
import { slugs, slugs2 as skills } from "@/components/about/CloudTech";
import { CONTACT } from "@/components/terminal/commands";
import CV from "@/assets/contact/AmbroiseJACQUEMET_CV.pdf";
import CV_IMAGE from "@/assets/contact/cv.webp";
import { ABOUT, JOURNEY, PROJECTS } from "./story";
import { grain, rock } from "./texture";

/*
 * Every prop is built in its own space: origin on the floor, x to the right, y down (so up is negative),
 * z towards the visitor. Cave places and turns it in the room.
 */

export const WALK_MS = 1600;
export const CEILING_HEIGHT = 780;
const glide = `transform ${WALK_MS}ms ease-in-out`;
export const cinzel = "font-['Cinzel',serif]";

/** The camera's yaw, so billboards (sprites) can keep facing the visitor. */
export const Yaw = createContext(0);
export type ViewProps = { focused: boolean; face: number };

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
                const dark = 0.15 + 0.5 * (1 - (1 + Math.cos(a + 0.5)) / 2);
                return (
                    <Plane
                        key={i}
                        x={Math.sin(a) * r}
                        y={y - h / 2}
                        z={Math.cos(a) * r}
                        w={w}
                        h={h}
                        rotate={`rotateY(${(a * 180) / Math.PI}deg)`}
                        style={{ background: `linear-gradient(rgba(0,0,0,${dark}), rgba(0,0,0,${dark + 0.25})), url(${texture}) ${i * 37}px 0 / ${size}px` }}
                    />
                );
            })}
        </>
    );
}

/** A horizontal disc at height y (negative = up), seen from above. */
function Disc({ r, y, style, className = "", children, ...rest }: { r: number; y: number } & HTMLAttributes<HTMLDivElement>) {
    return (
        <Plane {...rest} y={y} w={2 * r} h={2 * r} rotate="rotateX(90deg)" className={`rounded-full ${className}`} style={style}>
            {children}
        </Plane>
    );
}

/** Soft contact shadow on the floor. */
function Shadow({ w, h, z = 0 }: { w: number; h: number; z?: number }) {
    return <Plane y={-1} z={z} w={w} h={h} rotate="rotateX(90deg)" className="rounded-full bg-[radial-gradient(closest-side,rgba(0,0,0,0.75),transparent)]" />;
}

/** Runs only once the visitor stands at the prop; before that, the click walks there. */
const when = (focused: boolean, run: () => void) => (e: MouseEvent) => {
    if (!focused) return;
    e.stopPropagation();
    run();
};

const chiselled = "text-[rgba(214,202,184,0.82)] [text-shadow:0_-1px_0_rgba(0,0,0,0.85),0_1px_0_rgba(255,255,255,0.06)]";
const runeGlow = "text-amber-200 [text-shadow:0_0_6px_rgba(245,158,11,0.95),0_0_16px_rgba(245,158,11,0.5)]";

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
                    background: `linear-gradient(rgba(255,240,220,0.08), rgba(0,0,0,0.2)), url(${stone}) 0 0 / 180px`,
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
                style={{ background: "radial-gradient(circle at 42% 38%, #2f6b6e 0, #134044 45%, #071a1d 100%)" }}
            >
                <div className="absolute inset-[-50%] opacity-40 mix-blend-screen animate-[caustics_14s_linear_infinite] bg-[radial-gradient(circle_at_30%_30%,rgba(180,255,240,0.5)_0,transparent_9%),radial-gradient(circle_at_70%_60%,rgba(180,255,240,0.4)_0,transparent_8%),radial-gradient(circle_at_45%_80%,rgba(180,255,240,0.35)_0,transparent_7%)] bg-[length:120px_120px]" />
                <span className="absolute left-1/2 top-[34px] -translate-x-1/2 w-24 h-8 rounded-[50%] border-2 border-teal-100/40 animate-[ripple_1.4s_ease-out_infinite]" />
                <span className="absolute left-1/2 top-[34px] -translate-x-1/2 w-24 h-8 rounded-[50%] border-2 border-teal-100/30 animate-[ripple_1.4s_ease-out_0.7s_infinite]" />
                {ripples.map((r) => (
                    <span key={r.k} className="absolute w-40 h-40 -ml-20 -mt-20 rounded-full border-2 border-teal-50/60 animate-[ripple_1.2s_ease-out_forwards]" style={{ left: r.x, top: r.y }} />
                ))}
                <div key={index} className="absolute inset-0 flex flex-col items-center justify-center text-center px-14 pt-10 animate-in fade-in duration-1000 [filter:url(#cave-ripple)]">
                    <h3 className={`${cinzel} text-[17px] text-teal-50/90 [text-shadow:0_0_10px_rgba(160,255,240,0.6)]`}>{section.heading}</h3>
                    <p className="mt-2 whitespace-pre-line text-[12.5px] leading-snug text-teal-50/80 [text-shadow:0_0_6px_rgba(120,230,220,0.5)]">{section.text}</p>
                    <span className="mt-3 flex gap-1.5">
                        {ABOUT.map((_, i) => (
                            <i key={i} className={`block w-1.5 h-1.5 rounded-full ${i === index ? "bg-teal-100" : "bg-teal-100/25"}`} />
                        ))}
                    </span>
                </div>
            </Disc>
            {/* A thin stream falling from a crack in the ceiling. */}
            {[0, 90].map((a) => (
                <Plane
                    key={a}
                    z={-(FR - 70)}
                    y={-(CEILING_HEIGHT + FH - 12) / 2}
                    w={7}
                    h={CEILING_HEIGHT - FH + 12}
                    rotate={`rotateY(${a}deg)`}
                    className="pointer-events-none opacity-70 animate-[stream_0.5s_linear_infinite]"
                    style={{ background: "repeating-linear-gradient(180deg, rgba(200,240,255,0.15) 0 14px, rgba(220,250,255,0.6) 14px 22px, rgba(200,240,255,0.1) 22px 40px)" }}
                />
            ))}
        </>
    );
}

/* ─────────────────────────────── Stele · journey ─────────────────────────────── */

const SW = 470, SH = 660, ST = 60;

export function Stele({ focused }: ViewProps) {
    const [selected, setSelected] = useState(0);
    const stone = rock([126, 118, 108], 23, 4);
    const face = `linear-gradient(180deg, rgba(0,0,0,0.05), rgba(0,0,0,0.4)), url(${stone}) 0 0 / 240px`;
    const side = `linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.65)), url(${stone}) 0 0 / 240px`;
    const arch = { borderRadius: `${SW / 2}px ${SW / 2}px 4px 4px / 160px 160px 4px 4px` };
    const step = JOURNEY[selected];

    return (
        <>
            <Shadow w={SW + 160} h={ST + 160} />
            <Plane y={-SH / 2} z={ST / 2} w={SW} h={SH} style={{ background: face, ...arch, boxShadow: "inset 0 0 50px rgba(0,0,0,0.65)" }}>
                <div className="absolute inset-0 flex flex-col items-center px-12 pt-16 pb-10">
                    <h3 className={`${cinzel} text-[26px] tracking-[0.3em] ${chiselled}`}>THE PATH</h3>
                    <div className={`my-2 text-sm tracking-[0.6em] ${chiselled}`}>ᚠ ᚢ ᚦ ᚨ ᚱ ᚲ</div>
                    <ol className="w-full space-y-0.5">
                        {JOURNEY.map((j, i) => (
                            <li key={j.when}>
                                <button
                                    onClick={when(focused, () => setSelected(i))}
                                    className={`w-full flex gap-3 text-left text-[13px] leading-tight transition ${i === selected ? runeGlow : `${chiselled} hover:text-amber-100`}`}
                                >
                                    <span className="w-[118px] shrink-0 italic">{j.when}</span>
                                    <span className={cinzel}>{j.what}</span>
                                </button>
                            </li>
                        ))}
                    </ol>
                    <div className="mt-3 w-full border-t border-black/50 shadow-[0_1px_0_rgba(255,255,255,0.08)]" />
                    <div key={selected} className="mt-3 w-full flex-1 overflow-y-auto [scrollbar-width:none] animate-in fade-in duration-700">
                        <p className={`${cinzel} text-[13px] mb-1 ${runeGlow}`}>{step.what}</p>
                        {step.lines.map((l, i) => (
                            <p key={i} className="text-[12.5px] leading-snug mb-1 text-amber-100/90 [text-shadow:0_0_5px_rgba(245,158,11,0.55)]">
                                {l}
                            </p>
                        ))}
                    </div>
                </div>
            </Plane>
            <Plane y={-SH / 2} z={-ST / 2} w={SW} h={SH} rotate="rotateY(180deg)" style={{ background: side, ...arch }} />
            <Plane x={-SW / 2} y={-(SH - 160) / 2} w={ST} h={SH - 160} rotate="rotateY(-90deg)" style={{ background: side }} />
            <Plane x={SW / 2} y={-(SH - 160) / 2} w={ST} h={SH - 160} rotate="rotateY(90deg)" style={{ background: side }} />
        </>
    );
}

/* ─────────────────────────────── Crystal ball · skills ─────────────────────────────── */

const BALL = 380, PEDESTAL = 170;

export function CrystalBall({ focused, face }: ViewProps) {
    const [skill, setSkill] = useState<string | null>(null);
    const stone = rock([118, 110, 104], 31, 3);
    const s = skill ? skills[skill] : undefined;
    useEffect(() => {
        if (!focused) setSkill(null);
    }, [focused]);

    return (
        <>
            <Shadow w={260} h={260} />
            <Cylinder r={78} h={22} n={14} texture={stone} />
            <Disc r={78} y={-22} style={{ background: `linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.25)), url(${stone}) 0 0 / 160px` }} />
            <Cylinder r={44} h={PEDESTAL - 22} n={12} y={-22} texture={stone} />
            <Disc r={66} y={-PEDESTAL} style={{ background: "radial-gradient(circle, #b45309, #78350f 70%, #451a03)" }} />
            <Billboard face={face} y={-PEDESTAL}>
                <Plane y={-BALL / 2 + 26} w={BALL} h={BALL} className="rounded-full">
                    {/* Glass body: dark core, violet depth, rim light. */}
                    <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_55%,rgba(40,20,80,0.55),rgba(60,30,120,0.5)_55%,rgba(20,10,45,0.95)_100%)] shadow-[0_0_70px_rgba(150,110,255,0.45),inset_0_0_50px_rgba(10,5,30,0.95),inset_-18px_-26px_60px_rgba(170,130,255,0.35)]" />
                    <div className="absolute inset-[6%] rounded-full opacity-50 animate-[spin_24s_linear_infinite] bg-[conic-gradient(from_0deg,transparent,rgba(200,170,255,0.35),transparent_35%,rgba(160,120,255,0.25),transparent_70%)] blur-md" />
                    <div className={`absolute inset-[9%] rounded-full overflow-hidden transition duration-500 ${s ? "opacity-0 pointer-events-none" : focused ? "" : "pointer-events-none"}`}>
                        <div className="w-full h-full [&>div]:!p-0 [&>div]:!h-full flex items-center justify-center">
                            <IconCloud iconSlugs={slugs} theme="dark" onIconClick={(t) => focused && skills[t.title] && setSkill(t.title)} />
                        </div>
                    </div>
                    {s && (
                        <div
                            onClick={when(focused, () => setSkill(null))}
                            className="absolute inset-[12%] rounded-full flex flex-col items-center justify-center text-center px-6 cursor-pointer animate-in fade-in zoom-in-75 duration-700"
                        >
                            <h3 className={`${cinzel} text-xl text-violet-50 [text-shadow:0_0_12px_rgba(190,160,255,0.9)]`}>{s.title}</h3>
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
                    <div className="pointer-events-none absolute left-[18%] top-[12%] w-[30%] h-[18%] rounded-[50%] rotate-[-30deg] bg-[radial-gradient(closest-side,rgba(255,255,255,0.55),transparent)]" />
                    <div className="pointer-events-none absolute right-[16%] bottom-[14%] w-[16%] h-[8%] rounded-[50%] rotate-[-30deg] bg-[radial-gradient(closest-side,rgba(220,200,255,0.3),transparent)]" />
                </Plane>
                {/* Bronze claws holding the ball. */}
                <Plane y={-30} w={240} h={80} className="pointer-events-none">
                    <svg viewBox="0 0 240 80" className="w-full h-full overflow-visible">
                        <defs>
                            <linearGradient id="claw" x1="0" x2="1">
                                <stop offset="0" stopColor="#451a03" />
                                <stop offset="0.45" stopColor="#d97706" />
                                <stop offset="1" stopColor="#451a03" />
                            </linearGradient>
                        </defs>
                        <path d="M70 80 C60 50 40 30 26 4 C50 22 78 40 96 70 Z" fill="url(#claw)" />
                        <path d="M170 80 C180 50 200 30 214 4 C190 22 162 40 144 70 Z" fill="url(#claw)" />
                        <path d="M104 80 C108 54 114 34 120 14 C126 34 132 54 136 80 Z" fill="url(#claw)" />
                        <ellipse cx="120" cy="76" rx="60" ry="8" fill="#78350f" />
                    </svg>
                </Plane>
            </Billboard>
        </>
    );
}

/* ─────────────────────────────── Book · projects ─────────────────────────────── */

const PW = 290, PH = 410, LECTERN = 215;
const RIBBON: Record<string, string> = { Rust: "#b45309", "C++": "#4338ca", Web: "#0f766e", C: "#78716c" };
const paper = (side: "left" | "right") =>
    `linear-gradient(${side === "left" ? "90deg" : "270deg"}, rgba(120,90,50,0.08) 0, rgba(255,255,255,0) 20%, rgba(255,255,255,0) 80%, rgba(90,60,30,0.45) 100%), url(${grain(5)}) 0 0 / 256px, #efe2c4`;

export function Book({ focused }: ViewProps) {
    const [spread, setSpread] = useState(0);
    const [turn, setTurn] = useState<{ dir: 1 | -1; k: number } | null>(null);
    const wood = rock([104, 66, 40], 5, 2);
    const woodBg = `linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.45)), url(${wood}) 0 0 / 300px 60px`;
    const go = (n: number) => {
        if (n === spread || n < 0 || n > PROJECTS.length) return;
        setTurn({ dir: n > spread ? 1 : -1, k: Date.now() });
        setSpread(n);
    };
    const p = spread > 0 ? PROJECTS[spread - 1] : null;
    const firstOf = (category: string) => PROJECTS.findIndex((q) => q.category === category) + 1;
    const categories = [...new Set(PROJECTS.map((q) => q.category))];
    const ink = "text-[#2b1d10]";

    return (
        <>
            <Shadow w={340} h={260} />
            {/* Lectern: a foot, a post, a slanted board. */}
            {[0, 90, 180, 270].map((a) => (
                <Plane key={a} x={Math.sin((a * Math.PI) / 180) * 100} z={Math.cos((a * Math.PI) / 180) * 70} y={-14} w={a % 180 ? 140 : 200} h={28} rotate={`rotateY(${a}deg)`} style={{ background: woodBg }} />
            ))}
            <Cylinder r={30} h={LECTERN - 40} n={8} y={-28} texture={wood} size={120} />
            <Group transform={`translate3d(0, ${-LECTERN}px, 0) rotateX(55deg)`}>
                <Plane w={2 * PW + 90} h={PH + 80} style={{ background: woodBg, boxShadow: "0 8px 20px rgba(0,0,0,0.6)" }} />
                {/* The book: leather cover, page edges, two pages. */}
                <Plane z={4} w={2 * PW + 36} h={PH + 26} className="rounded-md" style={{ background: "radial-gradient(ellipse at 40% 30%, #6b2d1a, #3a160c 70%)", boxShadow: "inset 0 0 12px rgba(0,0,0,0.8)" }} />
                <Plane z={8} w={2 * PW + 12} h={PH + 10} className="rounded-sm" style={{ background: "repeating-linear-gradient(180deg, #d9c9a3 0 1px, #bfae86 1px 2px)" }} />
                <Plane z={14} w={2 * PW} h={PH} style={{ transformStyle: "preserve-3d" }}>
                    {/* Bookmarks: one ribbon per kind of project. */}
                    {categories.map((c, i) => {
                        const active = p?.category === c;
                        return (
                            <button
                                key={c}
                                onClick={when(focused, () => go(firstOf(c)))}
                                className={`${cinzel} absolute bottom-full w-[58px] pt-1.5 text-[11px] text-white/90 rounded-t-sm shadow-[0_-2px_6px_rgba(0,0,0,0.5)] transition-[height] ${active ? "h-12" : "h-9 hover:h-11"}`}
                                style={{ left: PW + 30 + i * 64, background: `linear-gradient(90deg, ${RIBBON[c]}, ${RIBBON[c]}cc 50%, ${RIBBON[c]})` }}
                            >
                                {c}
                            </button>
                        );
                    })}
                    <span className="absolute top-full left-[46%] w-4 h-24 bg-gradient-to-b from-red-800 to-red-950 [clip-path:polygon(0_0,100%_0,100%_100%,50%_88%,0_100%)]" />
                    <div className={`absolute left-0 top-0 h-full overflow-hidden px-7 pt-7 pb-9 ${ink}`} style={{ width: PW, background: paper("left") }}>
                        {p ? (
                            <>
                                <p className="text-[10px] uppercase tracking-[0.25em] opacity-70">
                                    {p.category} · {p.when}
                                </p>
                                <h3 className={`${cinzel} text-[22px] leading-tight mt-1`}>{p.title}</h3>
                                <p className="italic text-[13px] opacity-80">{p.subtitle}</p>
                                <div className="mt-3 p-1.5 border border-[#7a5c3a]/60 shadow-[inset_0_0_10px_rgba(90,60,30,0.4)]">
                                    <img src={p.image} alt="" className="w-full h-[150px] object-cover sepia-[0.35] contrast-[0.95] mix-blend-multiply" />
                                </div>
                                {p.badge && <p className="mt-2 text-[11px] italic opacity-75">{p.badge}</p>}
                                {p.team.length > 1 && <p className="mt-1 text-[11px] opacity-75">With {p.team.join(", ")}</p>}
                            </>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center">
                                <p className="text-3xl opacity-70">❦</p>
                                <h3 className={`${cinzel} text-[26px] leading-tight mt-2`}>Grimoire of Works</h3>
                                <p className="italic text-[13px] mt-3 opacity-80">Every project, bound in one book. Pull a ribbon, or turn the pages from their corners.</p>
                            </div>
                        )}
                        {spread > 0 && (
                            <button onClick={when(focused, () => go(spread - 1))} aria-label="Previous page" className="absolute left-0 bottom-0 w-14 h-14 text-left pl-3 pt-6 text-lg opacity-60 hover:opacity-100 bg-[linear-gradient(225deg,transparent_50%,rgba(120,90,50,0.25)_50%)]">
                                ‹
                            </button>
                        )}
                        <span className="absolute bottom-3 left-1/2 text-[11px] opacity-60">{2 * spread + 1}</span>
                    </div>
                    <div className={`absolute right-0 top-0 h-full px-7 pt-7 pb-10 ${ink}`} style={{ width: PW, background: paper("right") }}>
                        <div className="h-full overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:#a08460_transparent]">
                            {p ? (
                                <>
                                    {p.lines.map((l, i) => (
                                        <p key={i} className="text-[12.5px] leading-snug mb-1.5">
                                            {l}
                                        </p>
                                    ))}
                                    {p.links.map((l) => (
                                        <a key={l.url} href={l.url} target="_blank" rel="noopener" onClick={(e) => (focused ? e.stopPropagation() : e.preventDefault())} className="block text-[12.5px] underline decoration-[#7a5c3a] text-[#5b2c0e] hover:text-red-900">
                                            ✒ {l.label}
                                        </a>
                                    ))}
                                </>
                            ) : (
                                categories.map((c) => (
                                    <div key={c} className="mb-2">
                                        <h4 className={`${cinzel} text-[14px] border-b border-[#7a5c3a]/40`}>{c}</h4>
                                        {PROJECTS.map((q, i) =>
                                            q.category === c ? (
                                                <button key={q.title} onClick={when(focused, () => go(i + 1))} className="block text-[12px] leading-snug hover:underline">
                                                    {q.title}
                                                </button>
                                            ) : null,
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                        {spread < PROJECTS.length && (
                            <button onClick={when(focused, () => go(spread + 1))} aria-label="Next page" className="absolute right-0 bottom-0 w-14 h-14 text-right pr-3 pt-6 text-lg opacity-60 hover:opacity-100 bg-[linear-gradient(135deg,transparent_50%,rgba(120,90,50,0.25)_50%)]">
                                ›
                            </button>
                        )}
                        <span className="absolute bottom-3 left-1/2 text-[11px] opacity-60">{2 * spread + 2}</span>
                    </div>
                    {/* The page being turned. */}
                    {turn && (
                        <div
                            key={turn.k}
                            className={`pointer-events-none absolute top-0 h-full ${turn.dir === 1 ? "animate-[turn-next_0.7s_ease-in-out_forwards]" : "animate-[turn-prev_0.7s_ease-in-out_forwards]"}`}
                            style={{ width: PW, left: turn.dir === 1 ? PW : 0, transformOrigin: turn.dir === 1 ? "left center" : "right center", background: paper(turn.dir === 1 ? "right" : "left") }}
                        />
                    )}
                </Plane>
            </Group>
        </>
    );
}

/* ─────────────────────────────── Scroll · CV ─────────────────────────────── */

const CW = 440, CH = Math.round((440 * 1871) / 1323), ROD = 735;

export function Scroll({ focused }: ViewProps) {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        if (!focused) setOpen(false);
    }, [focused]);
    const toggle = when(focused, () => setOpen(!open));
    const rod = "linear-gradient(180deg, #2b1709, #8b5530 35%, #c08050 50%, #6b3d1d 70%, #1c0f06)";
    const roll = "linear-gradient(180deg, #8a7550, #e9dbb8 30%, #fff6dd 45%, #cdb88d 75%, #6f5a38)";

    return (
        <>
            {/* Cord and nail. */}
            <Plane y={-ROD - 34} z={2} w={CW} h={60} className="pointer-events-none">
                <svg viewBox="0 0 440 60" className="w-full h-full overflow-visible">
                    <path d="M40 58 L220 8 L400 58" fill="none" stroke="#7c5a35" strokeWidth="3" />
                    <circle cx="220" cy="8" r="6" fill="#3f3f46" stroke="#18181b" strokeWidth="2" />
                </svg>
            </Plane>
            <Plane y={-ROD + CH / 2 + 6} z={4} w={CW} h={CH} onClick={toggle} className="cursor-pointer">
                <div
                    className="absolute inset-x-0 top-0 overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
                    style={{ height: open ? CH : 0, transition: "height 1.6s cubic-bezier(0.45,0,0.2,1)", background: `url(${grain(9)}) 0 0 / 256px, #ead9b2`, backgroundBlendMode: "multiply" }}
                >
                    <img src={CV_IMAGE} alt="Ambroise Jacquemet's CV" className="w-full mix-blend-multiply sepia-[0.15] opacity-95" />
                    <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_40px_rgba(110,80,40,0.55)]" />
                </div>
                {/* The lower roll travels down as the paper unrolls. */}
                <div className="absolute -inset-x-3 h-8 rounded-full shadow-[0_6px_12px_rgba(0,0,0,0.6)]" style={{ top: (open ? CH : 0) - 4, background: roll, transition: "top 1.6s cubic-bezier(0.45,0,0.2,1)" }} />
                {!open && (
                    <span className={`${cinzel} absolute left-1/2 -translate-x-1/2 top-9 px-3 py-1 text-[13px] text-[#3b2410] bg-[#e7d6ae] shadow-md rotate-[-3deg]`}>
                        Curriculum Vitae
                    </span>
                )}
                {open && (
                    <a
                        href={CV}
                        target="_blank"
                        rel="noopener"
                        onClick={(e) => e.stopPropagation()}
                        title="Take a copy (PDF)"
                        className={`${cinzel} absolute left-1/2 -translate-x-1/2 w-16 h-16 rounded-full flex items-center justify-center text-[11px] text-red-100 bg-[radial-gradient(circle_at_40%_35%,#dc2626,#7f1d1d_70%)] shadow-[0_3px_8px_rgba(0,0,0,0.6)] hover:scale-110 transition animate-in fade-in delay-1000 duration-500 fill-mode-backwards`}
                        style={{ top: CH + 20 }}
                    >
                        PDF
                    </a>
                )}
            </Plane>
            <Plane y={-ROD} z={6} w={CW + 60} h={22} onClick={toggle} className="rounded-full cursor-pointer shadow-[0_4px_8px_rgba(0,0,0,0.7)]" style={{ background: rod }} />
        </>
    );
}

/* ─────────────────────────────── Raven · contact ─────────────────────────────── */

export function Raven({ focused, face }: ViewProps) {
    const [caw, setCaw] = useState(0);
    return (
        <>
            <Shadow w={200} h={120} />
            <Billboard face={face}>
                <Plane y={-230} w={240} h={460} onClick={when(focused, () => setCaw(caw + 1))} className="cursor-pointer">
                    <svg viewBox="0 0 240 460" className="w-full h-full overflow-visible">
                        <defs>
                            <linearGradient id="perch" x1="0" x2="1">
                                <stop offset="0" stopColor="#1c0f06" />
                                <stop offset="0.4" stopColor="#6b4428" />
                                <stop offset="1" stopColor="#2b1709" />
                            </linearGradient>
                            <radialGradient id="plumage" cx="0.45" cy="0.3" r="0.8">
                                <stop offset="0" stopColor="#2a3042" />
                                <stop offset="0.5" stopColor="#0c0e16" />
                                <stop offset="1" stopColor="#030305" />
                            </radialGradient>
                            <linearGradient id="beak" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0" stopColor="#52525b" />
                                <stop offset="1" stopColor="#09090b" />
                            </linearGradient>
                        </defs>
                        {/* Gnarled perch. */}
                        <path d="M112 460 C106 400 120 350 110 300 C102 260 118 230 114 196 L128 196 C134 232 120 262 128 300 C136 350 124 400 132 460 Z" fill="url(#perch)" />
                        <path d="M18 196 C60 186 100 192 128 188 C160 184 196 190 224 182 L226 196 C196 204 160 200 128 204 C96 208 60 204 20 210 Z" fill="url(#perch)" />
                        <path d="M60 196 C54 210 46 214 38 216" stroke="#2b1709" strokeWidth="5" fill="none" strokeLinecap="round" />
                        <g key={caw} className={caw ? "animate-[hop_0.6s_ease-out]" : ""} style={{ transformOrigin: "120px 190px", transformBox: "view-box" }}>
                            <path d="M66 140 L26 196 L44 192 L34 210 L56 196 L52 214 L84 160 Z" fill="#06070b" />
                            <path d="M56 124 C56 86 94 66 132 74 C156 79 168 98 162 120 C154 150 118 170 84 166 C66 162 56 144 56 124 Z" fill="url(#plumage)" />
                            <path d="M66 114 C84 90 126 88 148 104 C126 108 104 126 96 156 C82 148 70 132 66 114 Z" fill="#0a0c14" />
                            {[0, 1, 2, 3].map((i) => (
                                <path key={i} d={`M${82 + i * 12} ${116 + i * 6} C${96 + i * 12} ${108 + i * 4} ${112 + i * 10} ${106 + i * 4} ${126 + i * 6} ${108 + i * 3}`} stroke="rgba(110,130,190,0.28)" strokeWidth="1.5" fill="none" />
                            ))}
                            <path d="M100 164 L96 188 M112 164 L114 188" stroke="#27272a" strokeWidth="4" strokeLinecap="round" />
                            <path d="M88 190 L104 188 M106 190 L122 188" stroke="#27272a" strokeWidth="3" strokeLinecap="round" />
                            <circle cx="146" cy="62" r="25" fill="url(#plumage)" />
                            <path d="M128 78 L132 96 L138 82 L144 98 L150 82 L156 92" stroke="#0a0c14" strokeWidth="5" fill="none" strokeLinejoin="round" />
                            <path d="M164 52 C182 52 200 58 210 68 C194 70 180 72 166 74 Z" fill="url(#beak)" />
                            <path d="M166 66 C180 66 194 67 206 68" stroke="#000" strokeWidth="1" />
                            <circle cx="153" cy="56" r="5" fill="#000" stroke="rgba(251,191,36,0.55)" strokeWidth="1.5" />
                            <circle cx="151.5" cy="54.5" r="1.6" fill="#fff" />
                        </g>
                    </svg>
                    {caw > 0 && (
                        <span key={caw} className={`${cinzel} absolute right-0 top-4 text-amber-100 text-lg animate-out fade-out duration-1000 fill-mode-forwards`}>
                            Kraa!
                        </span>
                    )}
                </Plane>
                {/* The message nailed to the perch: where to reach Ambroise. */}
                <Plane y={-150} z={10} w={230} h={190} style={{ background: `url(${grain(13)}) 0 0 / 256px, #e3d0a6`, backgroundBlendMode: "multiply", clipPath: "polygon(2% 4%, 30% 0, 62% 3%, 98% 1%, 100% 40%, 97% 96%, 60% 100%, 22% 97%, 0 100%, 3% 50%)" }} className="shadow-lg">
                    <span className="absolute left-1/2 top-2 -translate-x-1/2 w-3 h-3 rounded-full bg-zinc-700 shadow-inner" />
                    <div className="px-6 pt-7 text-[#2b1d10]">
                        <h3 className={`${cinzel} text-[15px] mb-1.5`}>Send word to Ambroise</h3>
                        {CONTACT.map(([name, url]) => (
                            <a key={name} href={url} target="_blank" rel="noopener" onClick={(e) => (focused ? e.stopPropagation() : e.preventDefault())} className="block text-[13px] leading-relaxed underline decoration-[#7a5c3a]/60 hover:text-red-900">
                                ✒ {name}
                            </a>
                        ))}
                    </div>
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
            <Plane y={-150} z={2} w={330} h={300} className="cursor-pointer" style={{ clipPath: rim, background: `radial-gradient(ellipse at 50% 60%, rgba(200,220,240,0.25), transparent 70%), url(${stone}) 0 0 / 200px` }}>
                <div className="absolute inset-0" style={{ clipPath: mouth, background: "radial-gradient(ellipse at 55% 42%, rgba(235,244,255,0.95) 0, rgba(170,200,230,0.6) 10%, rgba(40,55,70,0.9) 32%, #030405 62%)" }} />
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

/* ─────────────────────────────── Scenery ─────────────────────────────── */

/** A wall torch: iron sconce, live flame, warm light on the wall behind it. */
export function Torch() {
    return (
        <>
            <Plane y={-420} z={1} w={700} h={700} className="pointer-events-none rounded-full animate-[flicker_2.5s_ease-in-out_infinite] bg-[radial-gradient(closest-side,rgba(251,146,60,0.32),rgba(251,146,60,0.1)_45%,transparent)]" />
            <Plane y={-400} z={8} w={60} h={130} className="pointer-events-none">
                <svg viewBox="0 0 60 130" className="w-full h-full overflow-visible">
                    <defs>
                        <linearGradient id="torchFlame" x1="0" y1="1" x2="0" y2="0">
                            <stop offset="0" stopColor="#dc2626" />
                            <stop offset="0.45" stopColor="#f97316" />
                            <stop offset="1" stopColor="#fde68a" stopOpacity="0.4" />
                        </linearGradient>
                    </defs>
                    <path d="M24 130 L20 60 L40 60 L36 130 Z" fill="#3f2a1a" />
                    <path d="M14 56 L46 56 L42 66 L18 66 Z" fill="#27272a" />
                    <g className="animate-[flame_0.7s_ease-in-out_infinite_alternate]" style={{ transformOrigin: "30px 58px", transformBox: "view-box" }}>
                        <path d="M30 2 C44 22 52 36 44 52 C40 60 20 60 16 52 C8 36 18 22 30 2 Z" fill="url(#torchFlame)" />
                        <path d="M30 24 C38 36 40 44 36 52 C34 56 26 56 24 52 C20 44 24 36 30 24 Z" fill="#fff7d6" opacity="0.85" />
                    </g>
                </svg>
            </Plane>
        </>
    );
}

/** A boulder or stalagmite, as a sprite shaded like the rock around it. */
export function Rock({ w, h, kind }: { w: number; h: number; kind: "boulder" | "stalagmite" | "stalactite" }) {
    const path =
        kind === "boulder"
            ? "M4 100 C0 70 14 40 34 28 C50 10 78 6 96 22 C116 34 124 60 120 100 Z"
            : kind === "stalagmite"
              ? "M10 100 C24 80 34 50 44 20 C50 6 56 4 60 18 C68 46 80 76 110 100 Z"
              : "M10 0 C28 18 38 48 46 80 C50 96 56 98 60 82 C68 52 82 22 110 0 Z";
    return (
        <Plane y={kind === "stalactite" ? h / 2 : -h / 2} w={w} h={h} className="pointer-events-none">
            <svg viewBox={kind === "boulder" ? "0 0 124 100" : "0 0 120 100"} preserveAspectRatio="none" className="w-full h-full overflow-visible">
                <path d={path} fill="url(#cave-rock)" />
                <path d={path} fill="url(#cave-shade)" />
            </svg>
        </Plane>
    );
}
