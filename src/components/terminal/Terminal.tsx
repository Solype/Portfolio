import { KeyboardEvent, ReactNode, useEffect, useRef, useState } from "react";
import { Banner, complete, Context, display, execute, HOME_DIR } from "./commands";

type Entry = { cwd: string[]; line: string | null; output: ReactNode };

function Prompt({ cwd }: { cwd: string[] }) {
    return (
        <span className="shrink-0 [text-shadow:0_0_8px_rgba(52,211,153,0.35)]">
            <span className="text-emerald-400 font-semibold">visitor@ambroise</span>
            <span className="text-neutral-500">:</span>
            <span className="text-violet-300 font-semibold">{display(cwd)}</span>
            <span className="text-neutral-400">$&nbsp;</span>
        </span>
    );
}

function commonPrefix(words: string[]): string {
    return words.reduce((acc, w) => {
        let i = 0;
        while (i < acc.length && acc[i] === w[i]) i++;
        return acc.slice(0, i);
    });
}

export default function Terminal({ onExit, onCave }: { onExit: () => void; onCave: () => void }) {
    const [cwd, setCwd] = useState<string[]>(HOME_DIR);
    const [history, setHistory] = useState<string[]>([]);
    const [cursor, setCursor] = useState(0); // position in history while browsing with Up/Down
    const [input, setInput] = useState("");
    const [caret, setCaret] = useState(0);
    const [focused, setFocused] = useState(true);
    const inputRef = useRef<HTMLInputElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    // Clickable names in old output call the latest runLine, not the one from their render.
    const runRef = useRef<(line: string) => void>(() => {});

    const context = (hist: string[]): Context => ({
        cwd,
        history: hist,
        cleared: false,
        exit: onExit,
        cave: onCave,
        run: (line) => runRef.current(line),
    });
    const [entries, setEntries] = useState<Entry[]>(() => [{ cwd: HOME_DIR, line: null, output: <Banner ctx={context([])} /> }]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView();
    }, [entries]);

    function setLine(value: string) {
        setInput(value);
        setCaret(value.length);
    }

    function runLine(line: string) {
        const newHistory = line.trim() ? [...history, line] : history;
        const ctx = context(newHistory);
        const output = execute(line, ctx);
        const shown = output.length ? output : null;
        setEntries(ctx.cleared ? (shown ? [{ cwd, line: null, output: shown }] : []) : [...entries, { cwd, line, output: shown }]);
        setCwd(ctx.cwd);
        setHistory(newHistory);
        setCursor(newHistory.length);
        setLine("");
        inputRef.current?.focus();
    }
    runRef.current = runLine;

    function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Enter") return runLine(input);
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const next = Math.min(history.length, Math.max(0, cursor + (e.key === "ArrowUp" ? -1 : 1)));
            setCursor(next);
            setLine(history[next] ?? "");
        } else if (e.key === "Tab") {
            e.preventDefault();
            const matches = complete(input, cwd);
            if (matches.length === 1) setLine(matches[0].full);
            else if (matches.length > 1) {
                setLine(commonPrefix(matches.map((m) => m.full)));
                const list = (
                    <div className="flex flex-wrap gap-x-6 text-neutral-300">
                        {matches.map((m) => <span key={m.label}>{m.label}</span>)}
                    </div>
                );
                setEntries([...entries, { cwd, line: input, output: list }]);
            }
        } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
            e.preventDefault();
            setEntries([]);
        } else if (e.ctrlKey && e.key.toLowerCase() === "c") {
            if (window.getSelection()?.toString()) return; // let the visitor copy text
            e.preventDefault();
            setEntries([...entries, { cwd, line: input + "^C", output: null }]);
            setLine("");
        } else if (e.ctrlKey && e.key.toLowerCase() === "d") {
            e.preventDefault(); // also stops the browser's "bookmark this page"
            if (!input) return runLine("exit"); // like bash: Ctrl D on an empty line logs out
            // otherwise delete the character under the cursor, and keep the cursor where it is
            const el = e.currentTarget;
            el.setRangeText("", caret, caret + 1, "start"); // edits the field in place, so React leaves the cursor alone
            setInput(el.value);
            setCaret(caret);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-[radial-gradient(ellipse_at_top,#151a2e_0%,#07080d_70%)] font-mono text-[15px] md:text-[17px] leading-relaxed text-neutral-200">
            <div className="flex items-center gap-2 px-4 h-10 bg-neutral-900/90 border-b border-white/5 shrink-0">
                <button onClick={onExit} aria-label="Close the terminal, back to the classic site" className="w-3.5 h-3.5 rounded-full bg-red-500 hover:brightness-125" />
                <span className="w-3.5 h-3.5 rounded-full bg-yellow-500" />
                <span className="w-3.5 h-3.5 rounded-full bg-green-500" />
                <span className="flex-1 text-center text-neutral-400 text-sm truncate">visitor@ambroise: {display(cwd)}</span>
                <button onClick={onExit} className="text-sm text-neutral-400 hover:text-white">
                    classic site
                </button>
            </div>
            <div
                className="relative flex-1 overflow-y-auto p-4 md:p-6"
                onClick={() => window.getSelection()?.toString() || inputRef.current?.focus()}
            >
                {entries.map((entry, i) => (
                    <div key={i} className="mb-2 animate-in fade-in slide-in-from-bottom-1 duration-300">
                        {entry.line !== null && (
                            <div className="whitespace-pre-wrap break-words">
                                <Prompt cwd={entry.cwd} />
                                {entry.line}
                            </div>
                        )}
                        {entry.output && <div className="break-words">{entry.output}</div>}
                    </div>
                ))}
                <div className="flex">
                    <Prompt cwd={cwd} />
                    <label className="relative flex-1 min-w-0">
                        {/* The real input is invisible; this mirror draws the text with a block cursor. */}
                        <span aria-hidden className="whitespace-pre-wrap break-all">
                            {input.slice(0, caret)}
                            <span className={focused ? "bg-emerald-400 text-black animate-[blink_1.1s_step-end_infinite]" : "outline outline-1 outline-emerald-400"}>
                                {input[caret] ?? " "}
                            </span>
                            {input.slice(caret + 1)}
                        </span>
                        <input
                            ref={inputRef}
                            aria-label="Terminal command"
                            value={input}
                            onChange={(e) => {
                                setInput(e.target.value);
                                setCaret(e.target.selectionStart ?? e.target.value.length);
                            }}
                            onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? input.length)}
                            onKeyDown={onKeyDown}
                            onFocus={() => setFocused(true)}
                            onBlur={() => setFocused(false)}
                            autoFocus
                            autoComplete="off"
                            autoCapitalize="off"
                            spellCheck={false}
                            className="absolute inset-0 w-full bg-transparent text-transparent caret-transparent outline-none"
                        />
                    </label>
                </div>
                <div ref={bottomRef} className="h-4" />
            </div>
            {/* CRT effect: faint scanlines and a vignette, above the text but not catching clicks. */}
            <div className="pointer-events-none fixed inset-0 top-10 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.025)_0px,rgba(255,255,255,0.025)_1px,transparent_1px,transparent_3px)]" />
            <div className="pointer-events-none fixed inset-0 top-10 shadow-[inset_0_0_120px_rgba(0,0,0,0.6)]" />
        </div>
    );
}
