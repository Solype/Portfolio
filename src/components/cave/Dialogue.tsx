import { useEffect, useState } from "react";
import { Page } from "./story";

const cinzel = "font-['Cinzel',serif]";
const instant = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Visual-novel text box: the text types itself out; click, Space or Enter goes on, Escape steps back. */
export default function Dialogue({ pages, onLeave }: { pages: Page[]; onLeave: () => void }) {
    const [index, setIndex] = useState(0);
    const [shown, setShown] = useState(0);
    const page = pages[index];
    const done = shown >= page.text.length;

    useEffect(() => setShown(instant ? page.text.length : 0), [page]);
    useEffect(() => {
        if (done) return;
        const t = setTimeout(() => setShown((s) => s + 2), 18);
        return () => clearTimeout(t);
    }, [shown, done]);

    const advance = () => {
        if (!done) return setShown(page.text.length);
        if (page.choices) return;
        if (index + 1 < pages.length) setIndex(index + 1);
        else onLeave();
    };

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onLeave();
            else if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                advance();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    const many = (page.choices?.length ?? 0) > 6;
    return (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 md:p-8 flex flex-col items-center gap-4 pointer-events-none">
            {page.image && (
                <img src={page.image} alt="" className="pointer-events-auto max-h-[34vh] max-w-[90vw] border-4 border-amber-900/80 shadow-[0_0_40px_rgba(0,0,0,0.9)] animate-in fade-in zoom-in-95 duration-500" />
            )}
            <div
                onClick={advance}
                className="pointer-events-auto relative w-full max-w-4xl min-h-[170px] bg-gradient-to-b from-black/85 to-stone-950/95 border border-amber-700/70 px-6 md:px-10 pt-8 pb-6 cursor-pointer shadow-[0_0_50px_rgba(0,0,0,0.8)] animate-in fade-in slide-in-from-bottom-4 duration-300"
            >
                {page.speaker && (
                    <span className={`${cinzel} absolute -top-4 left-6 px-4 py-1 bg-amber-950 border border-amber-600 text-amber-200 text-sm tracking-wider`}>
                        {page.speaker}
                    </span>
                )}
                <span className="absolute top-2 right-4 text-xs text-stone-500">{index + 1}/{pages.length} · Esc to step back</span>
                {page.heading && <h3 className={`${cinzel} text-xl md:text-2xl text-amber-100 mb-2`}>{page.heading}</h3>}
                <p className="whitespace-pre-line text-lg md:text-xl leading-relaxed text-stone-200 min-h-[3em]">{page.text.slice(0, shown)}</p>
                {done && page.choices && (
                    <div className={`mt-4 grid gap-2 ${many ? "grid-cols-2 sm:grid-cols-4 text-sm" : "sm:grid-cols-2"}`}>
                        {page.choices.map((c) => (
                            <button
                                key={c.label}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    c.run();
                                }}
                                className="text-left px-3 py-2 border border-amber-800/60 text-amber-100 hover:bg-amber-900/40 hover:border-amber-400 transition"
                            >
                                ➤ {c.label}
                            </button>
                        ))}
                    </div>
                )}
                {done && !page.choices && <span className="absolute bottom-3 right-5 text-amber-400 animate-bounce">▼</span>}
            </div>
        </div>
    );
}
