import { ReactNode, useEffect, useState } from "react";
import Resolve from "./Resolve";
import { cinzel, gothic } from "./style";
import { INK } from "./texture";

const BURN_MS = 3000; // one point of light every 3 s: about five minutes from full to dark
const STEP_COST = 5;
const MOODS: [number, string][] = [
    [75, "Radiant"],
    [50, "Dim"],
    [25, "Shadowy"],
    [1, "Dark"],
    [0, "Pitch black"],
];

/** Eyes that open once the light is nearly gone. Position in % of the screen, size in px. */
const EYES = [
    [9, 24, 46],
    [88, 18, 38],
    [80, 57, 30],
    [20, 66, 34],
    [57, 12, 26],
];

/** Three flat tongues of fire, outlined in ink. */
function Flame() {
    return (
        <svg viewBox="0 0 60 80" className="w-full h-full overflow-visible origin-bottom animate-[flame_0.7s_ease-in-out_infinite_alternate]" aria-hidden>
            <path d="M30 -4 C34 14 52 22 50 48 C56 42 56 36 55 32 C64 54 56 78 30 78 C4 78 -2 54 8 36 C8 44 10 48 14 50 C10 28 28 20 30 -4 Z" fill="#b3240f" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M31 22 C34 36 46 42 43 58 C41 72 19 73 17 59 C15 46 28 40 31 22 Z" fill="#f08a1d" />
            <path d="M30 44 C33 52 38 56 36 64 C34 71 25 71 24 64 C23 56 28 53 30 44 Z" fill="#ffe9a8" />
        </svg>
    );
}

/**
 * The torch carried by the visitor. It burns down with time and with every walk (`steps`), and the
 * darkness closes in; a click on it lights it again. While the visitor reads, the dark keeps to the edges.
 */
