import { isValidElement, ReactNode } from "react";
import { projectsList } from "@/page/Projects";
import { LANGUAGES } from "@/page/About";
import { slugs2 as skills } from "@/components/about/CloudTech";
import { propsSoftSkill } from "@/components/about/SoftSkills";
import { journey } from "@/components/home/HomePage4";
import CV from "@/assets/contact/AmbroiseJACQUEMET_CV.pdf";
import Sphere from "./Sphere";

/** A directory maps names to nodes; a string is a file's text (for cv.pdf, its URL). */
type Dir = { [name: string]: Node };
type Node = string | Dir;

export type Context = {
    cwd: string[]; // updated in place by cd, read back by the terminal
    history: string[];
    cleared: boolean;
    exit: () => void;
    cave: () => void; // switch the site to the cave version
    run: (line: string) => void; // run a line as if typed, for clickable names
    sudo?: boolean; // set while "sudo" runs a command
};

type Command = {
    usage: string;
    summary: string;
    details?: string;
    run: (args: string[], ctx: Context) => ReactNode;
};

// ---------- content: the data of the classic pages, laid out as files ----------

const BLOCKS = new Set(["p", "li", "div", "ul", "h1", "h2", "h3"]);

/** Plain text of the JSX descriptions written for the classic site, links kept as "label: url". */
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

export const tidy = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean).join("\n");

/** File name part: "Mannheim (V1)" -> "mannheim-v1", "C++" -> "cpp". */
export const slug = (s: string) =>
    s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
        .replace(/\+/g, "p").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** Loose match for typed names: "mannheimv1" == "mannheim-v1.md". */
const key = (s: string) => slug(s.replace(/\.md$/, "")).replace(/-/g, "");

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "Sep 2026 – today: Work-study at Incom Services" -> "2026-09-work-study-at-incom-services.md", so ls sorts by date. */
function journeyName(title: string) {
    const [when, what] = title.split(": ");
    const month = String(MONTHS.indexOf(when.slice(0, 3).toLowerCase()) + 1).padStart(2, "0");
    return `${when.match(/\d{4}/)?.[0]}-${month}-${slug(what)}.md`;
}

export const CONTACT = [
    ["Email", "mailto:ambroise.jacquemet-ramirez-vega@epitech.eu"],
    ["GitHub", "https://github.com/Solype"],
    ["LinkedIn", "https://www.linkedin.com/in/ambroise-jacquemet-a07610266/"],
    ["Discord", "https://discord.com/users/solype"],
];

const ABOUT = `# Ambroise Jacquemet
Full Stack Developer, computer science student at Epitech.
Ready to code the world again.

## Languages
${LANGUAGES.map((l) => `- ${l.name}: ${l.level}`).join("\n")}

## Hobbies
- Accordion
- Climbing
- Archery

## See also
- ~/journey, ~/projects, ~/skills, ~/soft-skills.md`;

const fs: Dir = {
    "about.md": ABOUT,
    "contact.md": `# Contact\n${CONTACT.map(([name, url]) => `${name}: ${url}`).join("\n")}`,
    "cv.pdf": CV,
    "soft-skills.md": "# Soft skills\n" + propsSoftSkill.map((s) => `\n## ${s.id}. ${s.name}\n${s.content}`).join("\n"),
    journey: Object.fromEntries(
        journey.map((j) => [journeyName(j.title), `# ${j.title.split(": ")[1]}\nWhen: ${j.title.split(": ")[0]}\n\n${tidy(plain(j.content))}`]),
    ),
    projects: Object.fromEntries(
        projectsList.map((group) => [
            slug(group.nameCategory),
            Object.fromEntries(
                group.projects.map(({ cardProps, projectProps }) => {
                    const team = projectProps?.contributors?.map((c) =>
                        c.login ? `- ${c.name ?? c.login}: https://github.com/${c.login}` : `- ${c.name}`,
                    );
                    return [
                        `${slug(cardProps.content.title)}.md`,
                        [
                            `# ${cardProps.content.title}`,
                            `Language: ${group.nameCategory}`,
                            cardProps.author.readTime && `When: ${cardProps.author.readTime}`,
                            projectProps?.badge && `Type: ${projectProps.badge}`,
                            `> ${cardProps.content.description}`,
                            "",
                            tidy(plain(projectProps?.description)),
                            team?.length ? `\n## Team\n${team.join("\n")}` : "",
                        ].filter((l) => l !== undefined && l !== "").join("\n"),
                    ];
                }),
            ),
        ]),
    ),
    skills: Object.fromEntries(
        Object.values(skills).map((s) => [
            `${slug(s.title)}.md`,
            `# ${s.title}\nLevel: ${s.level}\n${s.description}\n\n## Used in\n${s.uses.map((u) => `- ${u}`).join("\n")}`,
        ]),
    ),
};

