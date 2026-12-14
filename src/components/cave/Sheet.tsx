import { useEffect, useRef, useState } from "react";
import { slugs2 as skills } from "@/components/about/CloudTech";
import { CONTACT } from "@/components/terminal/commands";
import { cinzel, gothic, LEATHER, Ornament } from "./style";
import { ABOUT, JOURNEY, PROJECTS } from "./story";
import { grain } from "./texture";

/*
 * Everything the objects say, as plain HTML. The objects carry their own words, so this is only seen for the
 * raven (contact) and where WebGL is missing; screen readers get it for all of them (see Words in Cave.tsx).
 */

const title = `${gothic} text-[30px] leading-none`;
const rule = "border-[#7a5c3a]/50";

function About() {
    return (
        <>
            {ABOUT.map((s) => (
                <section key={s.heading} className="mb-5 text-center">
                    <h3 className={title}>{s.heading}</h3>
                    <p className="mt-1.5 whitespace-pre-line">{s.text}</p>
                </section>
            ))}
        </>
    );
}

function Journey() {
    const [open, setOpen] = useState(0);
    return (
        <ol>
            {JOURNEY.map((j, i) => (
                <li key={j.when} className={`border-b ${rule}`}>
                    <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="w-full min-h-12 py-2.5 text-left">
                        <span className="block italic text-[15px] opacity-75">{j.when}</span>
                        <span className={`${cinzel} block font-bold leading-tight ${open === i ? "text-[#7c150e]" : ""}`}>{j.what}</span>
                    </button>
                    {open === i && (
                        <div className="pb-3 space-y-1.5 animate-in fade-in duration-500">
                            {j.lines.map((l, k) => (
                                <p key={k}>{l}</p>
                            ))}
                        </div>
                    )}
                </li>
            ))}
        </ol>
    );
}

