import type { Metadata } from "next";
import { baseMetadata } from "@/app/shared-metadata";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  ...baseMetadata,
  title: "Projects",
  description:
    "Open source projects by Valentin Silvestre: OpenCode plugins and agent tooling, Jellyfin transcoding, Home Assistant apps and more.",
  openGraph: {
    ...baseMetadata.openGraph,
    title: "Projects | Valentin Silvestre",
    description:
      "Open source projects by Valentin Silvestre: OpenCode plugins and agent tooling, Jellyfin transcoding, Home Assistant apps and more.",
    url: "/projects",
  },
  alternates: {
    canonical: "/projects",
  },
};

const projects = [
  {
    name: "not-oh-my-opencode",
    url: "https://vasilvestre.dev/not-oh-my-opencode/#install",
    stack: "TypeScript, Python",
    description:
      "An OpenCode v2 harness built from small bricks: 15 plugins, 12 agents, 7 commands and 9 agent skills. Each plugin ships alone on npm.",
  },
  {
    name: "opencode-agents",
    url: "https://github.com/vasilvestre/opencode-agents",
    stack: "JavaScript",
    description:
      "OpenCode v2 plugin that registers the not-oh-my-opencode agents and slash commands as one standalone npm package, without the harness.",
  },
  {
    name: "opencode-dots",
    url: "https://vasilvestre.dev/opencode-dots/",
    stack: "Go, Shell",
    description:
      "A control plane that keeps your repositories maintained by AI agents, and keeps the agents on a short leash. It watches GitHub and runs fixed awf workflows: review pull requests, answer review comments, fix issues and failing checks.",
  },
  {
    name: "opencode-lsp",
    url: "https://github.com/vasilvestre/opencode-lsp",
    stack: "TypeScript",
    description:
      "OpenCode plugin with PHP, Twig, TypeScript, Python, Rust and Go diagnostics, plus PHP definition, references and hover, from real language servers.",
  },
  {
    name: "Work OS",
    url: "https://vasilvestre.dev/bloodwork/",
    stack: "Blood",
    description:
      "A tiny isometric office for your coding agents. Every OpenCode or Claude Code session sits at its project's desk, and walks over when it needs an answer. Linux desktop app, with a demo in the browser.",
  },
  {
    name: "rrffmpeg",
    url: "https://vasilvestre.dev/rrffmpeg/",
    stack: "Rust",
    description: "Drop-in ffmpeg and ffprobe replacement for Jellyfin. It sends transcodes to a GPU worker over SSH.",
  },
  {
    name: "ha-home-energy-report",
    url: "https://github.com/vasilvestre/ha-home-energy-report",
    stack: "Python",
    description:
      "Monthly energy report for Home Assistant. Adds a sidebar panel, a per-device breakdown and a PDF export.",
  },
  {
    name: "haos-addons",
    url: "https://github.com/vasilvestre/haos-addons",
    stack: "Shell",
    description:
      "Home Assistant OS apps, installed from the app store by URL. Holds PMSS Fleet Manager, one dashboard for a fleet of seedboxes.",
  },
];

export default function ProjectsPage() {
  return (
    <>
      <SiteHeader current="projects" />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-beige mb-8">Projects</h1>

        <div className="space-y-8">
          {projects.map((project) => (
            <article key={project.name} className="bg-beige rounded-lg shadow-md p-6">
              <h2 className="text-2xl font-semibold text-dark-blue mb-2">
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener"
                  className="hover:text-green-tree transition-colors duration-200"
                >
                  {project.name}
                </a>
              </h2>
              <p className="text-sm text-gray-600 mb-3">{project.stack}</p>
              <p className="text-dark-blue leading-relaxed">{project.description}</p>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
