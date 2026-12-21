"use client";
import { useTina } from "tinacms/dist/react";
import { PostEnQuery } from "../../../../../tina/__generated__/types";
import { ContentBlock } from "@/components/blocks/ContentBlock";
import { LanguageSwitch } from "@/components/language-switch";
import Link from "next/link";

interface ClientPageProps {
  query: string;
  variables: {
    relativePath: string;
  };
  data: PostEnQuery;
  alternateHref?: string;
}

export default function PostEn(props: ClientPageProps) {
  // data passes though in production mode and data is updated to the sidebar data in edit-mode
  const { data } = useTina({
    query: props.query,
    variables: props.variables,
    data: props.data,
  });
  return (
    <>
      <nav className="m-8 flex items-center justify-between gap-4">
        <Link
          href="/en/blog"
          className="text-3xl leading-8 font-extrabold tracking-tight text-beige hover:text-dark-blue transition-colors duration-200 sm:text-4xl"
        >
          ← Blog
        </Link>
        <div className="flex items-center gap-6">
          <LanguageSwitch lang="en" alternateHref={props.alternateHref} />
          <Link href="/" className="text-beige hover:text-dark-blue font-medium transition-colors duration-200">
            Back to the site
          </Link>
        </div>
      </nav>

      <div className="text-center">
        <h1 className="text-2xl mb-6 leading-7 font-bold tracking-tight text-gray-900 sm:text-3xl">
          {data.postEn.title}
        </h1>
      </div>
      <ContentBlock content={data.postEn.body}></ContentBlock>
    </>
  );
}
