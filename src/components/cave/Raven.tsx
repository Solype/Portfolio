import { useState } from "react";
import { CONTACT } from "@/components/terminal/commands";
import { Billboard, cinzel, gothic, Plane, Shadow, ViewProps, when } from "./props";
import { RAVEN, ravenPart } from "./ravenPaint";
import { grain, INK } from "./texture";

const PERCH = 290; // height of the branch
const SIZE = 0.72; // of the painting, in this prop's units

/** The messenger: a raven on a dead branch, and the note nailed under it. */
export default function Raven({ focused, face }: ViewProps) {
    const [caw, setCaw] = useState(0);
    const w = RAVEN.w * SIZE, h = RAVEN.h * SIZE;
    return (
        <>
            <Shadow w={200} h={120} />
            <Billboard face={face}>
                <Plane y={-PERCH / 2 - 4} w={300} h={PERCH + 30} className="pointer-events-none">
                    <svg viewBox="0 0 300 320" className="w-full h-full overflow-visible">
                        <g stroke={INK} strokeWidth="5" strokeLinejoin="round">
                            <path d="M138 320 C130 260 146 210 136 160 C130 110 144 70 138 34 L156 34 C164 74 150 112 158 160 C166 214 152 262 164 320 Z" fill="#54381f" />
                            <path d="M14 40 C60 22 106 36 150 26 C196 18 236 30 286 12 L288 24 C240 44 198 34 152 42 C108 52 62 38 18 54 Z" fill="#6b4a2c" />
                            <path d="M232 26 C246 6 262 2 270 -14 L276 -10 C270 8 256 14 246 28 Z M60 36 C52 54 38 60 30 74 L24 70 C32 54 42 50 48 36 Z" fill="#54381f" />
                        </g>
                        <path d="M152 46 C160 84 148 116 154 160 C162 214 148 262 158 318 L150 318 C142 262 156 212 148 160 C142 116 152 84 146 46 Z" fill="#2b1a0d" />
                        <path d="M30 46 C70 36 106 46 148 38 M160 36 C200 28 236 36 276 22" stroke="#2b1a0d" strokeWidth="2.5" fill="none" />
                    </svg>
                </Plane>
                {/* The claws of the painting close on y = 300 of its 340. */}
                <Plane x={-14} y={-PERCH + 6 - h * (300 / RAVEN.h - 0.5)} z={4} w={w} h={h} onClick={when(focused, () => setCaw(caw + 1))} className="cursor-pointer">
                    <div key={caw} className={`absolute inset-0 origin-bottom ${caw ? "animate-[hop_0.6s_ease-out]" : ""}`}>
                        <img src={ravenPart("body")} alt="" draggable={false} className="absolute inset-0 w-full h-full max-w-none" />
                        <img
                            src={ravenPart("head")}
                            alt=""
                            draggable={false}
                            className="absolute inset-0 w-full h-full max-w-none animate-[raven-look_11s_ease-in-out_infinite]"
                            style={{ transformOrigin: RAVEN.neck.split(" ").map((v) => `${parseFloat(v) * SIZE}px`).join(" ") }}
                        />
                    </div>
                    {caw > 0 && (
                        <span key={`caw${caw}`} className={`${cinzel} absolute right-0 -top-4 text-amber-100 text-lg animate-out fade-out duration-1000 fill-mode-forwards`}>
                            Kraa!
                        </span>
                    )}
                </Plane>
                <Plane
                    y={-148}
                    z={10}
                    w={230}
                    h={190}
                    style={{ background: `url(${grain(13)}) 0 0 / 256px, #d2bd8c`, backgroundBlendMode: "multiply", clipPath: "polygon(2% 4%, 30% 0, 62% 3%, 98% 1%, 100% 40%, 97% 96%, 60% 100%, 22% 97%, 0 100%, 3% 50%)" }}
                >
                    <span className="absolute left-1/2 top-2 -translate-x-1/2 w-3 h-3 rounded-full bg-zinc-700 shadow-inner" />
                    <div className="px-6 pt-7 text-[#2b1d10]">
                        <h3 className={`${gothic} text-[23px] leading-none mb-2`}>Send word to Ambroise</h3>
                        {CONTACT.map(([name, url]) => (
                            <a key={name} href={url} target="_blank" rel="noopener" onClick={(e) => (focused ? e.stopPropagation() : e.preventDefault())} className="block text-[14px] leading-relaxed underline decoration-[#7a5c3a]/60 hover:text-red-900">
                                † {name}
                            </a>
                        ))}
                    </div>
                </Plane>
            </Billboard>
        </>
    );
}
