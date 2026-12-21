import { defineConfig } from "tinacms";
import type { TinaField } from "tinacms";
const postFields: TinaField[] = [
  {
    type: "string",
    name: "title",
    label: "Title",
    isTitle: true,
    required: true,
  },
  {
    type: "image",
    name: "featuredImage",
    label: "Featured Image",
    required: false,
  },
  {
    type: "datetime",
    name: "date",
    label: "Publication Date",
    required: true,
  },
  {
    type: "datetime",
    name: "updatedAt",
    label: "Last Updated",
    required: false,
  },
  {
    type: "rich-text",
    name: "body",
    label: "Body",
    isBody: true,
  },
];

// Your hosting provider likely exposes this as an environment variable
const branch = process.env.GITHUB_BRANCH || process.env.VERCEL_GIT_COMMIT_REF || process.env.HEAD || "main";

export default defineConfig({
  branch,

  // Get this from tina.io
  clientId: process.env.NEXT_PUBLIC_TINA_CLIENT_ID,
  // Get this from tina.io
  token: process.env.TINA_TOKEN,

  build: {
    outputFolder: "admin",
    publicFolder: "public",
  },
  media: {
    tina: {
      mediaRoot: "assets/images/blog",
      publicFolder: "public",
    },
  },
  // See docs on content modeling for more info on how to setup new content models: https://tina.io/docs/schema/
  schema: {
    collections: [
      {
        name: "post",
        label: "Posts",
        path: "content/posts",
        fields: postFields,
        ui: {
          router: ({ document }) => `/blog/${document._sys.filename}`,
        },
      },
      {
        // English translations, each with its own English filename. The
        // translationOf field names the French post, so both pages find each
        // other and the URL of the English post reads in English.
        name: "postEn",
        label: "Posts (English)",
        path: "content/posts-en",
        fields: [
          postFields[0],
          {
            type: "string",
            name: "translationOf",
            label: "French post filename (without .md)",
            required: true,
          },
          ...postFields.slice(1),
        ],
        ui: {
          router: ({ document }) => `/en/blog/${document._sys.filename}`,
        },
      },
    ],
  },
});
