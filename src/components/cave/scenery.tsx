import { CSSProperties, ReactNode } from "react";
import { Billboard, Group, Plane } from "./props";
import { INK, wood } from "./texture";

/*
 * What fills the cave without holding any content. Flat colours and thick ink outlines;
 * nothing here catches clicks. Same space as the props: origin on the floor, y down.
 */

const inked = { stroke: INK, strokeWidth: 5, strokeLinejoin: "round", strokeLinecap: "round" } as const;

function Sprite({ w, h, y = 0, z = 0, box, className = "", children }: { w: number; h: number; y?: number; z?: number; box: string; className?: string; children: ReactNode }) {
    return (
        <Plane y={y - h / 2} z={z} w={w} h={h} className={`pointer-events-none ${className}`}>
            <svg viewBox={box} className="w-full h-full overflow-visible">
                {children}
            </svg>
        </Plane>
    );
}

/** Three flat tongues of fire, outlined in ink. Its own element, so the sway is done by the compositor. */
export function Flame({ className = "", style }: { className?: string; style?: CSSProperties }) {
    return (
        <svg viewBox="0 0 60 80" className={`overflow-visible origin-bottom animate-[flame_0.7s_ease-in-out_infinite_alternate] ${className}`} style={style} aria-hidden>
            <path d="M30 -4 C34 14 52 22 50 48 C56 42 56 36 55 32 C64 54 56 78 30 78 C4 78 -2 54 8 36 C8 44 10 48 14 50 C10 28 28 20 30 -4 Z" fill="#b3240f" {...inked} />
            <path d="M31 22 C34 36 46 42 43 58 C41 72 19 73 17 59 C15 46 28 40 31 22 Z" fill="#f08a1d" />
            <path d="M30 44 C33 52 38 56 36 64 C34 71 25 71 24 64 C23 56 28 53 30 44 Z" fill="#ffe9a8" />
        </svg>
    );
}

/** A wall torch in an iron cage, with its light on the stones behind. */
export function Torch() {
    return (
        <>
            <Plane y={-430} z={1} w={860} h={860} className="pointer-events-none rounded-full animate-[flicker_2.5s_ease-in-out_infinite] bg-[radial-gradient(closest-side,rgba(255,150,50,0.5),rgba(200,70,20,0.22)_40%,transparent)]" />
            <Sprite y={-330} z={8} w={64} h={130} box="0 0 64 130">
                <path d="M25 128 L20 40 L44 40 L39 128 Z" fill="#4a2c1a" {...inked} />
                <path d="M10 18 L54 18 L46 46 L18 46 Z" fill="#3b3a3d" {...inked} />
                <path d="M16 70 L48 70 M18 88 L46 88" stroke="#3b3a3d" strokeWidth="7" />
                <path d="M16 24 L30 24" stroke="#7d7a78" strokeWidth="3" />
            </Sprite>
            <Plane y={-478} z={9} w={74} h={98} className="pointer-events-none">
                <Flame className="w-full h-full" />
            </Plane>
        </>
    );
}

/** A boulder, stalagmite or stalactite: three flat tones and some hatching. */
export function Rock({ w, h, kind }: { w: number; h: number; kind: "boulder" | "stalagmite" | "stalactite" }) {
    const shapes = {
        boulder: ["M4 100 L10 62 L34 28 L62 18 L96 26 L114 56 L120 100 Z", "M62 18 L96 26 L114 56 L120 100 L58 100 L72 58 Z", "M34 28 L62 18 L58 34 L30 52 Z"],
        stalagmite: ["M10 100 L30 70 L40 34 L52 2 L64 30 L76 66 L110 100 Z", "M52 2 L64 30 L76 66 L110 100 L56 100 L60 60 Z", "M52 2 L46 46 L30 78 L40 34 Z"],
        stalactite: ["M10 0 L34 40 L44 74 L54 99 L64 70 L78 36 L110 0 Z", "M62 0 L110 0 L78 36 L64 70 L54 99 L60 44 Z", "M22 4 L40 42 L48 72 L34 40 Z"],
    }[kind];
    return (
        <Plane y={kind === "stalactite" ? h / 2 : -h / 2} w={w} h={h} className="pointer-events-none">
            <svg viewBox="0 0 124 100" preserveAspectRatio="none" className="w-full h-full overflow-visible">
                <path d={shapes[0]} fill="#51463d" stroke={INK} strokeWidth="6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                <path d={shapes[1]} fill="#2b2420" />
                <path d={shapes[2]} fill="#7a6a59" />
                <path d="M74 88 L88 70 M82 92 L98 72 M92 94 L106 78" stroke={INK} strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
        </Plane>
    );
}

