import { useEffect, useRef, useState } from "react";
import { cinzel, gothic } from "./style";
import { rng } from "./texture";

/*
 * The secret of the dark: touch the eyes that watch once the torch is nearly out, and your resolve is tested.
 * Most visitors leave with an affliction. A virtue lights the torch again.
 */

type Outcome = { name: string; line: string; virtue?: boolean };
const OUTCOMES: Outcome[] = [
    { name: "Paranoid", line: "The console is open. It was always open. They are in the network tab." },
    { name: "Focused", line: "One task. One branch. Not a single tab of documentation left unread.", virtue: true },
    { name: "Hopeless", line: "It worked on your machine. Your machine is so very far away now." },
    { name: "Irrational", line: "You will rewrite it all, from scratch, this weekend. In Rust." },
    { name: "Stalwart", line: "The build is red, the hour is late, and still you read the logs to the end.", virtue: true },
    { name: "Abusive", line: "You ran git blame. The name it gave back was yours." },
    { name: "Masochistic", line: "Centre the div by hand, you whisper. No flexbox. Let it hurt." },
    { name: "Courageous", line: "You deploy on a Friday, and the dark itself looks away.", virtue: true },
];

/** Shards thrown out from the middle of the screen, as a burst of ink strokes. */
const BURST = (() => {
    const rand = rng(31);
    return Array.from({ length: 44 }, (_, i) => {
        const a = ((i + rand() * 0.7) / 44) * Math.PI * 2, from = 19 + rand() * 10, to = 60 + rand() * 45, w = 0.012 + rand() * 0.03;
        const at = (r: number, angle: number) => `${(Math.cos(angle) * r * 1.5).toFixed(1)} ${(Math.sin(angle) * r).toFixed(1)}`;
        return `M${at(from, a)} L${at(to, a - w)} L${at(to, a + w)} Z`;
    }).join(" ");
})();

/** Drawn once per visit. */
const FIRST = Math.floor(Math.random() * OUTCOMES.length);

/** `turn`: how many times the visitor has been tested, so that no outcome comes back before all have been seen. */
export default function Resolve({ turn, onEnd }: { turn: number; onEnd: (virtue: boolean) => void }) {
    const [judged, setJudged] = useState(false);
    const button = useRef<HTMLButtonElement>(null);
    const { name, line, virtue = false } = OUTCOMES[(FIRST + turn * 3) % OUTCOMES.length];
    useEffect(() => {
        button.current?.focus({ preventScroll: true });
        const t = setTimeout(() => setJudged(true), 2200);
        return () => clearTimeout(t);
    }, []);
    const color = virtue ? "#f2c14e" : "#c4261a";
    return (
        <button
            ref={button}
            onClick={() => judged && onEnd(virtue)}
            onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                e.stopPropagation();
                if (judged) onEnd(virtue);
            }}
            className={`absolute inset-0 z-[60] overflow-hidden outline-none text-center transition-colors duration-300 animate-in fade-in ${judged ? "bg-[#060403]/85 cursor-pointer" : "bg-[#060403]/90 cursor-default"}`}
        >
            {judged && (
                <svg viewBox="-100 -60 200 120" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full animate-[verdict_0.45s_cubic-bezier(0.2,1.6,0.4,1)]" aria-hidden>
                    <path d={BURST} fill={color} opacity="0.75" />
                </svg>
            )}
            <span aria-live="assertive" className={`relative block px-6 ${judged ? "motion-safe:animate-[quake_0.5s_linear]" : ""}`}>
                {judged ? (
                    <>
                        <span className={`${cinzel} block text-[13px] md:text-[16px] uppercase tracking-[0.35em] text-[#e6d9bf]`}>{virtue ? "Virtue" : "Affliction"}</span>
                        <span className={`${gothic} block my-1 text-[64px] md:text-[120px] leading-none [-webkit-text-stroke:6px_#060403] [paint-order:stroke_fill]`} style={{ color }}>
                            {name}
                        </span>
                        <span className="block max-w-xl mx-auto italic text-[19px] md:text-[24px] leading-snug text-[#e6d9bf] [text-shadow:0_0_6px_#000,0_0_6px_#000,0_0_12px_#000]">{line}</span>
                        <span className="block mt-6 text-[14px] text-[#b79a68] [text-shadow:0_0_5px_#000,0_0_5px_#000]">{virtue ? "The torch flares up again." : "It will pass. Light the torch."}</span>
                    </>
                ) : (
                    <span className={`${gothic} block text-[38px] md:text-[60px] leading-tight text-[#e6d9bf] motion-safe:animate-[dread_2.2s_ease-in_forwards]`}>Your resolve is tested…</span>
                )}
            </span>
        </button>
    );
}
