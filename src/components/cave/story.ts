import { projectsList } from "@/page/Projects";
import { LANGUAGES } from "@/page/About";
import { propsSoftSkill } from "@/components/about/SoftSkills";
import { journey } from "@/components/home/HomePage4";
import { plain, tidy } from "@/components/terminal/commands";

export type Choice = { label: string; run: () => void };
export type Page = { speaker?: string; heading?: string; text: string; image?: string; choices?: Choice[] };

const bullets = (text: string) => text.split("\n").map((l) => l.replace(/^- /, "• "));

/** The journey, newest first, as carved on the stele. */
export const JOURNEY = journey.map((step) => {
    const [when, what] = step.title.split(": ");
    return { when, what, lines: bullets(tidy(plain(step.content))) };
});

/** What the fountain's water shows, one section at a time. */
export const ABOUT: { heading: string; text: string }[] = [
    { heading: "Ambroise Jacquemet", text: "Full stack developer, computer science student at Epitech.\nReady to code the world again." },
    { heading: "Tongues", text: LANGUAGES.map((l) => `${l.name} · ${l.level}`).join("\n") },
    ...propsSoftSkill.map((v) => ({ heading: v.name, text: v.content })),
    { heading: "Pastimes", text: "Accordion, climbing and archery." },
];

/** One double page of the book per project, grouped by bookmark. */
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

/** The only dialogue of the cave: the way out. */
export function exitPages(nav: { terminal: () => void; classic: () => void; stay: () => void }): Page[] {
    return [
        {
            text: "Cold air and a pale light come through the hole. You could squeeze through it.",
            choices: [
                { label: "Crawl back to the shell", run: nav.terminal },
                { label: "Climb to the surface", run: nav.classic },
                { label: "Stay in the cave", run: nav.stay },
            ],
        },
    ];
}