function Skills({ open, onOpen }: { open: string | null; onOpen: (title: string | null) => void }) {
    const list = Object.values(skills);
    const levels = [...new Set(list.map((s) => s.level))].sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b));
    return (
        <>
            {levels.map((level) => (
                <section key={level} className="mb-4">
                    <h3 className={`${title} mb-1`}>{level}</h3>
                    {list
                        .filter((s) => s.level === level)
                        .map((s) => (
                            <div key={s.title} className={`border-b ${rule}`}>
                                <button onClick={() => onOpen(open === s.title ? null : s.title)} aria-expanded={open === s.title} className={`${cinzel} w-full min-h-11 text-left font-bold ${open === s.title ? "text-[#7c150e]" : ""}`}>
                                    {s.title}
                                </button>
                                {open === s.title && (
                                    <div className="pb-3 animate-in fade-in duration-500">
                                        <p>{s.description}</p>
                                        <ul className="mt-1.5 space-y-1">
                                            {s.uses.map((u) => (
                                                <li key={u}>• {u}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        ))}
                </section>
            ))}
        </>
    );
}
const RANK = ["Expert", "Advanced", "Intermediate", "Familiar", "Beginner"];

function Projects({ index, onOpen: go }: { index: number | null; onOpen: (index: number | null) => void }) {
    if (index === null) {
        return (
            <>
                {[...new Set(PROJECTS.map((p) => p.category))].map((c) => (
                    <section key={c} className="mb-4">
                        <h3 className={`${cinzel} inline-block px-3 py-1 text-white font-bold`} style={{ background: LEATHER[c] }}>
                            {c}
                        </h3>
                        {PROJECTS.map((p, i) =>
                            p.category === c ? (
                                <button key={p.title} onClick={() => go(i)} className={`w-full min-h-12 py-2 text-left border-b ${rule}`}>
                                    <span className={`${gothic} block text-[23px] leading-none`}>{p.title}</span>
                                    <span className="block italic text-[15px] leading-snug opacity-80">{p.subtitle}</span>
                                </button>
                            ) : null,
                        )}
                    </section>
                ))}
            </>
        );
    }
    const p = PROJECTS[index];
    const button = `${cinzel} min-h-11 px-3 border-2 border-[#2b1d10] text-[14px] font-bold disabled:opacity-25 active:bg-[#2b1d10] active:text-[#e6d5ab]`;
    return (
        <article key={index} className="animate-in fade-in duration-500">
            <p className="text-[13px] uppercase tracking-[0.15em] opacity-75">{[p.category, p.when].filter(Boolean).join(" · ")}</p>
            <h3 className={title}>{p.title}</h3>
            <p className="italic opacity-85">{p.subtitle}</p>
            <img src={p.image} alt="" className="my-3 w-full max-h-56 object-cover border-[3px] border-[#1c120a] sepia-[0.35]" />
            {p.badge && <p className="italic opacity-80">{p.badge}</p>}
            {p.team.length > 1 && <p className="opacity-80">With {p.team.join(", ")}</p>}
            <div className="mt-2 space-y-2">
                {p.lines.map((l, i) => (
                    <p key={i}>{l}</p>
                ))}
            </div>
            {p.links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noopener" className="flex items-center min-h-11 underline text-[#7c150e]">
                    † {l.label}
                </a>
            ))}
            <div className="mt-4 flex justify-between gap-2">
                <button className={button} disabled={index === 0} onClick={() => go(index - 1)} aria-label="Previous project">
                    ‹ Prev
                </button>
                <button className={button} onClick={() => go(null)}>
                    Contents
                </button>
                <button className={button} disabled={index === PROJECTS.length - 1} onClick={() => go(index + 1)} aria-label="Next project">
                    Next ›
                </button>
            </div>
        </article>
    );
}

function Contact() {
    return (
        <>
            {CONTACT.map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noopener" className={`flex items-center min-h-14 border-b ${rule} ${gothic} text-[24px] active:text-[#7c150e]`}>
                    † {name}
                </a>
            ))}
        </>
    );
}

const HEADINGS: Record<string, string> = {
    triptych: "The Likeness",
    parchment: "The Path",
    ball: "The Seeing Glass",
    bookcase: "The Collected Works",
    raven: "Send Word to Ambroise",
};

type WordsProps = {
    id: string;
    project: number | null;
    onProject: (index: number | null) => void;
    skill: string | null;
    onSkill: (title: string | null) => void;
};

export function Words({ id, project, onProject, skill, onSkill }: WordsProps) {
    return (
        <>
            {id === "triptych" && <About />}
            {id === "parchment" && <Journey />}
            {id === "ball" && <Skills open={skill} onOpen={onSkill} />}
            {id === "bookcase" && <Projects index={project} onOpen={onProject} />}
            {id === "raven" && <Contact />}
        </>
    );
}

type SheetProps = WordsProps & {
    line: string;
    side: boolean; // on the right of the object rather than under it
    onClose: () => void;
};

export default function Sheet({ line, side, onClose, ...words }: SheetProps) {
    const { id, project } = words;
    const scroller = useRef<HTMLDivElement>(null);
    const close = useRef<HTMLButtonElement>(null);
    useEffect(() => close.current?.focus({ preventScroll: true }), []);
    useEffect(() => {
        scroller.current?.scrollTo(0, 0); // in braces: recent browsers return a promise, which React would take for a cleanup
    }, [project]);
    const heading = HEADINGS[id];
    return (
        <section
            role="dialog"
            aria-label={heading}
            className={`cave-frame absolute z-40 flex flex-col animate-in fade-in duration-500 ${side ? "right-2 inset-y-2 md:right-6 md:inset-y-6 slide-in-from-right-10" : "inset-x-2 bottom-2 h-[60%] slide-in-from-bottom-10"}`}
            style={side ? { width: "var(--sheet)" } : undefined}
        >
            <header className="flex items-center justify-between gap-2 pl-4 pr-2 py-2 shrink-0">
                <h2 className={`${gothic} text-[27px] leading-none text-[#e0b25c]`}>{heading}</h2>
                <button ref={close} onClick={onClose} aria-label="Step back" className="shrink-0 w-11 h-11 text-2xl leading-none text-[#e6d9bf] border border-[#6b5432] bg-[#3d0908] hover:bg-[#7c150e] outline-none focus-visible:border-[#e0b25c]">
                    ×
                </button>
            </header>
            <div
                ref={scroller}
                className="flex-1 min-h-0 mx-2 mb-2 overflow-y-auto overscroll-contain touch-pan-y select-text px-4 md:px-8 py-4 md:py-6 text-[17px] md:text-[18.5px] leading-snug text-[#23170c] [scrollbar-width:thin] [scrollbar-color:#6b5432_transparent]"
                style={{ background: `url(${grain(5)}) 0 0 / 256px, #d8c49a`, backgroundBlendMode: "multiply", boxShadow: "inset 0 0 0 3px #060403, inset 0 0 36px rgba(60,35,15,0.6)" }}
            >
                {project === null && (
                    <>
                        <p className="italic text-center opacity-80">{line}</p>
                        <Ornament className="w-36 mx-auto mt-2 mb-4" />
                    </>
                )}
                <Words {...words} />
            </div>
        </section>
    );
}
