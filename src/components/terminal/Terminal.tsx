import { KeyboardEvent, useEffect, useRef, useState } from "react";
import { BANNER, complete, execute } from "./commands";

type Entry = { line: string | null; output: string };

const PROMPT = "visitor@ambroise:~$";

/** Make URLs and mailto links clickable inside plain output. */
function Linkified({ text }: { text: string }) {
    return (
        <>
            {text.split(/((?:https?:\/\/|mailto:)\S+)/).map((part, i) =>
                i % 2 ? (
                    <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-sky-400 underline">
                        {part}
                    </a>
                ) : (
                    part
                ),
            )}
        </>
    );
}

function commonPrefix(words: string[]): string {
    return words.reduce((acc, w) => {
        let i = 0;
        while (i < acc.length && acc[i] === w[i]) i++;
        return acc.slice(0, i);
    });
}

export default function Terminal({ onExit }: { onExit: () => void }) {
    const [entries, setEntries] = useState<Entry[]>([{ line: null, output: BANNER }]);
    const [history, setHistory] = useState<string[]>([]);
    const [cursor, setCursor] = useState(0); // position in history while browsing with Up/Down
    const [input, setInput] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView();
    }, [entries]);

    function submit() {
        const newHistory = input.trim() ? [...history, input] : history;
        let cleared = false;
        const output = execute(input, {
            history: newHistory,
            clear: () => (cleared = true),
            exit: onExit,
        });
        setEntries(cleared ? [] : [...entries, { line: input, output }]);
        setHistory(newHistory);
        setCursor(newHistory.length);
        setInput("");
    }

    function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Enter") return submit();
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const next = Math.min(history.length, Math.max(0, cursor + (e.key === "ArrowUp" ? -1 : 1)));
            setCursor(next);
            setInput(history[next] ?? "");
        } else if (e.key === "Tab") {
            e.preventDefault();
            const matches = complete(input);
            if (matches.length === 1) setInput(matches[0] + " ");
            else if (matches.length > 1) {
                setInput(commonPrefix(matches));
                setEntries([...entries, { line: input, output: matches.map((m) => m.split(" ").pop()).join("  ") }]);
            }
        } else if (e.ctrlKey && e.key === "l") {
            e.preventDefault();
            setEntries([]);
        } else if (e.ctrlKey && e.key === "c") {
            if (window.getSelection()?.toString()) return; // let the visitor copy text
            e.preventDefault();
            setEntries([...entries, { line: input + "^C", output: "" }]);
            setInput("");
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#0c0c0c] font-mono text-sm md:text-base text-neutral-200">
            <div className="flex items-center gap-2 px-4 h-9 bg-neutral-800 shrink-0">
                <button onClick={onExit} aria-label="Close terminal, back to the classic site" className="w-3 h-3 rounded-full bg-red-500" />
                <span className="w-3 h-3 rounded-full bg-yellow-500" />
                <span className="w-3 h-3 rounded-full bg-green-500" />
                <span className="flex-1 text-center text-neutral-400 text-xs">{PROMPT}</span>
                <button onClick={onExit} className="text-xs text-neutral-400 hover:text-white">
                    classic site
                </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4" onClick={() => window.getSelection()?.toString() || inputRef.current?.focus()}>
                {entries.map((entry, i) => (
                    <div key={i} className="mb-1">
                        {entry.line !== null && (
                            <div className="whitespace-pre-wrap break-words">
                                <span className="text-green-400">{PROMPT}</span> {entry.line}
                            </div>
                        )}
                        {entry.output && (
                            <div className="whitespace-pre-wrap break-words">
                                <Linkified text={entry.output} />
                            </div>
                        )}
                    </div>
                ))}
                <div className="flex">
                    <label htmlFor="terminal-input" className="text-green-400 shrink-0">{PROMPT}&nbsp;</label>
                    <input
                        id="terminal-input"
                        ref={inputRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={onKeyDown}
                        autoFocus
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        className="flex-1 min-w-0 bg-transparent outline-none caret-green-400"
                    />
                </div>
                <div ref={bottomRef} />
            </div>
        </div>
    );
}
