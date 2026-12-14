import { useEffect, useState } from "react";
import { cinzel, gothic, Group, Ornament, Plane, Shadow, ViewProps, when } from "./props";
import { PROJECTS } from "./story";
import { grain, INK, rng, wood } from "./texture";

/*
 * The bookcase: one shelf per kind of project, one book per project. Taking a book opens it in front
 * of the shelves. Drawn three times larger than it stands in the hall, for the lettering.
 */
export const BOOKCASE = { w: 1260, h: 1440, d: 170 };
const POST = 46, BASE = 330, SHELF = 255, BOARD = 26;
const FRONT = BOOKCASE.d;

/** Leather of each kind of project; the shelf tags and the phone Sheet use it too. */
export const LEATHER: Record<string, string> = { Rust: "#8f3f14", "C++": "#3d3560", Web: "#1f5450", C: "#5f564b" };
const CATEGORIES = [...new Set(PROJECTS.map((p) => p.category))];

type Spine = { index: number; x: number; w: number; h: number; lean: number; shade: number };
const CURIO = 150;

/** Where every book stands: shelves filled from alternate ends, the last book of a row leaning on the others. */
const SHELVES = CATEGORIES.map((category, row) => {
    const rand = rng(row * 17 + 5);
    const fromLeft = row % 2 === 0;
    const side = fromLeft ? 1 : -1;
    let at = side * (-BOOKCASE.w / 2 + POST + 16);
    const all = PROJECTS.flatMap((p, index) => (p.category === category ? [index] : []));
    const books = all.map((index, i): Spine => {
        const w = 80 + Math.round(rand() * 26), h = 186 + Math.round(rand() * 34);
        const last = i === all.length - 1 && i > 0;
        if (last) at += side * 30;
        const x = at + (side * w) / 2;
        at += side * (w + 2);
        return { index, x, w, h, lean: last ? -side * 8 : 0, shade: rand() * 0.35 };
    });
    // What is left of the shelf, if there is enough of it for a curio.
    const room = BOOKCASE.w / 2 - POST - side * at;
    return { category, row, books, curio: room > CURIO + 40 ? at + side * (40 + CURIO / 2) : null };
});

const shelfY = (row: number) => -(BOOKCASE.h - 90 - SHELF * (row + 1)); // top of the board the row stands on

function BookSpine({ book, focused, onTake }: { book: Spine; focused: boolean; onTake: () => void }) {
    const p = PROJECTS[book.index];
    const color = LEATHER[p.category] ?? "#5c1710";
    const size = Math.min(38, (book.h - 62) / (0.47 * p.title.length));
    return (
        <Group transform={`translate3d(${book.x}px, 0, 0) rotateZ(${book.lean}deg)`}>
            <Plane y={-book.h} z={FRONT - 88} w={book.w - 6} h={110} rotate="rotateX(90deg)" className="pointer-events-none" style={{ background: `repeating-linear-gradient(90deg, #bfa977 0 3px, #8d7950 3px 5px)`, boxShadow: `inset 0 0 0 4px ${INK}` }} />
            <Plane y={-book.h / 2} z={FRONT - 32} w={book.w} h={book.h}>
                <button
                    onClick={when(focused, onTake)}
                    tabIndex={focused ? 0 : -1}
                    aria-label={`Take the book: ${p.title}`}
                    className="relative w-full h-full rounded-t-[10px] overflow-hidden outline-none transition duration-200 hover:-translate-y-3 hover:brightness-150 focus-visible:-translate-y-3 focus-visible:brightness-150"
                    style={{ background: `linear-gradient(90deg, rgba(255,235,200,0.22) 8%, transparent 9% 62%, rgba(0,0,0,0.4) 63%), linear-gradient(rgba(0,0,0,${book.shade}), rgba(0,0,0,${book.shade})), ${color}`, boxShadow: `inset 0 0 0 5px ${INK}` }}
                >
                    {[14, 26, book.h - 30, book.h - 18].map((y, i) => (
                        <span key={y} className="absolute inset-x-[5px] bg-[#c9a35a]" style={{ top: y, height: i === 1 || i === 2 ? 2 : 5 }} />
                    ))}
                    <span className={`${gothic} absolute inset-0 flex items-center justify-center [writing-mode:vertical-rl] whitespace-nowrap leading-none text-[#f0d9a2] [text-shadow:0_0_3px_#000,0_0_3px_#000]`} style={{ fontSize: size }}>
                        {p.title}
                    </span>
                </button>
            </Plane>
        </Group>
    );
}

