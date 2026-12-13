import { client } from "../../tina/__generated__/client";

export const dynamic = "force-static";

const BASE_URL = "https://vasilvestre.github.io";

export async function GET() {
  const { data } = await client.queries.postConnection();

  const posts = (data.postConnection?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((post): post is NonNullable<typeof post> => Boolean(post))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const postLines = posts.map(
    (post) => `- [${post.title}](${BASE_URL}/blog/${post._sys.filename}): ${post.date.slice(0, 10)}`
  );

  const content = `# Valentin Silvestre

> Développeur Symfony & Sylius basé en France, spécialisé en e-commerce (B2B/B2C), open source et conférences.

Site personnel de Valentin Silvestre, développeur Symfony & Sylius chez Akawaka (Lille, France).

## Pages principales

- [Accueil](${BASE_URL}/): présentation, technologies (PHP, Symfony, Sylius), conférences, contact.
- [Blog](${BASE_URL}/blog): articles en français sur le développement web, PHP, Symfony, Sylius et les outils IA.
- [Mentions légales](${BASE_URL}/legal): crédits, copyright, politique de confidentialité.

## Articles

${postLines.join("\n")}

## Conférences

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
