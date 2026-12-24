import { client } from "../../../../tina/__generated__/client";
import Link from "next/link";
import type { Metadata } from "next";
import { baseMetadata } from "@/app/shared-metadata";
import { createExcerpt, extractTextFromRichText, formatDate, isPublished } from "@/lib/blog";
import { LanguageSwitch } from "@/components/language-switch";
import { SiteHeader } from "@/components/site-header";

const DESCRIPTION = "Articles on OpenCode, AI coding agents, PHP, Symfony and Sylius by Valentin Silvestre.";

export const metadata: Metadata = {
  ...baseMetadata,
  title: "Blog",
  description: DESCRIPTION,
  openGraph: {
    ...baseMetadata.openGraph,
    locale: "en_US",
    title: "Blog | Valentin Silvestre",
    description: DESCRIPTION,
    url: "/en/blog",
  },
  alternates: {
    canonical: "/en/blog",
    languages: { fr: "/blog", en: "/en/blog" },
  },
};

export default async function Page() {
  const { data } = await client.queries.postEnConnection();

  const posts = (data.postEnConnection?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is NonNullable<typeof node> => Boolean(node) && isPublished(node?.date))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <>
      <SiteHeader current="blog" blogHref="/en/blog" />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-baseline justify-between gap-4 mb-8">
          <h1 className="text-4xl font-bold text-beige">Blog Posts</h1>
          <LanguageSwitch lang="en" alternateHref="/blog" />
        </div>

        <p className="text-beige mb-8">
          These posts are translated from French. More posts, in French only, are on the{" "}
          <Link href="/blog" hrefLang="fr" className="underline hover:text-dark-blue">
            French blog
          </Link>
          .
        </p>

        {posts.length > 0 ? (
          <div className="space-y-8">
            {posts.map((post) => {
              const excerpt = createExcerpt(extractTextFromRichText(post.body), 150);
              const href = `/en/blog/${post._sys.filename}`;

              return (
                <article
                  key={post.id}
                  className="bg-beige rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-200"
                >
                  <h2 className="text-2xl font-semibold text-dark-blue mb-3">
                    <Link href={href} className="hover:text-green-tree transition-colors duration-200">
                      {post.title}
                    </Link>
                  </h2>

                  <div className="text-sm text-gray-600 mb-3">
                    <span>Published: {formatDate(post.date)}</span>
                    {post.updatedAt && post.updatedAt !== post.date && (
                      <span className="ml-4">Updated: {formatDate(post.updatedAt)}</span>
                    )}
                  </div>

                  {excerpt && <p className="text-dark-blue mb-4 leading-relaxed">{excerpt}</p>}

                  <Link
                    href={href}
                    className="inline-flex items-center text-dark-blue hover:text-green-tree font-medium transition-colors duration-200"
                  >
                    Read more
                    <svg className="ml-1 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-beige text-lg">No English posts yet.</p>
          </div>
        )}
      </div>
    </>
  );
}
