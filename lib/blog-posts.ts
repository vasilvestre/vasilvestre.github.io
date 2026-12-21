import client from "../tina/__generated__/client";
import { isPublished } from "./blog";

export type Translation = { fr: string; en: string };

// Published English posts, each with the filename of the French post it
// translates. An English post has its own filename, so its URL reads in
// English; translationOf links the two.
export async function publishedTranslations(): Promise<Translation[]> {
  const { data } = await client.queries.postEnConnection();
  return (data.postEnConnection?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is NonNullable<typeof node> => Boolean(node) && isPublished(node?.date))
    .map((node) => ({ fr: node.translationOf, en: node._sys.filename }));
}

// The English filename that translates this French post, if one is published.
export async function englishFilenameOf(frenchFilename: string): Promise<string | undefined> {
  return (await publishedTranslations()).find((t) => t.fr === frenchFilename)?.en;
}

export async function hasPublishedFrenchPost(filename: string): Promise<boolean> {
  try {
    const { data } = await client.queries.post({ relativePath: `${filename}.md` });
    return isPublished(data.post.date);
  } catch {
    return false;
  }
}