/** A long torn banner, in dried blood red. */
export function Banner() {
    return (
        <Sprite w={230} h={470} y={-230} z={5} box="0 0 230 470">
            <path d="M20 14 L210 14 L206 410 L186 378 L172 452 L148 392 L126 466 L104 396 L78 440 L64 380 L34 424 Z" fill="#6d120e" {...inked} strokeWidth={7} />
            <path d="M150 14 L210 14 L206 410 L186 378 L172 452 L158 412 Z" fill="#3d0908" />
            <path d="M36 22 L50 22 L52 360 L40 384 Z" fill="#96211a" />
            {/* Its device: a torch between angle brackets. */}
            <g stroke="#c9a35a" strokeWidth="9" fill="none" strokeLinecap="square">
                <path d="M78 150 L46 196 L78 242 M152 150 L184 196 L152 242" />
                <path d="M115 190 L115 270" />
            </g>
            <path d="M115 122 C120 142 136 150 132 170 C130 188 100 188 98 170 C96 152 112 144 115 122 Z" fill="#c9a35a" />
            <path d="M2 12 L228 12" stroke="#4a2c1a" strokeWidth="14" strokeLinecap="round" />
        </Sprite>
    );
}

/** Melted candles around a skull. */
export function Remains({ candles = true }: { candles?: boolean }) {
    return (
        <Billboard face={0}>
            {candles && <Plane y={-60} w={420} h={300} className="pointer-events-none rounded-full animate-[flicker_3s_ease-in-out_infinite] bg-[radial-gradient(closest-side,rgba(255,150,50,0.3),transparent)]" />}
            <Sprite w={190} h={110} box="0 0 190 110">
                {candles && (
                    <g fill="#c8b489" {...inked} strokeWidth={4}>
                        <path d="M8 108 L12 52 L34 50 L36 72 L42 108 Z" />
                        <path d="M140 108 L142 34 L166 34 L168 70 L174 108 Z" />
                    </g>
                )}
                <path d="M56 62 C54 30 76 18 98 20 C122 22 136 40 130 66 L122 78 L122 96 L72 98 L70 80 Z" fill="#b7a688" {...inked} />
                <path d="M104 22 C126 28 136 44 130 66 L122 78 L122 96 L104 97 L110 70 Z" fill="#7d6c54" />
                <path d="M66 58 L86 54 L88 72 L70 74 Z M100 54 L120 56 L118 74 L102 72 Z M90 78 L96 70 L101 78 Z" fill={INK} />
                <path d="M80 86 L80 97 M90 86 L90 98 M100 86 L100 98 M110 86 L110 97" stroke={INK} strokeWidth="3" />
            </Sprite>
            {candles &&
                [
                    [-72, -66],
                    [59, -84],
                ].map(([x, y]) => (
                    <Plane key={x} x={x} y={y} z={1} w={18} h={28} className="pointer-events-none">
                        <Flame className="w-full h-full" />
                    </Plane>
                ))}
        </Billboard>
    );
}

/** A chain, with or without its cage. Unlike the rest, its origin is the ceiling it hangs from. */
export function Chain({ length, cage = false }: { length: number; cage?: boolean }) {
    const links = Math.round(length / 34);
    const bottom = length;
    return (
        <Billboard face={0}>
            <Sprite w={30} h={length} y={bottom} box={`0 0 30 ${length}`}>
                {Array.from({ length: links }, (_, i) => (
                    <g key={i} fill="none">
                        <ellipse cx="15" cy={i * 34 + 17} rx={i % 2 ? 4 : 10} ry="20" stroke={INK} strokeWidth="11" />
                        <ellipse cx="15" cy={i * 34 + 17} rx={i % 2 ? 4 : 10} ry="20" stroke="#57504a" strokeWidth="5" />
                    </g>
                ))}
            </Sprite>
            {cage && (
                <Sprite w={130} h={210} y={bottom + 205} box="0 0 130 210">
                    <path d="M65 4 L112 48 L18 48 Z" fill="#3b3633" {...inked} strokeWidth={6} />
                    <path d="M18 48 L18 188 M42 48 L42 188 M65 48 L65 188 M88 48 L88 188 M112 48 L112 188" stroke={INK} strokeWidth="13" />
                    <path d="M18 48 L18 188 M42 48 L42 188 M65 48 L65 188 M88 48 L88 188 M112 48 L112 188" stroke="#57504a" strokeWidth="6" />
                    <path d="M8 186 L122 186 L114 206 L16 206 Z" fill="#3b3633" {...inked} strokeWidth={6} />
                </Sprite>
            )}
        </Billboard>
    );
}