/** What gathers dust where the books stop. */
function Curio({ kind }: { kind: number }) {
    const ink = { stroke: INK, strokeWidth: 5, strokeLinejoin: "round" } as const;
    return (
        <svg viewBox="0 0 160 160" className="w-full h-full overflow-visible" aria-hidden>
            {kind === 0 && (
                <g {...ink}>
                    <path d="M28 158 L28 148 L132 148 L132 158 Z M28 12 L132 12 L132 22 L28 22 Z" fill="#7d5a2b" />
                    <path d="M42 22 C42 60 74 70 74 85 C74 100 42 110 42 148 L118 148 C118 110 86 100 86 85 C86 70 118 60 118 22 Z" fill="#8fa39c" fillOpacity="0.55" />
                    <path d="M54 42 L106 42 C100 60 84 66 80 76 C76 66 60 60 54 42 Z M50 146 C56 124 72 120 80 108 C88 120 104 124 110 146 Z" fill="#c9a35a" strokeWidth="2" />
                    <path d="M36 22 L36 148 M124 22 L124 148" strokeWidth="8" />
                </g>
            )}
            {kind === 1 && (
                <g {...ink}>
                    <path d="M22 158 C8 118 34 96 44 88 L44 52 L68 52 L68 88 C80 96 104 118 90 158 Z" fill="#3f6b4a" />
                    <path d="M42 40 L70 40 L70 54 L42 54 Z" fill="#8a6a42" />
                    <path d="M100 158 L100 96 L112 84 L112 64 L130 64 L130 84 L142 96 L142 158 Z" fill="#7c1f2a" />
                    <path d="M30 140 C24 122 36 108 44 102" stroke="#9fd0a8" strokeWidth="4" fill="none" />
                </g>
            )}
            {kind === 2 && (
                <g {...ink}>
                    <path d="M26 92 C22 44 54 22 88 24 C124 26 146 54 138 96 L124 114 L124 146 L48 148 L46 120 Z" fill="#b7a688" />
                    <path d="M98 26 C130 34 144 60 138 96 L124 114 L124 146 L98 147 L106 104 Z" fill="#7d6c54" stroke="none" />
                    <path d="M42 84 L72 78 L76 106 L48 108 Z M92 78 L122 82 L118 108 L94 106 Z M78 114 L86 102 L94 114 Z" fill={INK} stroke="none" />
                    <path d="M62 128 L62 147 M76 128 L76 148 M92 128 L92 148 M108 128 L108 147" strokeWidth="4" />
                </g>
            )}
            {kind === 3 && (
                <g {...ink} fill="#cdb98a">
                    <ellipse cx="46" cy="136" rx="22" ry="21" />
                    <ellipse cx="92" cy="136" rx="22" ry="21" />
                    <ellipse cx="69" cy="98" rx="22" ry="21" />
                    <path d="M46 136 a8 8 0 1 1 8 -8 M92 136 a8 8 0 1 1 8 -8 M69 98 a8 8 0 1 1 8 -8" fill="none" strokeWidth="3.5" />
                </g>
            )}
        </svg>
    );
}

const PW = 290, PH = 410;
const paper = (side: "left" | "right") =>
    `linear-gradient(${side === "left" ? "90deg" : "270deg"}, rgba(140,95,40,0.5) 0, rgba(170,125,60,0.32) 20%, rgba(170,125,60,0.32) 80%, rgba(60,35,15,0.75) 100%), url(${grain(5)}) 0 0 / 256px, #d8c49a`;

