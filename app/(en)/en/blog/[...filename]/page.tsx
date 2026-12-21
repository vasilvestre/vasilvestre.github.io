import PostEn from "./client-page";
import client from "../../../../../tina/__generated__/client";
import { baseMetadata } from "@/app/shared-metadata";
import { createExcerpt, extractTextFromRichText } from "@/lib/blog";
import { hasPublishedFrenchPost, publishedTranslations } from "@/lib/blog-posts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

type PostWithImage = {
  title: string;
  date: string;
  updatedAt?: string | null;
  translationOf: string;
  body?: any;
  featuredImage?: string | null;
};

// Every English post, plus the French filename of each one when it differs:
// English posts were first served under the French filename, and those links
// must keep working.
export async function generateStaticParams() {
  const translations = await publishedTranslations();
  const english = translations.map(({ en }) => ({ filename: [en] }));
  const legacy = translations.filter(({ fr, en }) => fr !== en).map(({ fr }) => ({ filename: [fr] }));
  return [...english, ...legacy];
}

// The English filename this URL now lives at, when it is an old French-named URL.
async function movedTo(filename: string): Promise<string | undefined> {
  const translations = await publishedTranslations();
  if (translations.some(({ en }) => en === filename)) return undefined;
  return translations.find(({ fr }) => fr === filename)?.en;
}

async function load(filename: string) {
  const data = await client.queries.postEn({ relativePath: `${filename}.md` });
  const post = data.data.postEn as PostWithImage;
  const excerpt = createExcerpt(extractTextFromRichText(post.body));
  return { data, post, excerpt };
}

export async function generateMetadata({ params }: { params: Promise<{ filename: string[] }> }): Promise<Metadata> {
  const filename = (await params).filename.join("/");
  const moved = await movedTo(filename);
  if (moved) {
    return { robots: { index: false }, alternates: { canonical: `/en/blog/${moved}` } };
  }

  const { post, excerpt } = await load(filename);
  const hasFrench = await hasPublishedFrenchPost(post.translationOf);
  const ogImage = post.featuredImage || "/assets/images/portrait-valentin.webp";

  return {
    ...baseMetadata,
    title: post.title,
    description: excerpt,
    openGraph: {
      ...baseMetadata.openGraph,
      locale: "en_US",
      title: post.title,
      description: excerpt,
      type: "article",
      url: `https://vasilvestre.dev/en/blog/${filename}`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      ...baseMetadata.twitter,
      card: "summary_large_image",
      title: post.title,
      description: excerpt,
      images: [ogImage],
    },
    alternates: {
      canonical: `/en/blog/${filename}`,
      ...(hasFrench && {
        languages: { fr: `/blog/${post.translationOf}`, en: `/en/blog/${filename}` },
      }),
    },
  };
}

export default async function PostEnPage({ params }: { params: Promise<{ filename: string[] }> }) {
  const filename = (await params).filename.join("/");
  const moved = await movedTo(filename);
  if (moved) redirect(`/en/blog/${moved}`);

  const { data, post, excerpt } = await load(filename);
  const hasFrench = await hasPublishedFrenchPost(post.translationOf);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: excerpt,
    inLanguage: "en",
    datePublished: post.date,
    dateModified: post.updatedAt || post.date,
    ...(post.featuredImage && { image: post.featuredImage }),
    author: { "@type": "Person", name: "Valentin Silvestre", url: "https://vasilvestre.dev/" },
    publisher: { "@type": "Person", name: "Valentin Silvestre" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PostEn {...data} alternateHref={hasFrench ? `/blog/${post.translationOf}` : undefined}></PostEn>
    </>
  );
}
