import { isValidElement, ReactNode } from "react";
import { projectsList } from "@/page/Projects";
import { LANGUAGES } from "@/page/About";
import { slugs2 as skills } from "@/components/about/CloudTech";
import { journey } from "@/components/home/HomePage4";
import CV from "@/assets/contact/AmbroiseJACQUEMET_CV.pdf";

export type Context = {
    history: string[];
    clear: () => void;
    exit: () => void;
};

type Command = {
    usage: string;
    summary: string;
    details?: string;
    run: (args: string[], ctx: Context) => string;
};

const BLOCKS = new Set(["p", "li", "div", "ul", "h1", "h2", "h3"]);

/** Plain text of the JSX descriptions already written for the classic site, links kept as "label: url". */
export function plain(node: ReactNode): string {
    if (node == null || typeof node === "boolean") return "";
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(plain).join("");
    if (!isValidElement(node)) return "";
    const props = node.props as { children?: ReactNode; href?: string; label?: string };
    if (props.href) return `\n${props.label ?? "Source code"}: ${props.href}\n`;
    const text = plain(props.children);
    if (node.type === "li") return `\n- ${text}\n`;
    return BLOCKS.has(node.type as string) ? `\n${text}\n` : text;
}

const tidy = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean).join("\n");

/** Key a visitor types: "Mannheim (V1)" -> "mannheimv1". */
const key = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

const projects = projectsList.flatMap(({ nameCategory, projects }) =>
    projects.map((p) => ({ category: nameCategory, key: key(p.cardProps.content.title), ...p })),
);
const skillList = Object.values(skills).map((s) => ({ key: key(s.title), ...s }));

const CONTACT = [
    ["Email", "mailto:ambroise.jacquemet-ramirez-vega@epitech.eu"],
    ["GitHub", "https://github.com/Solype"],
    ["LinkedIn", "https://www.linkedin.com/in/ambroise-jacquemet-a07610266/"],
    ["Discord", "https://discord.com/users/solype"],
];

export const BANNER = `Ambroise Jacquemet - Full Stack Developer
Computer science student at Epitech. Ready to code the world again.

Type 'help' to list the commands, '<command> --help' for details.
Type 'exit' to go back to the classic site.`;

