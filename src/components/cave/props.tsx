/** Hand-drawn SVG props of the cave; each fills its box, feet at the bottom. */

const flame = { transformOrigin: "120px 168px", transformBox: "view-box" } as const;

export function Campfire() {
    return (
        <svg viewBox="0 0 240 200" className="w-full h-full overflow-visible">
            <defs>
                <radialGradient id="fireGlow"><stop offset="0" stopColor="#fb923c" stopOpacity="0.55" /><stop offset="1" stopColor="#fb923c" stopOpacity="0" /></radialGradient>
                <linearGradient id="flameOut" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#dc2626" /><stop offset="0.5" stopColor="#f97316" /><stop offset="1" stopColor="#fbbf24" stopOpacity="0.6" /></linearGradient>
                <linearGradient id="flameIn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#fde68a" /><stop offset="1" stopColor="#fff7ed" stopOpacity="0.7" /></linearGradient>
            </defs>
            <ellipse cx="120" cy="178" rx="130" ry="40" fill="url(#fireGlow)" />
            {[30, 60, 95, 145, 180, 210].map((x, i) => (
                <ellipse key={x} cx={x} cy={186 - (i % 2) * 4} rx="18" ry="10" fill="#3b3430" stroke="#1c1917" strokeWidth="2" />
            ))}
            <rect x="50" y="160" width="140" height="16" rx="8" fill="#5b3a22" transform="rotate(-14 120 168)" />
            <rect x="50" y="160" width="140" height="16" rx="8" fill="#6b4428" transform="rotate(14 120 168)" />
            <g className="animate-[flame_0.8s_ease-in-out_infinite_alternate]" style={flame}>
                <path d="M120 30 C150 80 178 112 156 158 C146 174 96 174 86 158 C64 120 98 88 120 30Z" fill="url(#flameOut)" />
                <path d="M122 82 C138 110 150 130 138 156 C132 166 108 166 102 156 C94 136 110 112 122 82Z" fill="url(#flameIn)" />
            </g>
        </svg>
    );
}

export function Tablet() {
    return (
        <svg viewBox="0 0 200 330" className="w-full h-full overflow-visible">
            <defs>
                <linearGradient id="slab" x1="0" x2="1"><stop offset="0" stopColor="#57534e" /><stop offset="0.5" stopColor="#78716c" /><stop offset="1" stopColor="#44403c" /></linearGradient>
            </defs>
            <path d="M18 330 L24 70 Q100 -6 176 70 L184 330 Z" fill="url(#slab)" stroke="#292524" strokeWidth="4" />
            <g stroke="#fbbf24" strokeWidth="5" strokeLinecap="round" fill="none" className="[filter:drop-shadow(0_0_6px_#f59e0b)]">
                <path d="M62 110 l16 -18 l16 18 M112 92 v36 M130 92 l20 18 l-20 18" />
                <path d="M58 160 h30 M73 145 v32 M110 145 l26 32 M136 145 l-26 32" />
                <path d="M64 212 q14 -24 28 0 q14 24 28 0 M136 196 v34" />
                <path d="M58 262 l22 22 M80 262 l-22 22 M100 262 h40 M120 262 v28" />
            </g>
        </svg>
    );
}

export function CrystalBall() {
    return (
        <svg viewBox="0 0 220 300" className="w-full h-full overflow-visible">
            <defs>
                <radialGradient id="glass" cx="0.38" cy="0.32" r="0.75">
                    <stop offset="0" stopColor="#f5f3ff" stopOpacity="0.9" />
                    <stop offset="0.25" stopColor="#c4b5fd" stopOpacity="0.75" />
                    <stop offset="0.7" stopColor="#6d28d9" stopOpacity="0.8" />
                    <stop offset="1" stopColor="#1e1b4b" stopOpacity="0.95" />
                </radialGradient>
                <linearGradient id="bronze" x1="0" x2="1"><stop offset="0" stopColor="#78350f" /><stop offset="0.5" stopColor="#d97706" /><stop offset="1" stopColor="#78350f" /></linearGradient>
            </defs>
            <path d="M70 300 L150 300 L132 268 L88 268 Z" fill="url(#bronze)" stroke="#451a03" strokeWidth="3" />
            <rect x="100" y="200" width="20" height="70" fill="url(#bronze)" stroke="#451a03" strokeWidth="3" />
            <path d="M58 196 Q110 236 162 196 L150 214 Q110 240 70 214 Z" fill="url(#bronze)" stroke="#451a03" strokeWidth="3" />
            <g className="animate-[glow_3s_ease-in-out_infinite]">
                <circle cx="110" cy="122" r="86" fill="url(#glass)" stroke="#a78bfa" strokeWidth="2" />
            </g>
            {/* Mist swirling inside the glass. */}
            <g className="animate-[spin_9s_linear_infinite]" style={{ transformOrigin: "110px 122px", transformBox: "view-box" }}>
                <ellipse cx="110" cy="122" rx="60" ry="18" fill="none" stroke="#e9d5ff" strokeOpacity="0.45" strokeWidth="4" />
                <ellipse cx="110" cy="122" rx="34" ry="52" fill="none" stroke="#c4b5fd" strokeOpacity="0.35" strokeWidth="3" />
            </g>
            <ellipse cx="82" cy="86" rx="20" ry="12" fill="#fff" opacity="0.5" transform="rotate(-30 82 86)" />
        </svg>
    );
}

