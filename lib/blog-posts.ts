import client from "../tina/__generated__/client";
import { isPublished } from "./blog";

// Filenames of the English translations already published. A French page
// links to its translation, and announces it to search engines, only when the
// filename is in this set.
export async function publishedEnglishFilenames(): Promise<Set<string>> {
  const { data } = await client.queries.postEnConnection();
  const names = (data.postEnConnection?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is NonNullable<typeof node> => Boolean(node) && isPublished(node?.date))
    .map((node) => node._sys.filename);
  return new Set(names);
}

// French posts are always the source, so the reverse check reads one file.
export async function hasPublishedFrenchPost(filename: string): Promise<boolean> {
  try {
    const { data } = await client.queries.post({ relativePath: `${filename}.md` });
    return isPublished(data.post.date);
  } catch {
    return false;
  }
}
