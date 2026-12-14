import { useCallback, useEffect, useRef, useState } from "react";
import Dialogue from "./Dialogue";
import { Leaves, Narrator, Places, StepBack, Torchlight } from "./Hud";
import { UnrolledCv } from "./Resume";
import { isSecret, Riddles, RING_WON, secretLine } from "./secrets";
import Sheet, { Words } from "./Sheet";
import { exitPages, NARRATION, PROJECTS } from "./story";
import { inkFrame } from "./texture";
import { createStage, Leaf, Rect, Stage } from "./three/stage";

const FONTS = "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Grenze+Gotisch:wght@600&family=IM+Fell+English:ital@0;1&display=swap";

const PLACES = [
    { id: "triptych", label: "Triptych · About me" },
    { id: "parchment", label: "Parchment · My journey" },
    { id: "bookcase", label: "Bookcase · Projects" },
    { id: "ball", label: "Crystal ball · Skills" },
    { id: "raven", label: "Raven · Contact" },
    { id: "hole", label: "Tunnel · Way out" },
];

/** Below this, on its shorter side, the screen is a phone. */
const PHONE = 600;
const TORCH_HEIGHT = 78;

/** The fonts are painted on the objects, so they must be there first; after a while, go on without them. */
let fonts: Promise<unknown> | undefined;
const loadFonts = () => (fonts ??= fetchFonts());
async function fetchFonts() {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONTS });
    const loaded = new Promise((done) => (link.onload = link.onerror = done));
    document.head.appendChild(link);
    await loaded;
    await Promise.all(['600 40px "Grenze Gotisch"', "700 20px Cinzel", '20px "IM Fell English"', 'italic 20px "IM Fell English"'].map((f) => document.fonts.load(f)));
}
const patience = (ms: number) => new Promise((done) => setTimeout(done, ms));