// The visitor's home is /home ("~"); only cave.sh sits next to it, and leaving home needs sudo.
const HOME = ["home"];
const CAVE_SH = `#!/bin/sh
# Leave the shell. Light a torch. Go down.
exec portfolio --mode=cave`;
const root: Dir = { "cave.sh": CAVE_SH, home: fs };

// ---------- paths ----------

const own = (dir: Dir, name: string) => Object.prototype.hasOwnProperty.call(dir, name);
const isDir = (node: Node | undefined): node is Dir => typeof node === "object";
const sorted = (dir: Dir) => Object.keys(dir).sort();

/** Absolute path segments; "~" is /home. */
function resolve(cwd: string[], path = ""): string[] {
    const out = path.startsWith("/") ? [] : path.startsWith("~") ? [...HOME] : [...cwd];
    for (const seg of path.replace(/^~/, "").split("/")) {
        if (!seg || seg === ".") continue;
        if (seg === "..") out.pop();
        else out.push(seg);
    }
    return out;
}

function lookup(parts: string[]): Node | undefined {
    let node: Node = root;
    for (const p of parts) {
        if (!isDir(node) || !own(node, p)) return undefined;
        node = node[p];
    }
    return node;
}

export const display = (parts: string[]) =>
    parts[0] === HOME[0] ? "~" + parts.slice(1).map((p) => "/" + p).join("") : "/" + parts.join("/");
export const HOME_DIR = HOME;

// ---------- rendering ----------

function Err({ msg }: { msg: string }) {
    return <span className="text-red-400">{msg}</span>;
}
const err = (msg: string) => <Err msg={msg} />;

/** URLs and mailto links clickable inside text. */
function Linkified({ text }: { text: string }) {
    return (
        <>
            {text.split(/((?:https?:\/\/|mailto:)\S+)/).map((part, i) =>
                i % 2 ? (
                    <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-sky-400 underline decoration-sky-400/40 hover:decoration-sky-400">
                        {part.replace(/^mailto:/, "")}
                    </a>
                ) : (
                    part
                ),
            )}
        </>
    );
}

function Inline({ text }: { text: string }) {
    const kv = text.match(/^([A-Za-z][\w .()+-]{0,20}): (.*)$/);
    if (!kv) return <Linkified text={text} />;
    return (
        <>
            <span className="text-cyan-300">{kv[1]}:</span> <Linkified text={kv[2]} />
        </>
    );
}

/** Tiny markdown: "# " title, "## " section, "> " quote, "- " bullet, "Key: value". */
function Markdown({ text }: { text: string }) {
    return (
        <div>
            {text.split("\n").map((line, i) => {
                if (line.startsWith("# "))
                    return <div key={i} className="text-amber-300 font-bold text-[1.15em] [text-shadow:0_0_10px_rgba(252,211,77,0.35)]">{line.slice(2)}</div>;
                if (line.startsWith("## ")) return <div key={i} className="text-fuchsia-300 font-semibold mt-2">{line.slice(3)}</div>;
                if (line.startsWith("> ")) return <div key={i} className="my-1 border-l-2 border-violet-400 pl-3 italic text-neutral-300">{line.slice(2)}</div>;
                if (line.startsWith("- "))
                    return (
                        <div key={i} className="pl-5 -indent-3">
                            <span className="text-emerald-400">• </span>
                            <Inline text={line.slice(2)} />
                        </div>
                    );
                if (!line) return <div key={i} className="h-3" />;
                return <div key={i} className="max-w-[90ch] mb-1.5"><Inline text={line} /></div>;
            })}
        </div>
    );
}