export function Placed({ x, y, z, face = 0, scale = 1, children }: { x: number; y: number; z: number; face?: number; scale?: number; children: ReactNode }) {
    return <Group transform={`translate3d(${x}px, ${y}px, ${z}px) rotateY(${face}deg) scale3d(${scale}, ${scale}, ${scale})`}>{children}</Group>;
}

/** A worn red rug, its border woven in gold. */
export function Rug({ w, h }: { w: number; h: number }) {
    return (
        <Plane y={-1} w={w} h={h} rotate="rotateX(90deg)" className="pointer-events-none">
            <svg viewBox="0 0 600 420" preserveAspectRatio="none" className="w-full h-full overflow-visible">
                <path d="M4 4 L596 4 L592 130 L600 260 L594 416 L360 412 L210 418 L6 414 L0 250 L8 120 Z" fill="#5a110d" stroke={INK} strokeWidth="6" />
                <path d="M30 28 L570 28 L570 392 L30 392 Z" fill="none" stroke="#a5813f" strokeWidth="5" />
                <path d="M48 44 L552 44 L552 376 L48 376 Z" fill="#430c09" stroke="#a5813f" strokeWidth="2" />
                <path d="M300 70 L420 210 L300 350 L180 210 Z M90 210 L130 160 L170 210 L130 260 Z M430 210 L470 160 L510 210 L470 260 Z" fill="#6d1812" stroke="#a5813f" strokeWidth="4" />
                <path d="M470 60 L560 30 L540 120 Z M40 380 L140 340 L90 400 Z" fill={INK} opacity="0.35" />
            </svg>
        </Plane>
    );
}

/** A standing iron candelabrum, seven feet of it. */
export function Candelabrum() {
    const candles = [[22, 62], [61, 40], [100, 26], [139, 40], [178, 62]];
    return (
        <Billboard face={0}>
            <Plane y={-210} w={520} h={460} className="pointer-events-none rounded-full animate-[flicker_2.8s_ease-in-out_infinite] bg-[radial-gradient(closest-side,rgba(255,150,50,0.3),transparent)]" />
            <Sprite w={150} h={252} box="0 0 200 336">
                <g fill="none" strokeLinecap="round">
                    {[
                        { stroke: INK, width: 17 },
                        { stroke: "#4a4544", width: 8 },
                    ].map(({ stroke, width }) => (
                        <path key={stroke} d="M100 78 L100 310 M22 110 C22 160 100 140 100 190 C100 140 178 160 178 110 M61 92 C61 124 100 118 100 150 C100 118 139 124 139 92 M100 300 L50 330 M100 300 L150 330 M100 300 L100 332" stroke={stroke} strokeWidth={width} />
                    ))}
                </g>
                <circle cx="100" cy="222" r="11" fill="#5d5754" stroke={INK} strokeWidth="5" />
                {candles.map(([x, y]) => (
                    <g key={x} stroke={INK} strokeWidth="4" strokeLinejoin="round">
                        <path d={`M${x - 8} ${y + 46} L${x - 7} ${y} L${x + 7} ${y} L${x + 8} ${y + 46} Z`} fill="#c8b489" />
                        <path d={`M${x - 16} ${y + 44} L${x + 16} ${y + 44} L${x + 9} ${y + 54} L${x - 9} ${y + 54} Z`} fill="#4a4544" />
                    </g>
                ))}
            </Sprite>
            {candles.map(([x, y]) => (
                <Plane key={x} x={(x - 100) * 0.75} y={-252 + y * 0.75 - 11} z={1} w={15} h={24} className="pointer-events-none">
                    <Flame className="w-full h-full" />
                </Plane>
            ))}
        </Billboard>
    );
}

/** A roof beam across the hall. */
export function Beam({ y, z, w }: { y: number; z: number; w: number }) {
    const planks = wood();
    return (
        <>
            <Plane y={y + 22} z={z} w={w} h={44} className="pointer-events-none" style={{ background: `linear-gradient(rgba(6,4,3,0.5), rgba(6,4,3,0.25)), url(${planks}) 0 0 / 300px 88px`, boxShadow: `inset 0 0 0 4px ${INK}` }} />
            <Plane y={y + 44} z={z - 22} w={w} h={44} rotate="rotateX(-90deg)" className="pointer-events-none" style={{ background: `linear-gradient(rgba(6,4,3,0.6), rgba(6,4,3,0.6)), url(${planks}) 0 0 / 300px 88px` }} />
        </>
    );
}