export function Chest() {
    return (
        <svg viewBox="0 0 260 200" className="w-full h-full overflow-visible">
            <defs>
                <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c4a26" /><stop offset="1" stopColor="#4a2a14" /></linearGradient>
            </defs>
            <rect x="30" y="92" width="200" height="104" rx="6" fill="url(#wood)" stroke="#2b1709" strokeWidth="4" />
            <path d="M30 96 Q30 40 130 36 Q230 40 230 96 Z" fill="#8b5530" stroke="#2b1709" strokeWidth="4" />
            <rect x="30" y="88" width="200" height="10" fill="#fbbf24" opacity="0.9" className="[filter:drop-shadow(0_0_10px_#f59e0b)]" />
            {[60, 200].map((x) => <rect key={x} x={x - 8} y="38" width="16" height="158" fill="#a16207" stroke="#422006" strokeWidth="2" />)}
            <rect x="116" y="104" width="28" height="34" rx="4" fill="#ca8a04" stroke="#422006" strokeWidth="2" />
            <circle cx="130" cy="118" r="4" fill="#1c1917" />
            <rect x="128" y="120" width="4" height="10" fill="#1c1917" />
        </svg>
    );
}

export function Lectern() {
    return (
        <svg viewBox="0 0 180 300" className="w-full h-full overflow-visible">
            <rect x="80" y="110" width="20" height="170" fill="#5b3a22" stroke="#2b1709" strokeWidth="3" />
            <path d="M40 300 L140 300 L120 276 L60 276 Z" fill="#4a2a14" stroke="#2b1709" strokeWidth="3" />
            <path d="M14 90 L166 70 L160 120 L20 140 Z" fill="#6b4428" stroke="#2b1709" strokeWidth="3" />
            <path d="M34 62 L148 48 L150 98 L36 112 Z" fill="#e7d6b0" stroke="#78583a" strokeWidth="2" />
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M48 ${74 + i * 9} L136 ${63 + i * 9}`} stroke="#8a7358" strokeWidth="2" />)}
            <ellipse cx="34" cy="88" rx="8" ry="26" fill="#d6c193" stroke="#78583a" strokeWidth="2" />
            <ellipse cx="150" cy="73" rx="8" ry="26" fill="#d6c193" stroke="#78583a" strokeWidth="2" />
            <circle cx="96" cy="104" r="9" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2" />
        </svg>
    );
}

export function Raven() {
    return (
        <svg viewBox="0 0 180 320" className="w-full h-full overflow-visible">
            <path d="M86 320 Q80 220 92 130" stroke="#4a2a14" strokeWidth="12" fill="none" strokeLinecap="round" />
            <path d="M40 134 L150 126" stroke="#5b3a22" strokeWidth="10" strokeLinecap="round" />
            <g fill="#0c0a09">
                <ellipse cx="96" cy="96" rx="34" ry="30" />
                <path d="M68 104 L28 132 L66 118 Z" />
                <circle cx="122" cy="62" r="18" />
                <path d="M136 56 L166 64 L136 70 Z" fill="#292524" />
            </g>
            <circle cx="126" cy="58" r="3.5" fill="#fbbf24" className="[filter:drop-shadow(0_0_4px_#f59e0b)]" />
        </svg>
    );
}

export function Archway() {
    return (
        <svg viewBox="0 0 260 340" className="w-full h-full overflow-visible">
            <defs>
                <radialGradient id="daylight" cx="0.5" cy="0.25" r="0.7"><stop offset="0" stopColor="#bae6fd" stopOpacity="0.55" /><stop offset="1" stopColor="#020617" stopOpacity="1" /></radialGradient>
            </defs>
            <path d="M10 340 L10 140 Q10 10 130 10 Q250 10 250 140 L250 340 L200 340 L200 150 Q200 60 130 60 Q60 60 60 150 L60 340 Z" fill="#57534e" stroke="#292524" strokeWidth="4" />
            <path d="M60 340 L60 150 Q60 60 130 60 Q200 60 200 150 L200 340 Z" fill="url(#daylight)" />
            {[[30, 300], [30, 230], [34, 160], [70, 70], [130, 36], [190, 70], [226, 160], [230, 230], [230, 300]].map(([x, y]) => (
                <path key={`${x}-${y}`} d={`M${x - 16} ${y} h32`} stroke="#292524" strokeWidth="3" />
            ))}
        </svg>
    );
}
