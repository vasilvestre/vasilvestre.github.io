// Blog pages share these so excerpts and dates stay identical everywhere.

const BLOCK_NODES = ["p", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "code_block"];

export function extractTextFromRichText(richText: any): string {
  if (!richText || !Array.isArray(richText.children)) return "";

  const textParts: string[] = [];

  function traverse(node: any) {
    if (typeof node === "string") {
      textParts.push(node);
    } else if (node && typeof node === "object") {
      if (node.text) {
        textParts.push(node.text);
      }
      if (Array.isArray(node.children)) {
        node.children.forEach(traverse);
        // Keep words from adjacent blocks apart, otherwise headings glue to paragraphs.
        if (BLOCK_NODES.includes(node.type)) {
          textParts.push(" ");
        }
      }
    }
  }

  richText.children.forEach(traverse);

  return textParts.join("").replace(/\s+/g, " ").trim();
}

export function createExcerpt(text: string, maxLength: number = 155): string {
  if (text.length <= maxLength) return text;

  const truncated = text.substring(0, maxLength);
  const lastSpace = truncated.lastIndexOf(" ");

  return lastSpace > 0 ? truncated.substring(0, lastSpace) + "..." : truncated + "...";
}

export function formatDate(dateString: string, locale: string = "en-US"): string {
  return new Date(dateString).toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// A post dated in the future stays out of the build until a later deploy, so
// a series can be merged at once and released day by day by the scheduled build.
export function isPublished(date: string | null | undefined, now: Date = new Date()): boolean {
  if (!date) return true;
  return new Date(date).getTime() <= now.getTime();
}