/** A file or directory name, coloured by type; clicking it opens it. */
function Name({ path, node, ctx, label }: { path: string[]; node: Node; ctx: Context; label?: string }) {
    const name = label ?? path[path.length - 1] ?? "~";
    const where = display(path);
    const [color, line] = isDir(node)
        ? ["text-sky-400 font-bold", `cd ${where} && ls`]
        : name.endsWith(".pdf")
          ? ["text-rose-400", `open ${where}`]
          : name.endsWith(".sh")
          ? ["text-emerald-300 font-bold", where]
          : ["text-neutral-100", `cat ${where}`];
    return (
        <button onClick={() => ctx.run(line)} title={line} className={`${color} hover:underline text-left`}>
            {name}
            {isDir(node) && !label ? "/" : ""}
        </button>
    );
}

function Tree({ path, dir, ctx, prefix = "" }: { path: string[]; dir: Dir; ctx: Context; prefix?: string }) {
    const names = sorted(dir);
    return (
        <>
            {names.map((n, i) => {
                const last = i === names.length - 1;
                const node = dir[n];
                return (
                    <div key={n}>
                        <div className="whitespace-pre">
                            <span className="text-neutral-600">{prefix + (last ? "└── " : "├── ")}</span>
                            <Name path={[...path, n]} node={node} ctx={ctx} />
                        </div>
                        {isDir(node) && <Tree path={[...path, n]} dir={node} ctx={ctx} prefix={prefix + (last ? "    " : "│   ")} />}
                    </div>
                );
            })}
        </>
    );
}

const LEVEL_COLOR: Record<string, string> = {
    Advanced: "text-emerald-400",
    Intermediate: "text-amber-300",
    Familiar: "text-neutral-400",
};

function Cmd({ line, ctx }: { line: string; ctx: Context }) {
    return (
        <button onClick={() => ctx.run(line)} className="text-emerald-400 hover:underline text-left">
            {line}
        </button>
    );
}

const BANNER_ART = ` ███  █   █ ████  ████   ███  █████  ████ █████
█   █ ██ ██ █   █ █   █ █   █   █   █     █
█████ █ █ █ ████  ████  █   █   █    ███  ████
█   █ █   █ █   █ █  █  █   █   █       █ █
█   █ █   █ ████  █   █  ███  █████ ████  █████`;

const projectCount = projectsList.reduce((n, g) => n + g.projects.length, 0);

export function Banner({ ctx }: { ctx: Context }) {
    const boot = [
        `Mounting ~/projects (${projectCount} projects)`,
        `Loading ~/skills (${Object.keys(skills).length} technologies)`,
        `Reading ~/journey (${journey.length} steps)`,
        "Starting portfolio shell",
    ];
    return (
        <div>
            <pre className="text-[10px] sm:text-sm md:text-base leading-none bg-gradient-to-r from-sky-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent animate-in fade-in duration-700">
                {BANNER_ART}
            </pre>
            <div className="mt-3 text-neutral-400">
                {boot.map((b, i) => (
                    <div key={b} className="animate-in fade-in fill-mode-both duration-300" style={{ animationDelay: `${300 + i * 250}ms` }}>
                        <span className="text-emerald-400">[  ok  ]</span> {b}
                    </div>
                ))}
            </div>
            <div className="mt-3 animate-in fade-in fill-mode-both duration-500" style={{ animationDelay: "1300ms" }}>
                <div>
                    <span className="text-amber-300 font-bold">Ambroise Jacquemet</span> - Full Stack Developer, computer science student at Epitech.
                </div>
                <div className="mt-1">
                    Try <Cmd line="ls" ctx={ctx} />, <Cmd line="tree" ctx={ctx} />, <Cmd line="cat about.md" ctx={ctx} /> or{" "}
                    <Cmd line="help" ctx={ctx} />. Names are clickable. <Cmd line="exit" ctx={ctx} /> goes back to the classic site.
                </div>
            </div>
        </div>
    );
}

