import { projectsList } from "@/page/Projects";
import { LANGUAGES } from "@/page/About";
import { slugs2 as skills } from "@/components/about/CloudTech";
import { propsSoftSkill } from "@/components/about/SoftSkills";
import { journey } from "@/components/home/HomePage4";
import { ProjectType } from "@/components/projects/Projects";
import { CONTACT, plain, tidy } from "@/components/terminal/commands";
import CV from "@/assets/contact/AmbroiseJACQUEMET_CV.pdf";

export type Choice = { label: string; run: () => void };
export type Page = { speaker?: string; heading?: string; text: string; image?: string; choices?: Choice[] };
export type Nav = { show: (pages: Page[]) => void; leave: () => void; terminal: () => void; classic: () => void };
export type PropId = "hearth" | "tablet" | "crystals" | "chest" | "lectern" | "raven" | "archway";
type Group = (typeof projectsList)[number];

const openUrl = (url: string) => window.open(url, "_blank", "noopener");

/** Rarity follows the scale of the project, read from its date line. */
export function rarity(readTime = ""): string {
    if (/personal/i.test(readTime)) return "Legendary";
    if (/3rd year|Chung-Ang/.test(readTime)) return "Epic";
    if (/2nd year/.test(readTime)) return "Rare";
    return "Common";
}

/** Each language is an element. */
const ELEMENT: Record<string, string> = { Rust: "Ferric", "C++": "Arcane", Web: "Ethereal", C: "Earthen" };

/** Text lines grouped into pages short enough for the dialogue box. */
function chunk(lines: string[], max = 380): string[] {
    const pages: string[] = [];
    let page = "";
    for (const line of lines) {
        if (page && page.length + line.length > max) {
            pages.push(page);
            page = line;
        } else page = page ? `${page}\n${line}` : line;
    }
    return page ? [...pages, page] : pages;
}

function projectPages(project: ProjectType, group: Group, nav: Nav): Page[] {
    const { cardProps, projectProps } = project;
    const name = cardProps.content.title;
    const lines = tidy(plain(projectProps?.description)).split("\n");
    const links = lines.map((l) => l.match(/^(.{1,30}): (https?:\/\/\S+)$/)).filter((m) => m !== null);
    const text = lines.filter((l) => !/^(.{1,30}): https?:\/\//.test(l)).map((l) => l.replace(/^- /, "✦ "));
    const team = projectProps?.contributors?.map((c) => c.name ?? c.login).filter(Boolean) ?? [];
    if (team.length > 1) text.push(`Fellowship: ${team.join(", ")}.`);
    const speaker = `${rarity(cardProps.author.readTime)} · ${ELEMENT[group.nameCategory]} relic`;
    const images = projectProps?.images ?? [];
    const pages: Page[] = [
        { speaker, heading: name, text: `${cardProps.content.description}\n${cardProps.author.readTime ?? ""}`, image: images[0] ?? cardProps.backgroundImage },
        ...chunk(text).map((t, i) => ({ speaker, heading: name, text: t, image: images[i + 1] })),
    ];
    pages[pages.length - 1].choices = [
        ...links.map((m) => ({ label: m[1], run: () => openUrl(m[2]) })),
        { label: "Look at another relic", run: () => nav.show(groupPages(group, nav)) },
        { label: "Close the chest", run: nav.leave },
    ];
    return pages;
}

function groupPages(group: Group, nav: Nav): Page[] {
    return [
        {
            speaker: `${ELEMENT[group.nameCategory]} relics`,
            text: `Relics forged in ${group.nameCategory}. Which one do you lift?`,
            choices: [
                ...group.projects.map((p) => ({
                    label: `${p.cardProps.content.title} · ${rarity(p.cardProps.author.readTime)}`,
                    run: () => nav.show(projectPages(p, group, nav)),
                })),
                { label: "Back to the chest", run: () => nav.show(story("chest", nav)) },
            ],
        },
    ];
}

/** What the crystal ball shows of one skill, by its name in the icon cloud ("Rust", "React"...). */
export function skillPage(name: string, nav: Nav): Page[] {
    const s = skills[name];
    if (!s) return story("crystals", nav);
    return [
        {
            speaker: `${s.level}`,
            heading: s.title,
            text: `${s.description}\n${s.uses.map((u) => `✦ ${u}`).join("\n")}`,
            choices: [
                { label: "Gaze into the ball again", run: () => nav.show(story("crystals", nav)) },
                { label: "Step back", run: nav.leave },
            ],
        },
    ];
}

export function story(id: PropId | "intro", nav: Nav): Page[] {
    switch (id) {
        case "intro":
            return [{ text: "You light a torch and step into the cave. The things around you seem to remember someone.\nClick on something to walk to it." }];
        case "hearth":
            return [
                { text: "The fire crackles. Someone left their story here, by the warmth." },
                { speaker: "Ambroise", heading: "Ambroise Jacquemet", text: "Full stack developer, computer science student at Epitech.\nReady to code the world again." },
                { speaker: "Ambroise", heading: "Tongues", text: LANGUAGES.map((l) => `${l.name}: ${l.level}`).join("\n") },
                ...propsSoftSkill.map((v) => ({ speaker: "Ambroise", heading: `Virtue · ${v.name}`, text: v.content })),
                { speaker: "Ambroise", heading: "Pastimes", text: "Accordion, climbing and archery." },
            ];
        case "tablet":
            return [
                { text: "Runes are carved deep into the stone. They tell a journey, newest first." },
                ...journey.flatMap((step) => {
                    const [when, what] = step.title.split(": ");
                    return chunk(tidy(plain(step.content)).split("\n").map((l) => l.replace(/^- /, "✦ "))).map((t) => ({ speaker: when, heading: what, text: t }));
                }),
            ];
        case "crystals":
            return [
                {
                    speaker: "Crystal ball",
                    text: "Every craft swirls inside the glass. Drag to turn it, touch one to see it clearly.",
                    choices: [{ label: "Step back", run: nav.leave }],
                },
            ];
        case "chest":
            return [
                {
                    text: "The lid creaks open. Relics glow inside, each forged in its own element.",
                    choices: [
                        ...projectsList.map((g) => ({ label: `${ELEMENT[g.nameCategory]} relics (${g.nameCategory})`, run: () => nav.show(groupPages(g, nav)) })),
                        { label: "Close the chest", run: nav.leave },
                    ],
                },
            ];
        case "lectern":
            return [
                {
                    text: "A scroll rests on the lectern, sealed with red wax. It is a CV.",
                    choices: [
                        { label: "Unroll it (open the PDF)", run: () => openUrl(CV) },
                        { label: "Leave it", run: nav.leave },
                    ],
                },
            ];
        case "raven":
            return [
                {
                    speaker: "Raven",
                    text: "Kraa. I carry messages to Ambroise. Where should I fly?",
                    choices: [...CONTACT.map(([name, url]) => ({ label: name, run: () => openUrl(url) })), { label: "Not now", run: nav.leave }],
                },
            ];
        case "archway":
            return [
                {
                    text: "Fresh air flows from the passage. It leads out of the cave.",
                    choices: [
                        { label: "Back to the shell", run: nav.terminal },
                        { label: "Climb to the surface", run: nav.classic },
                        { label: "Stay a little longer", run: nav.leave },
                    ],
                },
            ];
    }
}
