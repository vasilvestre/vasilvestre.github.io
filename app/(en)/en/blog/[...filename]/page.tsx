import PostEn from "./client-page";
import client from "../../../../../tina/__generated__/client";
import { baseMetadata } from "@/app/shared-metadata";
import { createExcerpt, extractTextFromRichText, isPublished } from "@/lib/blog";
import { hasPublishedFrenchPost } from "@/lib/blog-posts";
import type { Metadata } from "next";

type PostWithImage = {
  title: string;
  date: string;
  updatedAt?: string | null;
  body?: any;
  featuredImage?: string | null;
};

export async function generateStaticParams() {
  const pages = await client.queries.postEnConnection();
  const paths = pages.data?.postEnConnection?.edges
    ?.filter((edge) => isPublished(edge?.node?.date))
    .map((edge) => ({
      filename: edge?.node?._sys.breadcrumbs,
    }));

  return paths || [];
}

async function load(filename: string[]) {
  const data = await client.queries.postEn({ relativePath: `${filename.join("/")}.md` });
  const post = data.data.postEn as PostWithImage;
  const excerpt = createExcerpt(extractTextFromRichText(post.body));
  return { data, post, excerpt };
}

export async function generateMetadata({ params }: { params: Promise<{ filename: string[] }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const filename = resolvedParams.filename.join("/");
  const { post, excerpt } = await load(resolvedParams.filename);
  const hasFrench = await hasPublishedFrenchPost(filename);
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
        languages: { fr: `/blog/${filename}`, en: `/en/blog/${filename}` },
      }),
    },
  };
}

export default async function PostEnPage({ params }: { params: Promise<{ filename: string[] }> }) {
  const resolvedParams = await params;
  const filename = resolvedParams.filename.join("/");
  const { data, post, excerpt } = await load(resolvedParams.filename);
  const hasFrench = await hasPublishedFrenchPost(filename);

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
      <PostEn {...data} alternateHref={hasFrench ? `/blog/${filename}` : undefined}></PostEn>
    </>
  );
}