export function Torchlight({ x, steps, reading, onLight, onRelight, onDark }: { x: number; steps: number; reading: boolean; onLight: (level: number) => void; onRelight: () => void; onDark: () => void }) {
    const [light, setLight] = useState(100);
    const [trial, setTrial] = useState(false); // the visitor touched the eyes
    const [trials, setTrials] = useState(0);
    useEffect(() => {
        const t = setInterval(() => !document.hidden && setLight((l) => Math.max(0, l - 1)), BURN_MS);
        return () => clearInterval(t);
    }, []);
    useEffect(() => {
        if (steps) setLight((l) => Math.max(0, l - STEP_COST));
    }, [steps]);
    useEffect(() => onLight(light / 100), [light, onLight]);
    const out = light === 0;
    useEffect(() => {
        if (out) onDark();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the torch goes out
    }, [out]);

    const gloom = 1 - light / 100;
    const watched = !reading && light < 25;
    const mood = MOODS.find(([min]) => light >= min)![1];
    return (
        <>
            <div
                className="pointer-events-none absolute inset-0 transition-opacity duration-[2000ms] bg-[radial-gradient(ellipse_65%_60%_at_50%_55%,transparent_15%,rgba(10,2,2,0.75)_60%,#060403_100%)]"
                style={{ opacity: reading ? gloom * 0.2 : gloom * 0.8 }}
            />
            <div className="pointer-events-none absolute inset-0 transition-opacity duration-[2000ms]" style={{ opacity: watched ? 1 : 0 }} aria-hidden>
                {EYES.map(([x, y, w], i) => (
                    <button key={x} tabIndex={-1} onClick={() => setTrial(true)} className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-14 h-11 ${watched ? "pointer-events-auto" : ""}`} style={{ left: `${x}%`, top: `${y}%` }}>
                        <svg viewBox="0 0 60 20" className="animate-[eyes_7s_linear_infinite]" style={{ width: w, animationDelay: `${-i * 1.7}s` }}>
                            <path d="M2 4 L24 11 L8 16 Z M58 4 L36 11 L52 16 Z" fill="#e2361b" />
                        </svg>
                    </button>
                ))}
            </div>
            <button
                onClick={() => {
                    setLight(100);
                    onRelight();
                }}
                aria-label={`Torch: ${mood}, ${light}%. Light it again`}
                title="Light the torch again"
                className="group absolute z-30 top-0 -translate-x-1/2 flex items-start outline-none"
                style={{ left: x }}
            >
                <Gauge light={light} side="left" />
                <span className="relative block w-14 h-[74px] -mx-1 group-hover:brightness-125 group-focus-visible:brightness-150">
                    <svg viewBox="0 0 56 74" className="absolute inset-0 overflow-visible" aria-hidden>
                        <path d="M28 2 L52 30 L28 72 L4 30 Z" fill="#1b1310" stroke={INK} strokeWidth="7" />
                        <path d="M28 2 L52 30 L28 72 L4 30 Z" fill="none" stroke="#8c6a35" strokeWidth="2.5" />
                        <path d="M23 44 L33 44 L30 62 L26 62 Z" fill="#6b4428" stroke={INK} strokeWidth="2" />
                    </svg>
                    <span className="absolute left-1/2 top-[8px] -translate-x-1/2 w-7 h-10 origin-bottom transition-transform duration-1000" style={{ transform: `translateX(-50%) scale(${out ? 0 : 0.4 + 0.6 * (light / 100)})` }}>
                        <Flame />
                    </span>
                </span>
                <Gauge light={light} side="right" />
                <span className={`${cinzel} absolute top-[76px] inset-x-0 text-center text-[10px] uppercase tracking-[0.2em] text-[#c9a35a] [text-shadow:0_0_4px_#000,0_0_4px_#000] transition-opacity ${reading ? "opacity-0" : ""}`}>{mood}</span>
            </button>
            {trial && (
                <Resolve
                    turn={trials}
                    onEnd={(virtue) => {
                        setTrial(false);
                        setTrials((n) => n + 1);
                        if (virtue) setLight(100);
                    }}
                />
            )}
        </>
    );
}

function Gauge({ light, side }: { light: number; side: "left" | "right" }) {
    return (
        <span className="block w-[min(20vw,20vh)] portrait:w-[20vw] min-w-[70px] max-w-[220px] h-3 mt-4 bg-[#060403] border-y border-[#6b5432] overflow-hidden" aria-hidden>
            <span
                className={`block h-full bg-[linear-gradient(180deg,#f0b040_0_45%,#b3410f_45%)] transition-transform duration-1000 ${side === "left" ? "origin-right" : "origin-left"}`}
                style={{ transform: `scaleX(${light / 100})` }}
            />
        </span>
    );
}

/** The narrator: one grim line at a time, typed out under the scene. */
export function Narrator({ line }: { line: string }) {
    return (
        <p key={line} aria-live="polite" className="max-w-3xl mx-auto px-4 text-center italic text-[17px] md:text-[21px] leading-snug text-[#e6d9bf] [text-shadow:0_0_5px_#000,0_0_5px_#000,0_2px_10px_#000] animate-in fade-in duration-1000">
            {line}
        </p>
    );
}

const ICONS: Record<string, ReactNode> = {
    triptych: <path d="M11 29 L11 10 L16 3 L21 10 L21 29 Z M3 27 L3 13 L6 8 L9 13 L9 27 Z M23 27 L23 13 L26 8 L29 13 L29 27 Z M16 12 A3 3 0 0 0 14 17 L13 25 L19 25 L18 17 A3 3 0 0 0 16 12 Z" fillRule="evenodd" />,
    parchment: <path d="M4 5 L22 5 A4 4 0 0 1 26 9 L26 24 L29 24 A4 4 0 0 1 25 28 L12 28 A4 4 0 0 1 8 24 L8 11 L4 11 Z M12 11 L12 13 L22 13 L22 11 Z M12 16 L12 18 L22 18 L22 16 Z M12 21 L12 23 L19 23 L19 21 Z" fillRule="evenodd" />,
    ball: <path d="M16 3 A10 10 0 0 1 22 21 L25 29 L7 29 L10 21 A10 10 0 0 1 16 3 Z M11 11 L13 13 L17 8 L15 7 Z" fillRule="evenodd" />,
    bookcase: <path d="M4 3 L28 3 L28 29 L4 29 Z M7 6 L7 15 L10 15 L10 6 Z M11 6 L11 15 L14 15 L14 6 Z M16 8 L19 15 L22 14 L19 7 Z M7 18 L7 26 L10 26 L10 18 Z M13 18 L13 26 L16 26 L16 18 Z M17 18 L17 26 L20 26 L20 18 Z M21 18 L21 26 L24 26 L24 18 Z" fillRule="evenodd" />,
    cv: <path d="M4 4 L28 4 L28 9 L4 9 Z M7 11 L25 11 L25 25 L21 28 L17 25 L13 28 L7 25 Z" />,
    raven: <path d="M2 27 L12 14 C13 7 18 4 23 6 L30 10 L24 12 C25 19 20 24 13 24 L9 24 Z M16 24 L18 30 L20 30 L19 23 Z" />,
    hole: <path d="M5 29 L5 14 L10 6 L16 3 L23 7 L27 15 L27 29 L21 29 L21 17 L16 11 L11 17 L11 29 Z" />,
};

/** One seal per place, and the CV, which the visitor carries: the quickest way around, and the only one that needs no aim on a phone. */
export function Places({ places, onGo, onHover }: { places: { id: string; label: string }[]; onGo: (id: string) => void; onHover: (id: string | null) => void }) {
    const seals = [...places, { id: "cv", label: "Carried · CV" }];
    return (
        <nav aria-label="Places in the cave" className="flex justify-center gap-1.5 sm:gap-3 px-2">
            {seals.map(({ id, label }) => (
                <button
                    key={id}
                    onClick={() => onGo(id)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && onHover(id)}
                    onPointerLeave={() => onHover(null)}
                    aria-label={label}
                    className="group flex flex-col items-center gap-1 w-[46px] sm:w-[68px] outline-none"
                >
                    <span className={`cave-frame ${id === "cv" ? "!bg-[#4d0f0b]" : ""} flex items-center justify-center w-11 h-11 sm:w-[52px] sm:h-[52px] transition-colors group-hover:!border-[#e0b25c] group-focus-visible:!border-[#e0b25c] group-active:!bg-[#7c150e]`}>
                        <svg viewBox="0 0 32 32" className="w-6 h-6 sm:w-7 sm:h-7 fill-[#b79a68] group-hover:fill-[#ffdf9a] transition-colors" aria-hidden>
                            {ICONS[id]}
                        </svg>
                    </span>
                    <span className={`${cinzel} text-[9.5px] sm:text-[11px] leading-none text-[#c8b48c] group-hover:text-[#ffdf9a] [text-shadow:0_0_4px_#000,0_0_4px_#000]`}>{label.split(" · ")[1].replace("My ", "").replace("About me", "About")}</span>
                </button>
            ))}
        </nav>
    );
}

export function StepBack({ onClick }: { onClick: () => void }) {
    return (
        <button onClick={onClick} className={`${gothic} cave-frame absolute z-40 left-4 top-4 h-11 px-4 text-[20px] leading-none text-[#e0c48c] hover:text-white hover:!border-[#e0b25c] animate-in fade-in duration-700`}>
            ‹ Step back
        </button>
    );
}

/** Turns the pages of what is being read, and says where the reader is. */
export function Leaves({ leaf, names, onStep }: { leaf: { at: number; to: number; of: number }; names?: string[]; onStep: (by: number) => void }) {
    const button = `${gothic} cave-frame w-14 h-11 text-[26px] leading-none text-[#e0c48c] hover:text-white hover:!border-[#e0b25c] disabled:opacity-30`;
    return (
        <div className="flex items-center justify-center gap-4">
            <button className={button} onClick={() => onStep(-1)} disabled={leaf.at === 0} aria-label="Previous page">
                ‹
            </button>
            <span className={`${cinzel} min-w-24 text-center text-[14px] text-[#c8b48c] [text-shadow:0_0_4px_#000]`} aria-live="polite">
                {names ? names[leaf.at] : `${leaf.at === leaf.to ? leaf.at + 1 : `${leaf.at + 1}–${leaf.to + 1}`} / ${leaf.of}`}
            </span>
            <button className={button} onClick={() => onStep(1)} disabled={leaf.to >= leaf.of - 1} aria-label="Next page">
                ›
            </button>
        </div>
    );
}