/** The book the visitor has taken, open at its project. */
function OpenBook({ index, onTurn, onClose }: { index: number; onTurn: (index: number) => void; onClose: () => void }) {
    const [turn, setTurn] = useState<{ dir: 1 | -1; k: number } | null>(null);
    const p = PROJECTS[index];
    const go = (dir: 1 | -1) => {
        if (!PROJECTS[index + dir]) return;
        setTurn({ dir, k: Date.now() });
        onTurn(index + dir);
    };
    const corner = "absolute bottom-0 w-14 h-14 pt-5 text-2xl opacity-60 hover:opacity-100";
    return (
        <div className="relative w-full h-full animate-in fade-in zoom-in-75 duration-500 text-[#2b1d10]" style={{ perspective: 1600 }} onClick={(e) => e.stopPropagation()}>
            <div className="absolute -inset-[18px] rounded-md" style={{ background: LEATHER[p.category] ?? "#5c1710", boxShadow: `inset 0 0 0 5px ${INK}, inset 0 0 0 8px #8c6a35, 0 20px 50px #000` }} />
            <div className="absolute -inset-[5px] bg-[repeating-linear-gradient(180deg,#d9c9a3_0_1px,#a8966c_1px_3px)]" />
            <span className="absolute top-full left-[47%] w-4 h-16 bg-[#7c150e] [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)]" />
            <div key={`l${index}`} className="absolute left-0 top-0 h-full overflow-hidden px-7 pt-7 pb-9" style={{ width: PW, background: paper("left") }}>
                <p className="text-[10px] uppercase tracking-[0.2em] opacity-75">{[p.category, p.when].filter(Boolean).join(" · ")}</p>
                <h3 className={`${gothic} text-[31px] leading-none mt-1`}>{p.title}</h3>
                <p className="italic text-[13px] leading-snug mt-1 opacity-85">{p.subtitle}</p>
                <div className="mt-3 p-1.5 border border-[#7a5c3a]/60">
                    <img src={p.image} alt="" className="w-full h-[150px] object-cover sepia-[0.35]" />
                </div>
                {p.badge && <p className="mt-2 text-[11px] italic opacity-80">{p.badge}</p>}
                {p.team.length > 1 && <p className="mt-1 text-[11px] opacity-80">With {p.team.join(", ")}</p>}
                {index > 0 && (
                    <button onClick={() => go(-1)} aria-label="Previous project" className={`${corner} left-0 text-left pl-3`}>
                        ‹
                    </button>
                )}
            </div>
            <div key={`r${index}`} className="absolute right-0 top-0 h-full px-7 pt-9 pb-11" style={{ width: PW, background: paper("right") }}>
                <div className="h-full overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:#a08460_transparent]">
                    {p.lines.map((l, i) => (
                        <p key={i} className="text-[12.5px] leading-snug mb-1.5">
                            {l}
                        </p>
                    ))}
                    {p.links.map((l) => (
                        <a key={l.url} href={l.url} target="_blank" rel="noopener" className="block text-[13px] leading-relaxed underline decoration-[#7a5c3a] text-[#7c150e] hover:text-red-700">
                            † {l.label}
                        </a>
                    ))}
                </div>
                {index < PROJECTS.length - 1 && (
                    <button onClick={() => go(1)} aria-label="Next project" className={`${corner} right-0 text-right pr-3`}>
                        ›
                    </button>
                )}
            </div>
            {turn && (
                <div
                    key={turn.k}
                    className={`pointer-events-none absolute top-0 h-full ${turn.dir === 1 ? "animate-[turn-next_0.7s_ease-in-out_forwards]" : "animate-[turn-prev_0.7s_ease-in-out_forwards]"}`}
                    style={{ width: PW, left: turn.dir === 1 ? PW : 0, transformOrigin: turn.dir === 1 ? "left center" : "right center", background: paper(turn.dir === 1 ? "right" : "left") }}
                />
            )}
            <button onClick={onClose} className={`${cinzel} absolute right-0 -top-[52px] h-8 px-3 text-[12px] font-bold text-[#e0c48c] bg-[#0d0908] border border-[#6b5432] hover:border-[#e0b25c] hover:text-white`}>
                Put it back ×
            </button>
        </div>
    );
}