export default function Cave({ onClassic, onTerminal }: { onClassic: () => void; onTerminal: () => void }) {
    const [focus, setFocus] = useState<string | null>(null);
    const [project, setProject] = useState<number | null>(null);
    const [skill, setSkill] = useState<string | null>(null);
    const [leaf, setLeaf] = useState<Leaf>(null); // where the reader is in a book or the triptych
    const [reading, setReading] = useState(false); // the CV is unrolled
    const [hover, setHover] = useState<string | null>(null);
    const [steps, setSteps] = useState(0);
    const [aside, setAside] = useState<string | null>(null); // what the narrator says about the torch, until the next move
    const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight });
    const [state, setState] = useState<"loading" | "ready" | "flat">("loading"); // flat: no WebGL, seals and sheets only
    const canvas = useRef<HTMLCanvasElement>(null);
    const stage = useRef<Stage | null>(null);

    const goTo = (id: string | null) => {
        setHover(null);
        setAside(null);
        if (id === "cv") return setReading(true);
        if (id === focus) return;
        setProject(null);
        setSkill(null);
        setFocus(id);
        setSteps((n) => n + 1);
    };
    /** Escape, or a click beside the object: one step at a time, the book goes back first, then the bookcase. */
    const back = () => {
        if (project !== null) setProject(null);
        else if (skill !== null) setSkill(null);
        else goTo(null);
    };

    const touches = useRef<Record<string, number>>({});
    const pick = (id: string) => {
        if (id === "away") back();
        else if (isSecret(id)) {
            const n = touches.current[id] ?? 0;
            touches.current[id] = n + 1;
            setAside(secretLine(id, n));
        }
        else if (id.startsWith("book:")) setProject(Number(id.slice(5)));
        else if (id.startsWith("link:")) window.open(id.slice(5), "_blank", "noopener");
        else if (id.startsWith("skill:")) setSkill(id.slice(6) || null);
        else goTo(id);
    };
    const latest = useRef(pick);
    latest.current = pick;

    useEffect(() => {
        let gone = false;
        Promise.race([loadFonts(), patience(4000)]).then(() => {
            if (gone || !canvas.current) return;
            try {
                stage.current = createStage(canvas.current, { pick: (id) => latest.current(id), hover: setHover, leaf: setLeaf }, Math.min(window.innerWidth, window.innerHeight) < PHONE);
                setState("ready");
            } catch (error) {
                console.error(error);
                setState("flat");
            }
        });
        return () => {
            gone = true;
            stage.current?.dispose();
            stage.current = null;
        };
    }, []);

    useEffect(() => {
        const fit = () => setView({ w: window.innerWidth, h: window.innerHeight });
        window.addEventListener("resize", fit);
        return () => window.removeEventListener("resize", fit);
    }, []);

    const { w, h } = view;
    const phone = Math.min(w, h) < PHONE;
    const side = w > h;
    const sheet = phone ? w * 0.56 : Math.min(w * 0.5, 760);
    const low = phone && side;
    // The raven only carries a name: where to write is said beside it. All the other objects speak for themselves.
    const talking = focus === "hole" || focus === "ring";
    const paged = focus !== null && !talking && (focus === "raven" || state === "flat");
    const held = focus !== null && !talking && !paged;
    const footer = focus === "parchment" || focus === "triptych" || low ? (leaf && !low ? 58 : 12) : 96;
    const hands: Rect = held
        ? { x: w / 2, y: (TORCH_HEIGHT + h - footer) / 2, w, h: h - TORCH_HEIGHT - footer }
        : side
          ? { x: (w - sheet) / 2 - (phone ? 0 : 12), y: h * 0.54, w: w - sheet, h: h * 0.92 }
          : { x: w / 2, y: h * 0.24, w, h: h * 0.34 };

    useEffect(() => stage.current?.resize(w, h, hands));
    useEffect(() => stage.current?.focus(focus), [focus, state]);
    useEffect(() => stage.current?.take(project), [project, state]);
    useEffect(() => stage.current?.show(skill), [skill, state]);
    const onLight = useCallback((level: number) => stage.current?.light(level), []);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (reading || !focus || talking) return;
            if (e.key === "Escape") back();
            const page = h * 0.7;
            const move = { ArrowDown: 70, ArrowUp: -70, PageDown: page, PageUp: -page, " ": page, End: 1e6, Home: -1e6 }[e.key];
            const turn = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (held && turn) stage.current?.step(turn);
            if (!held || !move || (e.target as HTMLElement).closest("button, a")) return;
            e.preventDefault();
            stage.current?.scroll(move);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    const closeCv = useCallback(() => setReading(false), []);
    const line = aside ?? NARRATION[focus ?? "home"];
    const book = hover?.startsWith("book:") ? PROJECTS[Number(hover.slice(5))] : null;
    const caption = book ? `${book.title}. ${book.subtitle}` : line;
    return (
        <div
            className="fixed inset-0 z-50 overflow-hidden bg-[#060403] text-stone-200 font-['IM_Fell_English',serif] select-none"
            style={{ "--sheet": `${sheet}px` } as React.CSSProperties}
        >
            <canvas ref={canvas} aria-hidden className={`absolute inset-0 w-full h-full touch-none transition-opacity duration-1000 ${state === "ready" ? "" : "opacity-0"}`} />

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
            <img src={inkFrame()} alt="" draggable={false} className={`pointer-events-none absolute inset-0 w-full h-full max-w-none transition-transform duration-1000 ${focus ? "scale-[1.18]" : "scale-[1.06]"}`} />

            <Torchlight x={side && paged ? hands.x : w / 2} steps={steps} reading={focus !== null || reading} onLight={onLight} onRelight={() => setAside(NARRATION.relit)} onDark={() => setAside(NARRATION.dark)} />

            {focus === null && (
                <div className={`absolute z-30 inset-x-0 bottom-0 ${phone ? "pt-10 pb-3 space-y-3" : "pt-24 pb-5 space-y-4"} pointer-events-none [&>nav]:pointer-events-auto bg-gradient-to-t from-[#060403] via-[#060403]/70 to-transparent animate-in fade-in duration-1000`}>
                    <Narrator line={(hover && NARRATION[hover]) || line} />
                    {steps === 0 && !low && <p className="text-center text-[14px] text-[#b79a68] [text-shadow:0_0_4px_#000]">{phone ? "Drag to look around. Tap something to pick it up." : "Click something to pick it up, then drag to turn it."}</p>}
                    <Places places={PLACES} onGo={goTo} onHover={setHover} />
                </div>
            )}

            {paged && <Sheet key={focus} id={focus} line={line} side={side} project={project} onProject={setProject} skill={skill} onSkill={setSkill} onClose={() => goTo(null)} />}
            {held && (
                <>
                    <StepBack onClick={back} />
                    <div className={`absolute z-30 ${low ? "right-2 [&_span]:sr-only" : "inset-x-0"} bottom-2 md:bottom-4 pointer-events-none [&_button]:pointer-events-auto`}>
                        {leaf && <Leaves leaf={leaf} names={focus === "triptych" ? ["Tongues", "Likeness", "Virtues"] : undefined} onStep={(by) => stage.current?.step(by)} />}
                        {!low && !leaf && !skill && project === null && focus !== "parchment" && focus !== "triptych" && <Narrator line={caption} />}
                    </div>
                    {/* The objects are pictures: the same words, for those who cannot see them. */}
                    <section className="sr-only" aria-label={line}>
                        <Words id={focus} project={project} onProject={setProject} skill={skill} onSkill={setSkill} />
                    </section>
                </>
            )}
            {reading && <UnrolledCv onClose={closeCv} />}
            {focus === "ring" && (
                <Riddles
                    onLeave={() => goTo(null)}
                    onWin={() => {
                        goTo(null);
                        setAside(RING_WON);
                    }}
                />
            )}
            {focus === "hole" && <Dialogue pages={exitPages({ terminal: onTerminal, classic: onClassic, stay: () => goTo(null) })} onLeave={() => goTo(null)} />}
        </div>
    );
}
