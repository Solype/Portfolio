import { PointerEvent, ReactNode, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp, ChevronDown, Flame, Terminal as TerminalIcon, X } from "lucide-react";
import { projectsList } from "@/page/Projects";
import { LANGUAGES } from "@/page/About";
import { slugs2 as skills } from "@/components/about/CloudTech";
import { propsSoftSkill } from "@/components/about/SoftSkills";
import { journey } from "@/components/home/HomePage4";
import { ProjectType } from "@/components/projects/Projects";
import { CONTACT, plain, tidy } from "@/components/terminal/commands";
import CV from "@/assets/contact/AmbroiseJACQUEMET_CV.pdf";

const FONTS = "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=IM+Fell+English:ital@0;1&display=swap";
const title = "font-['Cinzel',serif]";

/** Rarity follows the scale of the project, read from its date line. */
function rarity(readTime = ""): [string, string] {
    if (/personal/i.test(readTime)) return ["Legendary", "#f59e0b"];
    if (/3rd year|Chung-Ang/.test(readTime)) return ["Epic", "#a855f7"];
    if (/2nd year/.test(readTime)) return ["Rare", "#3b82f6"];
    return ["Common", "#a8a29e"];
}

/** Each language is a school of magic. */
const ELEMENT: Record<string, [string, string]> = {
    Rust: ["Ferric", "#f97316"],
    "C++": ["Arcane", "#c084fc"],
    Web: ["Ethereal", "#22d3ee"],
    C: ["Earthen", "#84cc16"],
};

const CRYSTAL: Record<string, string> = {
    Advanced: "from-violet-300 via-fuchsia-500 to-violet-900",
    Intermediate: "from-sky-200 via-sky-500 to-indigo-900",
    Familiar: "from-teal-200 via-teal-600 to-slate-900",
};

// Faint stone grain, drawn by an SVG noise filter.
const STONE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.09'/%3E%3C/svg%3E")`;

function Section({ id, name, depth, children }: { id: string; name: string; depth: string; children: ReactNode }) {
    return (
        <motion.section
            id={id}
            className="relative max-w-6xl mx-auto px-6 py-24"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.8 }}
        >
            <p className="text-center text-amber-700/80 tracking-[0.4em] text-xs uppercase">{depth}</p>
            <h2 className={`${title} text-center text-3xl md:text-5xl text-amber-200 mt-2 mb-14 [text-shadow:0_0_20px_rgba(251,191,36,0.35)]`}>
                {name}
            </h2>
            {children}
        </motion.section>
    );
}

/** Lines of a description; "Label: url" lines become links. */
function Inscription({ text }: { text: string }) {
    return (
        <div className="space-y-3">
            {text.split("\n").map((line, i) => {
                const link = line.match(/^(.{1,30}): ((?:https?:\/\/|mailto:)\S+)$/);
                if (link)
                    return (
                        <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer"
                            className={`${title} inline-block mr-3 px-4 py-2 border border-amber-700/60 text-amber-200 hover:bg-amber-900/30 hover:border-amber-400 transition`}>
                            {link[1]}
                        </a>
                    );
                if (line.startsWith("- ")) return <p key={i} className="pl-4">✦ {line.slice(2)}</p>;
                return <p key={i}>{line}</p>;
            })}
        </div>
    );
}

function Artifact({ project, category, onOpen }: { project: ProjectType; category: string; onOpen: () => void }) {
    const { cardProps } = project;
    const [rank, color] = rarity(cardProps.author.readTime);
    const [element, elementColor] = ELEMENT[category] ?? ["Unknown", "#a8a29e"];
    return (
        <button
            onClick={onOpen}
            className="group text-left bg-stone-950/80 border border-stone-800 p-3 transition duration-300 hover:-translate-y-1"
            style={{ boxShadow: `0 0 0 1px ${color}33, 0 0 24px -8px ${color}` }}
        >
            <div className="overflow-hidden aspect-video bg-black">
                {cardProps.backgroundImage && (
                    <img src={cardProps.backgroundImage} alt="" loading="lazy"
                        className="w-full h-full object-cover sepia-[.7] brightness-50 group-hover:sepia-0 group-hover:brightness-90 group-hover:scale-105 transition duration-500" />
                )}
            </div>
            <div className="flex justify-between text-xs mt-3 tracking-widest uppercase">
                <span style={{ color }}>{rank}</span>
                <span style={{ color: elementColor }}>{element}</span>
            </div>
            <h3 className={`${title} text-xl text-stone-100 mt-1`}>{cardProps.content.title}</h3>
            <p className="text-stone-400 italic mt-1">{cardProps.content.description}</p>
        </button>
    );
}

