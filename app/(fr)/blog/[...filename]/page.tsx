import Post from "./client-page";
import client from "../../../../tina/__generated__/client";
import { baseMetadata } from "@/app/shared-metadata";
import { createExcerpt, extractTextFromRichText, isPublished } from "@/lib/blog";
import { publishedEnglishFilenames } from "@/lib/blog-posts";
import type { Metadata } from "next";

// Extended post type to include featuredImage (added to TinaCMS schema)
// Types will be fully generated after running `tinacms build`
type PostWithImage = {
  title: string;
  date: string;
  updatedAt?: string | null;
  body?: any;
  featuredImage?: string | null;
};

export async function generateStaticParams() {
  const pages = await client.queries.postConnection();
  const paths = pages.data?.postConnection?.edges
    ?.filter((edge: any) => isPublished(edge?.node?.date))
    .map((edge: any) => ({
      filename: edge?.node?._sys.breadcrumbs,
    }));

  return paths || [];
}

export async function generateMetadata({ params }: { params: Promise<{ filename: string[] }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const filename = resolvedParams.filename.join("/");
  const data = await client.queries.post({
    relativePath: `${resolvedParams.filename}.md`,
  });

  const post = data.data.post as PostWithImage;
  const bodyText = extractTextFromRichText(post.body);
  const excerpt = createExcerpt(bodyText);
  const hasEnglish = (await publishedEnglishFilenames()).has(filename);

  // Build OpenGraph image - use featured image if exists, otherwise default portrait
  const ogImage = post.featuredImage || "/assets/images/portrait-valentin.webp";

  return {
    ...baseMetadata,
    title: post.title,
    description: excerpt,
    openGraph: {
      ...baseMetadata.openGraph,
      title: post.title,
      description: excerpt,
      type: "article",
      url: `https://vasilvestre.dev/blog/${filename}`,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      ...baseMetadata.twitter,
      card: "summary_large_image",
      title: post.title,
      description: excerpt,
      images: [ogImage],
    },
    alternates: {
      canonical: `/blog/${filename}`,
      ...(hasEnglish && {
        languages: { fr: `/blog/${filename}`, en: `/en/blog/${filename}` },
      }),
    },
  };
}

export default async function PostPage({ params }: { params: Promise<{ filename: string[] }> }) {
  const resolvedParams = await params;
  const filename = resolvedParams.filename.join("/");
  const data = await client.queries.post({
    relativePath: `${resolvedParams.filename}.md`,
  });

  const post = data.data.post as PostWithImage;
  const bodyText = extractTextFromRichText(post.body);
  const excerpt = createExcerpt(bodyText);
  const hasEnglish = (await publishedEnglishFilenames()).has(filename);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: excerpt,
    inLanguage: "fr",
    datePublished: post.date,
    dateModified: post.updatedAt || post.date,
    ...(post.featuredImage && { image: post.featuredImage }),
    author: {
      "@type": "Person",
      name: "Valentin Silvestre",
      url: "https://vasilvestre.dev/",
    },
    publisher: {
      "@type": "Person",
      name: "Valentin Silvestre",
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Accueil",
        item: "https://vasilvestre.dev/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: "https://vasilvestre.dev/blog",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: `https://vasilvestre.dev/blog/${filename}`,
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <Post {...data} alternateHref={hasEnglish ? `/en/blog/${filename}` : undefined}></Post>
    </>
  );
}
