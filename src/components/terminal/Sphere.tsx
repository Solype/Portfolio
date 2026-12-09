import { PointerEvent, useEffect, useRef, useState } from "react";

export type SphereItem = { label: string; className: string; onClick: () => void };

const W = 64; // columns
const LINE = 1.15; // line height in em, shared by the mesh and the labels
const RX = 28; // radius in columns
const RY = RX * 0.6 / LINE; // radius in rows: a character cell is about 0.6em wide
const H = Math.ceil(RY * 2) + 3; // rows, with a margin for the labels

/** Points evenly spread on a unit sphere (Fibonacci lattice). */
function lattice(n: number): [number, number, number][] {
    const golden = Math.PI * (3 - Math.sqrt(5));
    return Array.from({ length: n }, (_, i) => {
        const y = 1 - (2 * (i + 0.5)) / n;
        const r = Math.sqrt(1 - y * y);
        return [Math.cos(i * golden) * r, y, Math.sin(i * golden) * r];
    });
}

// Light wireframe: 4 meridians and 3 parallels, so the names stay readable.
const MESH: [number, number, number][] = [];
for (let lon = 0; lon < 180; lon += 45)
    for (let a = 0; a < 360; a += 3) {
        const t = (a * Math.PI) / 180, p = (lon * Math.PI) / 180;
        MESH.push([Math.cos(t) * Math.cos(p), Math.sin(t), Math.cos(t) * Math.sin(p)]);
    }
for (let lat = -45; lat <= 45; lat += 45)
    for (let a = 0; a < 360; a += 3) {
        const t = (lat * Math.PI) / 180, p = (a * Math.PI) / 180;
        MESH.push([Math.cos(t) * Math.cos(p), Math.sin(t), Math.cos(t) * Math.sin(p)]);
    }

function rotate([x, y, z]: [number, number, number], ax: number, ay: number): [number, number, number] {
    const x1 = x * Math.cos(ay) + z * Math.sin(ay);
    const z1 = -x * Math.sin(ay) + z * Math.cos(ay);
    return [x1, y * Math.cos(ax) - z1 * Math.sin(ax), y * Math.sin(ax) + z1 * Math.cos(ax)];
}

const project = ([x, y]: [number, number, number]) => [Math.round(W / 2 + x * RX), Math.round(H / 2 - y * RY)];

/** The skill sphere of the About page, drawn with characters: it turns on its own, drag to spin it. */
export default function Sphere({ items }: { items: SphereItem[] }) {
    const [angle, setAngle] = useState({ ax: 0.35, ay: 0 });
    const paused = useRef(false);
    const drag = useRef<{ x: number; y: number } | null>(null);
    const points = useRef(lattice(items.length));

    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        let frame = 0, last = performance.now();
        const tick = (now: number) => {
            const dt = (now - last) / 1000;
            last = now;
            if (!paused.current && !drag.current) setAngle((a) => ({ ...a, ay: a.ay + dt * 0.25 }));
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, []);

    // Two layers of mesh, the back half dimmer than the front half.
    const back = Array.from({ length: H }, () => Array(W).fill(" "));
    const front = Array.from({ length: H }, () => Array(W).fill(" "));
    for (const p of MESH) {
        const r = rotate(p, angle.ax, angle.ay);
        const [c, l] = project(r);
        if (l < 0 || l >= H || c < 0 || c >= W) continue;
        if (r[2] >= 0) front[l][c] = "·";
        else if (front[l][c] === " ") back[l][c] = ".";
    }

    const onPointerDown = (e: PointerEvent) => {
        drag.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
        if (!drag.current) return;
        const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
        drag.current = { x: e.clientX, y: e.clientY };
        setAngle((a) => ({ ax: Math.max(-1.2, Math.min(1.2, a.ax + dy * 0.01)), ay: a.ay + dx * 0.01 }));
    };

    return (
        <div className="overflow-x-auto overflow-y-hidden">
            <div
                className="relative select-none touch-none cursor-grab active:cursor-grabbing text-[clamp(8px,2.3vw,17px)]"
                style={{ width: `${W}ch`, height: `${(H + 1) * LINE}em`, lineHeight: `${LINE}em`, marginLeft: "4ch", marginRight: "4ch" }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={() => (drag.current = null)}
                onPointerCancel={() => (drag.current = null)}
            >
                <pre aria-hidden className="absolute inset-0 text-neutral-700/70">{back.map((r) => r.join("")).join("\n")}</pre>
                <pre aria-hidden className="absolute inset-0 text-violet-300/60">{front.map((r) => r.join("")).join("\n")}</pre>
                {items.map((item, i) => {
                    const r = rotate(points.current[i], angle.ax, angle.ay);
                    const [c, l] = project(r);
                    const near = r[2] >= 0;
                    return (
                        <button
                            key={item.label}
                            onClick={item.onClick}
                            onPointerDown={(e) => e.stopPropagation()}
                            onMouseEnter={() => (paused.current = true)}
                            onMouseLeave={() => (paused.current = false)}
                            tabIndex={near ? 0 : -1}
                            className={`absolute whitespace-nowrap px-0.5 -translate-x-1/2 ${item.className} ${
                                near ? "font-bold hover:bg-white/10 rounded [text-shadow:0_0_8px_currentColor]" : "opacity-25 pointer-events-none"
                            }`}
                            style={{ left: `${c}ch`, top: `${l * LINE}em`, zIndex: Math.round((r[2] + 1) * 10) }}
                        >
                            {item.label}
                        </button>
                    );
                })}
            </div>
            <div className="text-neutral-400 text-[0.9em]">
                Drag to spin it, click a name for details. <span className="text-emerald-400">Advanced</span> ·{" "}
                <span className="text-amber-300">Intermediate</span> · <span className="text-neutral-400">Familiar</span>
            </div>
        </div>
    );
}
