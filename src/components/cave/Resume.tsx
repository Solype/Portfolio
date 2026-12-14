import { useEffect, useRef } from "react";
import CV from "@/assets/contact/AmbroiseJACQUEMET_CV.pdf";
import CV_IMAGE from "@/assets/contact/cv.webp";
import { cinzel, gothic } from "./props";
import { NARRATION } from "./story";
import { grain, INK } from "./texture";

/** The rolled CV, sealed with red wax. */
function RolledCv({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 120 220" className={`overflow-visible ${className}`} stroke={INK} strokeWidth="6" strokeLinejoin="round" aria-hidden>
            <path d="M22 18 L98 18 L98 220 L22 220 Z" fill="#d3bd8b" />
            <path d="M70 18 L98 18 L98 220 L70 220 Z" fill="#9c8656" stroke="none" />
            <path d="M34 22 L44 22 L44 220 L34 220 Z" fill="#efdcaa" stroke="none" />
            <path d="M22 18 L22 220 M98 18 L98 220" />
            <ellipse cx="60" cy="18" rx="38" ry="12" fill="#b9a26e" />
            <path d="M60 18 m-20 0 a20 6 0 1 0 40 0 a14 4 0 1 0 -28 0" fill="none" strokeWidth="3" />
            <path d="M18 92 L102 92 L102 112 L18 112 Z" fill="#7c150e" strokeWidth="5" />
            <path d="M60 78 C72 74 84 86 82 98 C88 110 76 124 64 122 C52 130 38 118 40 106 C32 94 46 78 60 78 Z" fill="#a51d14" strokeWidth="5" />
            <path d="M51 110 L60 90 L69 110 M55 103 L65 103" fill="none" stroke="#4d0a06" strokeWidth="5" />
        </svg>
    );
}

/** The CV, held by the visitor from the start, at the bottom of the screen. */
export function CarriedCv({ onOpen }: { onOpen: () => void }) {
    return (
        <button onClick={onOpen} aria-label="Unroll the CV you are carrying" className="group absolute z-30 right-[4vw] bottom-0 w-[104px] h-[150px] outline-none">
            <RolledCv className="absolute left-0 top-0 w-full rotate-[14deg] transition-transform duration-300 group-hover:-translate-y-6 group-hover:rotate-[8deg] group-focus-visible:-translate-y-6 drop-shadow-[0_0_14px_#000]" />
            <span className={`${cinzel} absolute bottom-3 inset-x-[-20px] text-center text-[12px] leading-tight text-[#f0d9a2] [text-shadow:0_0_4px_#000,0_0_4px_#000,0_0_6px_#000]`}>The CV you carry</span>
        </button>
    );
}

export function UnrolledCv({ onClose }: { onClose: () => void }) {
    const close = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        close.current?.focus({ preventScroll: true });
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            e.stopImmediatePropagation(); // rolled up before anything else
            onClose();
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, [onClose]);
    const rod = "relative z-10 shrink-0 h-5 -mx-2 rounded-[5px] bg-[linear-gradient(#e3d0a0_0_35%,#b79f6c_35%_72%,#7d6840_72%)] shadow-[inset_0_0_0_3px_#060403]";
    return (
        <div role="dialog" aria-modal="true" aria-label="Curriculum Vitae" onClick={(e) => e.target === e.currentTarget && onClose()} className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 px-4 py-3 bg-[rgba(6,4,3,0.88)] touch-auto animate-in fade-in duration-300">
            <header className="w-full max-w-[720px] flex items-center justify-between gap-3">
                <p className="hidden sm:block italic text-[18px] text-[#e6d9bf]">{NARRATION.cv}</p>
                <h2 className={`${gothic} sm:hidden text-[28px] leading-none text-[#e0b25c]`}>Curriculum Vitae</h2>
                <button ref={close} onClick={onClose} aria-label="Roll the CV up" className="shrink-0 w-11 h-11 text-2xl leading-none text-[#e6d9bf] border border-[#6b5432] bg-[#3d0908] hover:bg-[#7c150e] outline-none focus-visible:border-[#e0b25c]">
                    ×
                </button>
            </header>
            <div className="w-full max-w-[700px] min-h-0 flex flex-col animate-[unroll_0.9s_ease-out]">
                <div className={rod} />
                <div className="min-h-0 overflow-y-auto overscroll-contain touch-pan-y [scrollbar-width:thin] [scrollbar-color:#6b5432_transparent]" style={{ background: `url(${grain(9)}) 0 0 / 256px, #dccb9e`, backgroundBlendMode: "multiply" }}>
                    <img src={CV_IMAGE} alt="Ambroise Jacquemet's CV" className="w-full mix-blend-multiply" />
                </div>
                <div className={rod} />
            </div>
            <a href={CV} target="_blank" rel="noopener" className={`${cinzel} shrink-0 flex items-center min-h-11 px-6 bg-[#7c150e] hover:bg-[#a51d14] border-2 border-[#1c120a] outline outline-1 outline-[#6b5432] text-[#f2dfb8] font-bold`}>
                Take a copy (PDF)
            </a>
        </div>
    );
}
