import { client } from "../../tina/__generated__/client";
import { isPublished } from "@/lib/blog";

export const dynamic = "force-static";

const BASE_URL = "https://vasilvestre.dev";

export async function GET() {
  const { data } = await client.queries.postConnection();

  const posts = (data.postConnection?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((post): post is NonNullable<typeof post> => Boolean(post) && isPublished(post?.date))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const english = await client.queries.postEnConnection();
  const englishLines = (english.data.postEnConnection?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((post): post is NonNullable<typeof post> => Boolean(post) && isPublished(post?.date))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .map((post) => `- [${post.title}](${BASE_URL}/en/blog/${post._sys.filename}): ${post.date.slice(0, 10)}`);

  const postLines = posts.map(
    (post) => `- [${post.title}](${BASE_URL}/blog/${post._sys.filename}): ${post.date.slice(0, 10)}`,
  );

  const content = `# Valentin Silvestre

> Lead developer PHP chez Akawaka (Lille, France), Sylius key contributor. Construit des plugins et outils pour OpenCode, l'agent de code open source.

Site personnel de Valentin Silvestre : OpenCode, Symfony, Sylius, e-commerce (B2B/B2C), open source et conférences.

## Pages principales

- [Accueil](${BASE_URL}/): présentation, travail autour d'OpenCode, technologies (PHP, Symfony, Sylius), conférences, contact.
- [Projets](${BASE_URL}/projects): not-oh-my-opencode, opencode-agents, opencode-dots, opencode-lsp et autres projets open source.
- [Blog](${BASE_URL}/blog): articles en français sur le développement web, PHP, Symfony, Sylius et les outils IA.
- [Mentions légales](${BASE_URL}/legal): crédits, copyright, politique de confidentialité.

## Articles

${postLines.join("\n")}
${englishLines.length > 0 ? `\n## Articles in English\n\n${englishLines.join("\n")}\n` : ""}
## Conférences

- [AI Agentic steals my job and I like it](${BASE_URL}/opencode-slides/) - PHP Meetup, octobre 2025.
- [The State of PHP Profilers in 2024](${BASE_URL}/profiler-slides/1) - AFUP Day Lille, mai 2024.
- [Creating Expressive Fixtures with Foundry](${BASE_URL}/foundry-slides/1) - Lille Symfony Meetup, juin 2023.
- [How to properly extend Sylius API at 1.12](${BASE_URL}/extending-sylius-1.12-09-22/1) - Lille Tech Meetup, septembre 2022.

## Profils

- [GitHub](https://github.com/vasilvestre/)
- [LinkedIn](https://www.linkedin.com/in/valentin-silvestre-dev/)
- [BlueSky](https://bsky.app/profile/vasilvestre.bsky.social)
- [CV (JSON Resume)](https://registry.jsonresume.org/vasilvestre)
`;

  return new Response(content, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
