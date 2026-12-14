import { useState } from "react";
import Dialogue from "./Dialogue";

/*
 * What the hidden things of the grotto have to say (the things themselves are in three/secrets.ts).
 * The ring opens a game of riddles; the others only get a word from the narrator, a new one at each touch.
 */

const LINES: Record<string, string[]> = {
    pylon: ["You must construct additional pylons.", "Not enough minerals. There are never enough minerals.", "Warped in from a colder star. It powers nothing here, and is too proud to say so."],
    shroom: ["A trap, and you walked right onto it. Somewhere, a very small scout is giggling.", "Again? You really should have bought a ward.", "Never underestimate the power of the scout's code. His compiles."],
};

export const isSecret = (id: string) => id in LINES;
export const secretLine = (id: string, touches: number) => LINES[id][touches % LINES[id].length];

/** What the narrator says once the ring is won. */
export const RING_WON = "One repo to rule them all, one grep to find them, one merge to bring them all, and on main to bind them.";

const RIDDLES: { text: string; choices: string[]; answer: number }[] = [
    { text: "It finds something, precious. But the ring is ours! We plays a game of riddles for it, yes?\n\nIt has branches, but no leaves. It remembers everything, and forgives nothing. What is it?", choices: ["An old oak", "Git", "Grandmother"], answer: 1 },
    { text: "Lucky, it was lucky! Another one.\n\nIt weighs nothing, and you cannot see it. Yet forget it once, and the whole house falls down.", choices: ["A semicolon", "The wind", "A good night's sleep"], answer: 0 },
    { text: "Sss. A hard one, a nasty one.\n\nTwo run for the same door, and who comes first, nobody knows. On your machine it is always the right one.", choices: ["Two goblins", "Love", "A race condition"], answer: 2 },
    { text: "It cheats! It must cheat! Then it asks us one, precious, quick, quick!", choices: ["What have I got in my pocket?", "What have I got in my node_modules?"], answer: -1 }, // whatever is asked, the voice does not know
];

export function Riddles({ onWin, onLeave }: { onWin: () => void; onLeave: () => void }) {
    const [step, setStep] = useState(0);
    const [end, setEnd] = useState<"won" | "lost" | null>(null);
    const speaker = "A voice in the dark";
    if (end === "lost") return <Dialogue key="lost" pages={[{ speaker, text: "Wrong, precious, wrong! The ring stays with us. But it can come back, yes. We has nothing but time." }]} onLeave={onLeave} />;
    if (end === "won") return <Dialogue key="won" pages={[{ speaker, text: "Not fair! Not fair! It isn't fair, precious, to ask us that!" }, { text: "Wet feet slap away into the tunnel. The ring is warm, and lighter than it looks. There is something written inside." }]} onLeave={onWin} />;
    const { text, choices, answer } = RIDDLES[step];
    const reply = (i: number) => {
        if (answer === -1) setEnd("won");
        else if (i === answer) setStep(step + 1);
        else setEnd("lost");
    };
    return <Dialogue key={step} pages={[{ speaker, text, choices: choices.map((label, i) => ({ label, run: () => reply(i) })) }]} onLeave={onLeave} />;
}
