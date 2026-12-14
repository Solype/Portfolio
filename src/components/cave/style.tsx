/* eslint-disable react-refresh/only-export-components -- shared class names and colours, next to the one ornament */
export const cinzel = "font-['Cinzel',serif]";
/** Blackletter, for titles only. */
export const gothic = "font-['Grenze_Gotisch',serif] font-semibold";

/** Leather of the books of each kind of project. */
export const LEATHER: Record<string, string> = { Rust: "#8f3f14", "C++": "#3d3560", Web: "#1f5450", C: "#5f564b" };

/** An engraver's rule: two blades and a lozenge. */
export function Ornament({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 160 16" className={className} fill="currentColor" aria-hidden>
            <path d="M0 8 L62 5 L68 8 L62 11 Z M160 8 L98 5 L92 8 L98 11 Z M80 0 L88 8 L80 16 L72 8 Z" />
        </svg>
    );
}