// ---------- commands ----------

function fileAt(cmd: string, path: string, ctx: Context): { node: Node; parts: string[] } | ReactNode {
    const parts = resolve(ctx.cwd, path);
    // Leaving home needs sudo; once out (after "sudo cd /"), the visitor can look around.
    if (!ctx.sudo && parts[0] !== HOME[0] && ctx.cwd[0] === HOME[0]) return err(`${cmd}: ${path}: Permission denied`);
    const node = lookup(parts);
    if (node === undefined) return err(`${cmd}: ${path}: No such file or directory`);
    return { node, parts };
}
const found = (r: unknown): r is { node: Node; parts: string[] } => typeof r === "object" && r !== null && "parts" in r;

function project(name: string) {
    for (const dir of Object.values(fs.projects as Dir))
        for (const [file, text] of Object.entries(dir as Dir)) if (key(file) === key(name)) return text as string;
}

function listOne(path: string, ctx: Context): ReactNode {
    const r = fileAt("ls", path, ctx);
    if (!found(r)) return r;
    if (!isDir(r.node)) return <Name path={r.parts} node={r.node} ctx={ctx} />;
    const dir = r.node;
    return (
        <div className="flex flex-wrap gap-x-8 gap-y-1">
            {sorted(dir).map((n) => (
                <Name key={n} path={[...r.parts, n]} node={dir[n]} ctx={ctx} />
            ))}
        </div>
    );
}

