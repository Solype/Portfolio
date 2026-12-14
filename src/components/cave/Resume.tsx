import { useEffect, useRef } from "react";
import CV from "@/assets/contact/AmbroiseJACQUEMET_CV.pdf";
import CV_IMAGE from "@/assets/contact/cv.webp";
import { cinzel, gothic } from "./style";
import { NARRATION } from "./story";
import { grain } from "./texture";

/** The CV, unrolled over the scene. */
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