export const commands: Record<string, Command> = {
    help: {
        usage: "help",
        summary: "List every command.",
        run: () =>
            Object.entries(commands)
                .map(([name, c]) => `${name.padEnd(10)}${c.summary}`)
                .join("\n") +
            "\n\nAdd --help or -h to any command for its usage." +
            "\nKeys: Up/Down browse history, Tab completes, Ctrl+L clears, Ctrl+C cancels the line.",
    },
    whoami: {
        usage: "whoami",
        summary: "Who I am: languages and hobbies.",
        run: () =>
            [
                "Ambroise Jacquemet",
                "Full Stack Developer, computer science student at Epitech.",
                "",
                "Languages:",
                ...LANGUAGES.map((l) => `  ${l.name.padEnd(10)}${l.level}`),
                "",
                "Hobbies: accordion, climbing, archery.",
                "",
                "See also: journey, skills, projects.",
            ].join("\n"),
    },
    journey: {
        usage: "journey",
        summary: "My path, newest first.",
        run: () => journey.map((j) => `== ${j.title} ==\n${tidy(plain(j.content))}`).join("\n\n"),
    },
    skills: {
        usage: "skills [name]",
        summary: "Technologies I use, with my level.",
        details: "Without a name, list every skill. With a name, show what I built with it.\nExample: skills rust",
        run: ([name]) => {
            if (!name) return skillList.map((s) => `${s.key.padEnd(14)}${s.level}`).join("\n");
            const s = skillList.find((s) => s.key === key(name));
            if (!s) return `skills: ${name}: no such skill. Type 'skills' for the list.`;
            return `${s.title} (${s.level})\n${s.description}\n\nUsed in:\n${s.uses.map((u) => `- ${u}`).join("\n")}`;
        },
    },
    projects: {
        usage: "projects [category]",
        summary: "List my projects by language.",
        details: `Categories: ${projectsList.map((g) => g.nameCategory).join(", ")}.\nExample: projects rust`,
        run: ([category]) => {
            const groups = projectsList.filter((g) => !category || key(g.nameCategory) === key(category));
            if (!groups.length) return `projects: ${category}: no such category. Type 'projects --help'.`;
            return (
                groups
                    .map((g) =>
                        [`${g.nameCategory}:`, ...g.projects.map((p) => `  ${key(p.cardProps.content.title).padEnd(14)}${p.cardProps.content.description}`)].join("\n"),
                    )
                    .join("\n\n") + "\n\nType 'project <name>' for details."
            );
        },
    },
    project: {
        usage: "project <name>",
        summary: "Details and links of one project.",
        details: "Name as listed by 'projects'; Tab completes it.\nExample: project krc",
        run: (args) => {
            if (!args.length) return "project: missing name. Usage: project <name>";
            const p = projects.find((p) => p.key === key(args.join("")));
            if (!p) return `project: ${args.join(" ")}: no such project. Type 'projects' for the list.`;
            const { title, description } = p.cardProps.content;
            const team = p.projectProps?.contributors?.map((c) => c.name).join(", ");
            return [
                `${title} [${p.category}] - ${p.cardProps.author.readTime ?? ""}`,
                description,
                "",
                tidy(plain(p.projectProps?.description)),
                team ? `\nTeam: ${team}` : "",
            ].join("\n").trimEnd();
        },
    },
    contact: {
        usage: "contact",
        summary: "How to reach me.",
        run: () => CONTACT.map(([name, url]) => `${name.padEnd(10)}${url}`).join("\n"),
    },
    cv: {
        usage: "cv",
        summary: "Open my CV (PDF) in a new tab.",
        run: () => {
            window.open(CV, "_blank");
            return "Opening AmbroiseJACQUEMET_CV.pdf...";
        },
    },
    history: {
        usage: "history",
        summary: "Show the commands typed so far.",
        run: (_, ctx) => ctx.history.map((c, i) => `${String(i + 1).padStart(4)}  ${c}`).join("\n"),
    },
    clear: {
        usage: "clear",
        summary: "Clear the screen (history is kept).",
        run: (_, ctx) => {
            ctx.clear();
            return "";
        },
    },
    exit: {
        usage: "exit",
        summary: "Go back to the classic site.",
        run: (_, ctx) => {
            ctx.exit();
            return "";
        },
    },
};

/** Run one command line. A leading "/" is accepted ("/clear"), as in chat apps. */
export function execute(line: string, ctx: Context): string {
    const [raw, ...args] = line.trim().split(/\s+/);
    if (!raw) return "";
    const name = raw.replace(/^\//, "").toLowerCase();
    const cmd = commands[name];
    if (!cmd) return `${raw}: command not found. Type 'help' for the list.`;
    if (args.includes("--help") || args.includes("-h"))
        return `Usage: ${cmd.usage}\n${cmd.summary}${cmd.details ? `\n\n${cmd.details}` : ""}`;
    return cmd.run(args, ctx);
}

/** Candidates for Tab: command names, then project or skill names as argument. */
export function complete(line: string): string[] {
    const parts = line.trimStart().split(/\s+/);
    if (parts.length === 1) {
        const slash = parts[0].startsWith("/") ? "/" : "";
        return Object.keys(commands).filter((c) => (slash + c).startsWith(parts[0])).map((c) => slash + c);
    }
    const cmd = parts[0].replace(/^\//, "");
    const pool =
        cmd === "project" ? projects.map((p) => p.key)
        : cmd === "skills" ? skillList.map((s) => s.key)
        : cmd === "projects" ? projectsList.map((g) => key(g.nameCategory))
        : [];
    const last = parts[parts.length - 1].toLowerCase();
    const prefix = parts.slice(0, -1).join(" ") + " ";
    return pool.filter((p) => p.startsWith(last)).map((p) => prefix + p);
}