/** Shell wildcards: "projects/*\/k*.md" -> matching paths, sorted; kept as typed when nothing matches, like bash. */
function glob(cwd: string[], pattern: string): string[] {
    if (!/[*?]/.test(pattern)) return [pattern];
    const root = pattern.match(/^(~\/?|\/)/)?.[0] ?? "";
    let paths = [root];
    for (const seg of pattern.slice(root.length).split("/").filter(Boolean)) {
        const join = (base: string, name: string) => (!base || base.endsWith("/") ? base + name : `${base}/${name}`);
        if (!/[*?]/.test(seg)) {
            paths = paths.map((base) => join(base, seg));
            continue;
        }
        const re = new RegExp("^" + seg.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
        paths = paths.flatMap((base) => {
            const dir = lookup(resolve(cwd, base));
            return isDir(dir) ? sorted(dir).filter((n) => re.test(n)).map((n) => join(base, n)) : [];
        });
    }
    const hits = paths.filter((p) => lookup(resolve(cwd, p)) !== undefined);
    return hits.length ? hits : [pattern];
}

export const commands: Record<string, Command> = {
    help: {
        usage: "help",
        summary: "List every command.",
        run: (_, ctx) => (
            <div>
                {Object.entries(commands).map(([name, c]) => (
                    <div key={name} className="grid grid-cols-[9ch_1fr] gap-x-2">
                        <Cmd line={name} ctx={ctx} />
                        <span className="text-neutral-300">{c.summary}</span>
                    </div>
                ))}
                <div className="mt-2 text-neutral-400">
                    Add <span className="text-cyan-300">--help</span> or <span className="text-cyan-300">-h</span> to any command
                    for its usage. Chain commands with <span className="text-cyan-300">&&</span>, use{" "}
                    <span className="text-cyan-300">*</span> and <span className="text-cyan-300">?</span> in paths.
                    <br />
                    Keys: Up/Down history, Tab completion, Ctrl L clear, Ctrl C cancel, Ctrl D exit.
                </div>
            </div>
        ),
    },
    ls: {
        usage: "ls [path]...",
        summary: "List a directory.",
        details: "Directories are blue, the CV is red. Click a name to open it.\nExamples: ls projects/rust, ls projects/*",
        run: (paths, ctx) => {
            if (paths.length < 2) return listOne(paths[0] ?? "", ctx);
            return paths.map((path) => (
                <div key={path} className="mb-2">
                    <div className="text-neutral-400">{path}:</div>
                    {listOne(path, ctx)}
                </div>
            ));
        },
    },
    cd: {
        usage: "cd [path]",
        summary: "Change directory.",
        details: "Without a path, go home (~). '..' goes up.\nExample: cd projects/cpp",
        run: ([path = "~", ...rest], ctx) => {
            if (rest.length) return err("cd: too many arguments");
            const r = fileAt("cd", path, ctx);
            if (!found(r)) return r;
            if (!isDir(r.node)) return err(`cd: not a directory: ${path}`);
            ctx.cwd = r.parts;
            return null;
        },
    },
    pwd: {
        usage: "pwd",
        summary: "Print the current directory.",
        run: (_, ctx) => display(ctx.cwd),
    },
    cat: {
        usage: "cat <file>...",
        summary: "Print a file.",
        details: "Examples: cat about.md, cat *.md, cat skills/r*",
        run: (args, ctx) => {
            if (!args.length) return err("cat: missing file operand");
            return args.map((path) => {
                const r = fileAt("cat", path, ctx);
                if (!found(r)) return <div key={path}>{r}</div>;
                if (isDir(r.node)) return <div key={path}>{err(`cat: ${path}: Is a directory`)}</div>;
                if (path.endsWith(".pdf"))
                    return (
                        <div key={path}>
                            {path}: binary file (PDF). Try <Cmd line={`open ${path}`} ctx={ctx} />.
                        </div>
                    );
                return <Markdown key={path} text={r.node} />;
            });
        },
    },
    tree: {
        usage: "tree [path]...",
        summary: "Show the whole tree below a directory.",
        details: "Examples: tree projects, tree projects/c*",
        run: (paths, ctx) =>
            (paths.length ? paths : [""]).map((path) => {
                const r = fileAt("tree", path, ctx);
                if (!found(r)) return <div key={path}>{r}</div>;
                if (!isDir(r.node)) return <div key={path}>{err(`tree: ${path}: not a directory`)}</div>;
                return (
                    <div key={path} className="mb-2">
                        <Name path={r.parts} node={r.node} ctx={ctx} label={display(r.parts)} />
                        <Tree path={r.parts} dir={r.node} ctx={ctx} />
                    </div>
                );
            }),
    },
    open: {
        usage: "open <file|url>",
        summary: "Open the CV or a link in a new tab.",
        details: "Example: open cv.pdf",
        run: ([target, ...rest], ctx) => {
            if (!target) return err("open: missing operand");
            if (rest.length) return err("open: one file at a time");
            if (/^https?:\/\//.test(target)) {
                window.open(target, "_blank", "noopener");
                return `Opening ${target}...`;
            }
            const r = fileAt("open", target, ctx);
            if (!found(r)) return r;
            if (isDir(r.node) || !target.endsWith(".pdf")) return err(`open: ${target}: not a PDF, use cat to read it`);
            window.open(r.node, "_blank");
            return `Opening ${target}...`;
        },
    },
    whoami: {
        usage: "whoami",
        summary: "Who I am: languages and hobbies.",
        run: () => <Markdown text={ABOUT} />,
    },
    journey: {
        usage: "journey",
        summary: "My path, newest first.",
        run: () => {
            const dir = fs.journey as Dir;
            return (
                <div className="space-y-3">
                    {sorted(dir).reverse().map((n) => (
                        <Markdown key={n} text={dir[n] as string} />
                    ))}
                </div>
            );
        },
    },
    skills: {
        usage: "skills [--sphere] [name]",
        summary: "Technologies I use, with my level.",
        details:
            "Without a name, list every skill. With a name, show what I built with it.\n" +
            "--sphere  the skill sphere of the About page, in ASCII: drag to spin it, click a name.\n" +
            "Examples: skills rust, skills --sphere",
        run: ([name], ctx) => {
            const dir = fs.skills as Dir;
            if (name === "--sphere")
                return (
                    <Sphere
                        items={Object.values(skills).map((s) => ({
                            label: s.title,
                            className: LEVEL_COLOR[s.level] ?? "",
                            onClick: () => ctx.run(`skills ${slug(s.title)}`),
                        }))}
                    />
                );
            if (name) {
                const file = sorted(dir).find((f) => key(f) === key(name));
                return file ? <Markdown text={dir[file] as string} /> : err(`skills: ${name}: no such skill. Type 'skills' for the list.`);
            }
            return (
                <div className="grid grid-cols-[auto_1fr] gap-x-6">
                    {Object.values(skills).map((s) => (
                        <div key={s.title} className="contents">
                            <Name path={[...HOME, "skills", `${slug(s.title)}.md`]} node="" ctx={ctx} label={slug(s.title)} />
                            <span className={LEVEL_COLOR[s.level] ?? ""}>{s.level}</span>
                        </div>
                    ))}
                </div>
            );
        },
    },
    projects: {
        usage: "projects [category]",
        summary: "List my projects by language.",
        details: `Categories: ${projectsList.map((g) => slug(g.nameCategory)).join(", ")}.\nExample: projects rust`,
        run: ([category], ctx) => {
            const groups = projectsList.filter((g) => !category || key(g.nameCategory) === key(category));
            if (!groups.length) return err(`projects: ${category}: no such category. Type 'projects --help'.`);
            return (
                <div className="space-y-2">
                    {groups.map((g) => (
                        <div key={g.nameCategory}>
                            <div className="text-fuchsia-300 font-semibold">{g.nameCategory}</div>
                            <div className="grid grid-cols-[auto_1fr] gap-x-4 pl-2">
                                {g.projects.map((p) => {
                                    const file = `${slug(p.cardProps.content.title)}.md`;
                                    return (
                                        <div key={file} className="contents">
                                            <Name path={[...HOME, "projects", slug(g.nameCategory), file]} node="" ctx={ctx} label={file.replace(/\.md$/, "")} />
                                            <span className="text-neutral-400">{p.cardProps.content.description}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                    <div className="text-neutral-400">Click a name, or type 'project &lt;name&gt;'.</div>
                </div>
            );
        },
    },
    project: {
        usage: "project <name>",
        summary: "Details and links of one project.",
        details: "Name as listed by 'projects'; Tab completes it.\nExample: project krc",
        run: (args) => {
            if (!args.length) return err("project: missing name. Usage: project <name>");
            const text = project(args.join(""));
            return text ? <Markdown text={text} /> : err(`project: ${args.join(" ")}: no such project. Type 'projects' for the list.`);
        },
    },
    contact: {
        usage: "contact",
        summary: "How to reach me.",
        run: () => <Markdown text={fs["contact.md"] as string} />,
    },
    cv: {
        usage: "cv",
        summary: "Open my CV (PDF) in a new tab.",
        run: (_, ctx) => commands.open.run(["~/cv.pdf"], ctx),
    },
    history: {
        usage: "history",
        summary: "Show the commands typed so far.",
        run: (_, ctx) => (
            <div>
                {ctx.history.map((c, i) => (
                    <div key={i} className="whitespace-pre">
                        <span className="text-neutral-500">{String(i + 1).padStart(4)}  </span>
                        {c}
                    </div>
                ))}
            </div>
        ),
    },
    clear: {
        usage: "clear",
        summary: "Clear the screen (history is kept).",
        run: (_, ctx) => {
            ctx.cleared = true;
            return null;
        },
    },
    sudo: {
        usage: "sudo <command>",
        summary: "Run a command as root.",
        details: "Example: sudo ls /",
        run: (args, ctx) => {
            if (!args.length) return err("usage: sudo <command>");
            ctx.sudo = true;
            const out = runOne(args.join(" "), ctx);
            ctx.sudo = false;
            return out;
        },
    },
    sh: {
        usage: "sh <script>",
        summary: "Run a shell script.",
        run: ([file], ctx) => (file ? runFile(file, ctx) : err("sh: missing script")),
    },
    exit: {
        usage: "exit",
        summary: "Go back to the classic site.",
        run: (_, ctx) => {
            ctx.exit();
            return null;
        },
    },
};

/**
 * Run a command line, one output per command. "&&" chains commands, a leading "/" is accepted ("/clear"),
 * and output printed before a "clear" in the chain is dropped.
 */
export function execute(line: string, ctx: Context): ReactNode[] {
    const outputs: ReactNode[] = [];
    for (const [i, part] of line.split("&&").entries()) {
        if (!part.trim()) continue;
        const wasCleared = ctx.cleared;
        const out = runOne(part, ctx);
        if (ctx.cleared && !wasCleared) outputs.length = 0;
        if (out != null) outputs.push(<div key={i}>{out}</div>);
        if (isValidElement(out) && out.type === Err) break; // like a shell, "&&" stops at the first error
    }
    return outputs;
}

/** Run a script file; cave.sh is the only executable one. */
function runFile(path: string, ctx: Context): ReactNode {
    const r = fileAt(path, path, ctx);
    if (!found(r)) return r;
    if (isDir(r.node)) return err(`${path}: Is a directory`);
    if (r.node !== CAVE_SH) return err(`${path}: Permission denied`);
    ctx.cave();
    return "Lighting a torch...";
}

/** Run one command (no "&&"); a path to a file runs it as a script. */
function runOne(part: string, ctx: Context): ReactNode {
    const [raw, ...args] = part.trim().split(/\s+/);
    if (raw.includes("/") && lookup(resolve(ctx.cwd, raw)) !== undefined) return runFile(raw, ctx);
    const name = raw.replace(/^\//, "").toLowerCase();
    const cmd = commands[name];
    if (!cmd) return err(`${raw}: command not found. Type 'help' for the list.`);
    if (args.includes("--help") || args.includes("-h"))
        return (
                <div>
                    <span className="text-cyan-300">Usage:</span> {cmd.usage}
                    <div>{cmd.summary}</div>
                    {cmd.details && <div className="mt-2 whitespace-pre-wrap text-neutral-400">{cmd.details}</div>}
                </div>
            );
    return cmd.run(PATH_COMMANDS.has(name) ? args.flatMap((a) => glob(ctx.cwd, a)) : args, ctx);
}

const PATH_COMMANDS = new Set(["ls", "cd", "cat", "tree", "open", "sh"]);

/** Tab candidates: `full` replaces the line, `label` is what to list when several match. */
export function complete(line: string, cwd: string[]): { full: string; label: string }[] {
    const parts = line.split(" ");
    const last = parts[parts.length - 1];
    if (parts.length === 1) {
        const slash = last.startsWith("/") ? "/" : "";
        return Object.keys(commands)
            .filter((c) => (slash + c).startsWith(last))
            .map((c) => ({ full: slash + c + " ", label: c }));
    }
    const cmd = parts[0].replace(/^\//, "");
    const before = parts.slice(0, -1).join(" ") + " ";
    if (PATH_COMMANDS.has(cmd)) {
        const dirPart = last.slice(0, last.lastIndexOf("/") + 1);
        const dir = lookup(resolve(cwd, dirPart));
        if (!isDir(dir)) return [];
        return sorted(dir)
            .filter((n) => n.startsWith(last.slice(dirPart.length)) && (cmd !== "cd" || isDir(dir[n])))
            .map((n) => {
                const label = n + (isDir(dir[n]) ? "/" : "");
                return { full: before + dirPart + label + (isDir(dir[n]) ? "" : " "), label };
            });
    }
    const pool =
        cmd === "project" ? Object.values(fs.projects as Dir).flatMap((d) => Object.keys(d as Dir).map((f) => f.replace(/\.md$/, "")))
        : cmd === "skills" ? ["--sphere", ...Object.keys(fs.skills as Dir).map((f) => f.replace(/\.md$/, ""))]
        : cmd === "projects" ? Object.keys(fs.projects as Dir)
        : [];
    return pool.filter((p) => p.startsWith(last.toLowerCase())).map((p) => ({ full: before + p + " ", label: p }));
}