export default function Cave({ onClassic, onTerminal }: { onClassic: () => void; onTerminal: () => void }) {
    const rootRef = useRef<HTMLDivElement>(null);
    // Touch screens have no pointer to carry the torch: start with every torch lit there.
    const [lit, setLit] = useState(() => window.matchMedia("(pointer: coarse)").matches);
    const [depth, setDepth] = useState(0);
    const [open, setOpen] = useState<{ project: ProjectType; category: string } | null>(null);
    const [crystal, setCrystal] = useState<string | null>(null);

    useEffect(() => {
        if (document.querySelector(`link[href="${FONTS}"]`)) return;
        const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONTS });
        document.head.appendChild(link);
    }, []);

    useEffect(() => {
        const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
        window.addEventListener("keydown", close);
        return () => window.removeEventListener("keydown", close);
    }, []);

    // The torch follows the pointer through CSS variables, without re-rendering.
    const moveTorch = (e: PointerEvent) => {
        rootRef.current?.style.setProperty("--x", `${e.clientX}px`);
        rootRef.current?.style.setProperty("--y", `${e.clientY}px`);
    };

    const skill = crystal ? skills[crystal] : null;
    const opened = open?.project.projectProps;

    return (
        <div
            ref={rootRef}
            onPointerMove={moveTorch}
            onScroll={(e) => setDepth(Math.round(e.currentTarget.scrollTop / 12))}
            className="fixed inset-0 z-50 overflow-y-auto bg-[#0b0908] text-stone-300 font-['IM_Fell_English',serif] text-lg leading-relaxed [--x:50vw] [--y:35vh]"
            style={{ backgroundImage: `${STONE}, radial-gradient(ellipse at top, #1c1410 0%, #0b0908 60%)` }}
        >
            {/* Darkness around the torch, and the torch's warm flickering glow. */}
            {!lit && (
                <>
                    <div className="pointer-events-none fixed inset-0 z-30 bg-[radial-gradient(circle_at_var(--x)_var(--y),transparent_0,rgba(6,4,3,0.45)_240px,rgba(6,4,3,0.8)_560px)]" />
                    <div className="pointer-events-none fixed inset-0 z-30 animate-[flicker_2.5s_ease-in-out_infinite] bg-[radial-gradient(circle_at_var(--x)_var(--y),rgba(255,160,60,0.16)_0,transparent_260px)]" />
                </>
            )}
            {/* Embers drifting up. */}
            <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
                {Array.from({ length: 22 }, (_, i) => (
                    <span
                        key={i}
                        className="absolute bottom-[-10px] w-1 h-1 rounded-full bg-amber-400 shadow-[0_0_6px_2px_rgba(251,146,60,0.7)] animate-[ember_linear_infinite]"
                        style={{ left: `${(i * 37) % 100}%`, animationDuration: `${9 + (i % 5) * 3}s`, animationDelay: `${-(i * 1.7)}s` }}
                    />
                ))}
            </div>

            {/* Exits and the torch switch. */}
            <nav className={`${title} fixed top-4 right-4 z-40 flex gap-2 text-sm`}>
                <button onClick={() => setLit(!lit)} className="flex items-center gap-2 px-3 py-2 bg-black/60 border border-amber-800/60 text-amber-200 hover:border-amber-400">
                    <Flame className="w-4 h-4" /> {lit ? "Hold one torch" : "Light every torch"}
                </button>
                <button onClick={onTerminal} className="flex items-center gap-2 px-3 py-2 bg-black/60 border border-stone-700 hover:border-stone-400">
                    <TerminalIcon className="w-4 h-4" /> Shell
                </button>
                <button onClick={onClassic} className="flex items-center gap-2 px-3 py-2 bg-black/60 border border-stone-700 hover:border-stone-400">
                    <ArrowUp className="w-4 h-4" /> Surface
                </button>
            </nav>
            <div className={`${title} hidden md:block fixed left-4 bottom-4 z-40 text-amber-700 text-sm tracking-widest`}>
                Depth · {depth} m
            </div>

            {/* Entrance */}
            <header className="relative z-10 h-screen flex flex-col items-center justify-center text-center px-6">
                <p className="italic text-stone-500 mb-6">You light a torch and step into the dark.</p>
                <h1 className={`${title} text-5xl md:text-8xl font-bold bg-gradient-to-b from-amber-100 via-amber-300 to-amber-700 bg-clip-text text-transparent [filter:drop-shadow(0_0_25px_rgba(251,191,36,0.35))]`}>
                    Ambroise Jacquemet
                </h1>
                <p className={`${title} mt-6 text-lg md:text-2xl text-stone-400 tracking-[0.3em] uppercase`}>Full Stack Developer · Epitech</p>
                <a href="#wall" className="mt-20 flex flex-col items-center text-amber-600 hover:text-amber-300">
                    <span className={`${title} tracking-widest`}>Descend</span>
                    <ChevronDown className="w-8 h-8 animate-bounce" />
                </a>
            </header>

            <div className="relative z-10">
                <Section id="wall" name="The Carved Wall" depth="I · My journey">
                    <div className="relative">
                        <div className="absolute left-4 md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-amber-700/0 via-amber-700/60 to-amber-700/0" />
                        {journey.map((step, i) => {
                            const [when, what] = step.title.split(": ");
                            return (
                                <div key={step.title} className={`relative pl-12 md:pl-0 mb-12 md:w-1/2 ${i % 2 ? "md:ml-auto md:pl-12" : "md:pr-12"}`}>
                                    <span className={`absolute top-3 left-[11px] md:left-auto ${i % 2 ? "md:-left-[7px]" : "md:-right-[7px]"} w-3.5 h-3.5 rotate-45 bg-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.9)]`} />
                                    <div className="bg-stone-900/70 border border-stone-700/70 p-6 shadow-[inset_0_0_30px_rgba(0,0,0,0.8)]">
                                        <p className={`${title} text-amber-500 text-sm tracking-widest`}>{when}</p>
                                        <h3 className={`${title} text-xl text-stone-100 mb-3`}>{what}</h3>
                                        <Inscription text={tidy(plain(step.content))} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Section>

                <Section id="vein" name="The Crystal Vein" depth="II · What I master">
                    <div className="flex flex-wrap justify-center gap-x-6 gap-y-10">
                        {Object.entries(skills).map(([name, s]) => (
                            <button key={name} onClick={() => setCrystal(crystal === name ? null : name)} className="group flex flex-col items-center w-24">
                                {/* The glow sits on a wrapper: clip-path would cut it off the crystal itself. */}
                                <span className="animate-[glow_3s_ease-in-out_infinite]" style={{ animationDelay: `${(name.length % 5) * 0.4}s` }}>
                                    <span
                                        className={`block w-10 h-16 bg-gradient-to-b ${CRYSTAL[s.level] ?? CRYSTAL.Familiar} [clip-path:polygon(50%_0,100%_30%,80%_100%,20%_100%,0_30%)] transition duration-300 group-hover:scale-110 ${crystal === name ? "scale-125" : ""}`}
                                    />
                                </span>
                                <span className={`${title} text-sm mt-2 ${crystal === name ? "text-amber-200" : "text-stone-300"}`}>{s.title}</span>
                                <span className="text-xs italic text-stone-500">{s.level}</span>
                            </button>
                        ))}
                    </div>
                    {skill && (
                        <div className="max-w-2xl mx-auto mt-12 bg-stone-900/80 border border-violet-800/60 p-6 shadow-[0_0_40px_-10px_rgba(167,139,250,0.6)]">
                            <h3 className={`${title} text-2xl text-violet-200`}>{skill.title} <span className="text-sm text-stone-400">· {skill.level}</span></h3>
                            <p className="mt-2">{skill.description}</p>
                            <ul className="mt-4 space-y-1">
                                {skill.uses.map((u) => <li key={u}>✦ {u}</li>)}
                            </ul>
                        </div>
                    )}
                </Section>

                <Section id="reliquary" name="The Reliquary" depth="III · What I built">
                    <div className="flex justify-center gap-6 mb-10 text-xs tracking-widest uppercase">
                        {(["Legendary", "Epic", "Rare", "Common"] as const).map((r) => (
                            <span key={r} style={{ color: rarity(r === "Legendary" ? "personal" : r === "Epic" ? "3rd year" : r === "Rare" ? "2nd year" : "")[1] }}>{r}</span>
                        ))}
                    </div>
                    {projectsList.map((group) => (
                        <div key={group.nameCategory} className="mb-14">
                            <h3 className={`${title} text-xl mb-5`} style={{ color: ELEMENT[group.nameCategory]?.[1] }}>
                                {ELEMENT[group.nameCategory]?.[0]} relics <span className="text-stone-500 text-base">· {group.nameCategory}</span>
                            </h3>
                            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {group.projects.map((p) => (
                                    <Artifact key={p.cardProps.content.title} project={p} category={group.nameCategory} onOpen={() => setOpen({ project: p, category: group.nameCategory })} />
                                ))}
                            </div>
                        </div>
                    ))}
                </Section>

                <Section id="hearth" name="The Hearth" depth="IV · Who I am">
                    <div className="grid md:grid-cols-3 gap-8">
                        <div className="bg-stone-900/70 border border-stone-700/70 p-6">
                            <h3 className={`${title} text-xl text-amber-200 mb-4`}>Tongues</h3>
                            {LANGUAGES.map((l) => (
                                <p key={l.name}>{l.name} <span className="italic text-stone-500">— {l.level}</span></p>
                            ))}
                        </div>
                        <div className="bg-stone-900/70 border border-stone-700/70 p-6">
                            <h3 className={`${title} text-xl text-amber-200 mb-4`}>Virtues</h3>
                            {propsSoftSkill.map((v) => (
                                <p key={v.id} title={v.content} className="cursor-help">✦ {v.name}</p>
                            ))}
                        </div>
                        <div className="bg-stone-900/70 border border-stone-700/70 p-6">
                            <h3 className={`${title} text-xl text-amber-200 mb-4`}>Pastimes</h3>
                            <p>✦ Accordion</p>
                            <p>✦ Climbing</p>
                            <p>✦ Archery</p>
                        </div>
                    </div>
                </Section>

                <Section id="deep" name="The Deep" depth="V · Send a raven">
                    <div className="flex flex-wrap justify-center gap-4">
                        {CONTACT.map(([name, url]) => (
                            <a key={name} href={url} target="_blank" rel="noopener noreferrer"
                                className={`${title} px-6 py-3 border border-amber-700/60 text-amber-200 hover:bg-amber-900/30 hover:border-amber-400 transition`}>
                                {name}
                            </a>
                        ))}
                        <a href={CV} target="_blank" rel="noopener noreferrer"
                            className={`${title} px-6 py-3 border border-rose-800/70 text-rose-200 hover:bg-rose-950/40 hover:border-rose-400 transition`}>
                            Unroll the scroll (CV)
                        </a>
                    </div>
                    <div className="flex justify-center gap-6 mt-20 text-stone-500">
                        <button onClick={onClassic} className="hover:text-amber-200">Climb back to the surface</button>
                        <span>·</span>
                        <button onClick={onTerminal} className="hover:text-amber-200">Return to the shell</button>
                    </div>
                </Section>
            </div>

            {/* An artifact, opened. */}
            {open && opened && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setOpen(null)}>
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative max-w-3xl w-full max-h-[90vh] overflow-y-auto bg-[#14100d] border p-8"
                        style={{ borderColor: rarity(open.project.cardProps.author.readTime)[1], boxShadow: `0 0 60px -15px ${rarity(open.project.cardProps.author.readTime)[1]}` }}
                    >
                        <button onClick={() => setOpen(null)} aria-label="Close" className="absolute top-4 right-4 text-stone-400 hover:text-white">
                            <X />
                        </button>
                        <p className="text-xs tracking-widest uppercase" style={{ color: rarity(open.project.cardProps.author.readTime)[1] }}>
                            {rarity(open.project.cardProps.author.readTime)[0]} · {ELEMENT[open.category]?.[0]} · {open.project.cardProps.author.readTime}
                        </p>
                        <h3 className={`${title} text-3xl text-amber-100 mt-1`}>{opened.title}</h3>
                        <p className="italic text-stone-400 mb-6">{open.project.cardProps.content.description}</p>
                        <div className="flex gap-3 overflow-x-auto mb-6">
                            {opened.images.map((src) => (
                                <img key={src} src={src} alt="" className="h-40 w-auto border border-stone-700" />
                            ))}
                        </div>
                        <Inscription text={tidy(plain(opened.description))} />
                        {opened.contributors && opened.contributors.length > 1 && (
                            <p className="mt-6 text-stone-400">
                                <span className={`${title} text-amber-200`}>Fellowship: </span>
                                {opened.contributors.map((c) => c.name ?? c.login).join(", ")}
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