export default function Bookcase({ focused }: ViewProps) {
    const [open, setOpen] = useState<number | null>(null);
    useEffect(() => {
        if (!focused) setOpen(null);
    }, [focused]);
    // Escape puts the book back first; only then does it step away from the shelves.
    useEffect(() => {
        if (open === null) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            e.stopImmediatePropagation();
            setOpen(null);
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, [open]);

    const { w, h, d } = BOOKCASE;
    const planks = wood([96, 58, 34], 5);
    const oak = (shade: number, size = "520px 260px") => `linear-gradient(rgba(6,4,3,${shade}), rgba(6,4,3,${shade})), url(${planks}) 0 0 / ${size}`;
    const edge = (px: number) => `inset 0 0 0 ${px}px ${INK}`;
    return (
        <>
            <Shadow w={w + 200} h={d + 260} />
            {/* Back, sides, boards. */}
            <Plane y={-h / 2} z={4} w={w} h={h} style={{ background: oak(0.72) }} />
            {[-1, 1].map((s) => (
                <Plane key={s} x={(s * w) / 2} y={-h / 2} z={d / 2} w={d} h={h} rotate="rotateY(90deg)" style={{ background: oak(0.5), boxShadow: edge(8) }} />
            ))}
            {SHELVES.map(({ category, row, books, curio }) => (
                <Group key={category} transform={`translate3d(0, ${shelfY(row)}px, 0)`}>
                    <Plane y={0} z={d / 2} w={w - 2 * POST} h={d} rotate="rotateX(90deg)" style={{ background: oak(0.45) }} />
                    {/* Shadow cast by the board above. */}
                    <Plane y={-SHELF + BOARD + 40} z={8} w={w} h={110} className="pointer-events-none bg-gradient-to-b from-[#060403] to-transparent" />
                    {books.map((b) => (
                        <BookSpine key={b.index} book={b} focused={focused && open === null} onTake={() => setOpen(b.index)} />
                    ))}
                    {curio !== null && (
                        <Plane x={curio} y={-CURIO / 2} z={d - 70} w={CURIO} h={CURIO} className="pointer-events-none">
                            <Curio kind={row} />
                        </Plane>
                    )}
                    <Plane y={BOARD / 2} z={d} w={w - 2 * POST + 10} h={BOARD} style={{ background: oak(0.05, "520px 120px"), boxShadow: edge(4) }} />
                    <Plane y={BOARD / 2} z={d + 8} w={190} h={44} className="flex items-center justify-center" style={{ background: "linear-gradient(#b98f4c 0 50%, #8c6a35 50%)", boxShadow: edge(5) }}>
                        <span className={`${cinzel} font-bold text-[25px] leading-none text-[#1c120a]`}>{category}</span>
                    </Plane>
                </Group>
            ))}
            {/* Posts, cupboard, cornice. */}
            {[-1, 1].map((s) => (
                <Plane key={s} x={s * (w / 2 - POST / 2)} y={-h / 2} z={d + 2} w={POST} h={h} style={{ background: oak(0.1, "260px 520px"), boxShadow: edge(6) }} />
            ))}
            <Plane y={-BASE / 2} z={d + 4} w={w} h={BASE} style={{ background: oak(0.2), boxShadow: edge(8) }}>
                {[0, 1].map((i) => (
                    <div key={i} className="absolute top-[34px] bottom-[34px] w-[44%]" style={{ left: i ? "52%" : "4%", background: oak(0.35), boxShadow: `${edge(6)}, inset 0 0 0 26px rgba(120,76,44,0.55), inset 0 0 0 32px ${INK}` }}>
                        <span className="absolute top-1/2 w-9 h-9 -mt-4 rounded-full bg-[#b98f4c] border-[5px] border-[#060403]" style={i ? { left: 34 } : { right: 34 }} />
                    </div>
                ))}
            </Plane>
            <Plane y={-h + 34} z={d + 22} w={w + 70} h={76} style={{ background: oak(0, "520px 180px"), boxShadow: edge(8) }}>
                <Ornament className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] text-[#1c120a]" />
            </Plane>
            {open !== null && (
                <>
                    <Plane y={-BASE - 560} z={d + 40} w={w * 3} h={h * 2} onClick={() => setOpen(null)} className="bg-[rgba(6,4,3,0.72)] animate-in fade-in duration-500" />
                    <Group transform={`translate3d(0, ${-BASE - 540}px, ${d + 60}px) scale3d(2.1, 2.1, 2.1)`}>
                        <Plane w={2 * PW} h={PH}>
                            <OpenBook index={open} onTurn={setOpen} onClose={() => setOpen(null)} />
                        </Plane>
                    </Group>
                </>
            )}
        </>
    );
}
