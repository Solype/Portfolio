import { projectsList } from "@/page/Projects";
import { LANGUAGES } from "@/page/About";
import { propsSoftSkill } from "@/components/about/SoftSkills";
import { journey } from "@/components/home/HomePage4";
import { plain, tidy } from "@/components/terminal/commands";

export type Choice = { label: string; run: () => void };
export type Page = { speaker?: string; heading?: string; text: string; image?: string; choices?: Choice[] };

const bullets = (text: string) => text.split("\n").map((l) => l.replace(/✅\s*/gu, "").replace(/^- /, "• "));

/** The journey, newest first, as written on the parchment. */
export const JOURNEY = journey.map((step) => {
    const [when, what] = step.title.split(": ");
    return { when, what, lines: bullets(tidy(plain(step.content))) };
});

/** Who he is, as painted on the triptych. */
export const ABOUT: { heading: string; text: string }[] = [
    { heading: "Ambroise Jacquemet", text: "Full stack developer, computer science student at Epitech.\nReady to code the world again." },
    { heading: "Tongues", text: LANGUAGES.map((l) => `${l.name} · ${l.level}`).join("\n") },
    ...propsSoftSkill.map((v) => ({ heading: v.name, text: v.content })),
    { heading: "Pastimes", text: "Accordion, climbing and archery." },
];

/** One book per project, one shelf per category. */
export const PROJECTS = projectsList.flatMap((group) =>
    group.projects.map(({ cardProps, projectProps }) => {
        const lines = bullets(tidy(plain(projectProps?.description)));
        const link = /^(.{1,30}): (https?:\/\/\S+)$/;
        return {
            category: group.nameCategory,
            title: cardProps.content.title,
            subtitle: cardProps.content.description,
            when: cardProps.author.readTime ?? "",
            badge: projectProps?.badge,
            image: projectProps?.images?.[0] ?? cardProps.backgroundImage,
            lines: lines.filter((l) => !link.test(l)),
            links: lines.flatMap((l) => {
                const m = l.match(link);
                return m ? [{ label: m[1], url: m[2] }] : [];
            }),
            team: (projectProps?.contributors ?? []).map((c) => c.name ?? c.login).filter(Boolean) as string[],
        };
    }),
);

/** What the narrator says on entering, at each place, and about the torch. */
export const NARRATION: Record<string, string> = {
    home: "You came down by your own will. Few do, and fewer still bring a light.",
    triptych: "They paint saints, usually. This one wrote software.",
    parchment: "He wrote his road down as he went. Tidiness was never the point.",
    ball: "So many tongues, all spoken to machines. Touch one, and the glass will answer.",
    bookcase: "One book for every work. Take one down: each page cost a night.",
    cv: "You have carried this since the entrance. Did you never wonder what it was?",
    raven: "The bird knows the way to him. Give it words worth the flight.",
    hole: "Somewhere past the bend, daylight. How pale it looks, from down here.",
    relit: "The flame takes. The dark steps back, though never very far.",
    dark: "The torch is dead, and something has noticed. Light it again. Quickly.",
};

/** The only dialogue of the cave: the way out. */
export function exitPages(nav: { terminal: () => void; classic: () => void; stay: () => void }): Page[] {
    return [
        {
            text: "Cold air comes down the tunnel, and with it a pale light. It must lead somewhere.",
            choices: [
                { label: "Crawl back to the shell", run: nav.terminal },
                { label: "Climb to the surface", run: nav.classic },
                { label: "Stay in the cave", run: nav.stay },
            ],
        },
    ];
}
