export const dynamic = "force-static";

import { MetadataRoute } from "next";
import { client } from "../tina/__generated__/client";
import { isPublished } from "@/lib/blog";
import { publishedEnglishFilenames } from "@/lib/blog-posts";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://vasilvestre.dev";

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/projects`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  // Dynamic blog posts
  const posts = await client.queries.postConnection();
  const blogPages: MetadataRoute.Sitemap =
    posts.data?.postConnection?.edges
      ?.filter((post: any) => isPublished(post?.node?.date))
      .map((post: any) => ({
        url: `${baseUrl}/blog/${post?.node?._sys.filename}`,
        lastModified: post?.node?.updatedAt ? new Date(post.node.updatedAt) : new Date(post?.node?.date || new Date()),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      })) || [];

  const englishPages: MetadataRoute.Sitemap = Array.from(await publishedEnglishFilenames()).map((filename) => ({
    url: `${baseUrl}/en/blog/${filename}`,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticPages, ...blogPages, ...englishPages];
}
