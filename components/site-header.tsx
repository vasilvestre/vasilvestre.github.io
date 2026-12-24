import Link from "next/link";
import hat from "../public/assets/images/bob.svg";

type Props = { current?: "projects" | "blog"; blogHref?: "/blog" | "/en/blog" };

// Same height, width and order as the header of the product pages
// (not-oh-my-opencode, opencode-dots, rrffmpeg), so nothing moves between them.
export function SiteHeader({ current, blogHref = "/blog" }: Props) {
  const link = "underline-offset-[.35em] decoration-2 hover:underline aria-[current]:underline";

  return (
    <header className="sticky top-0 z-50 bg-green-tree text-beige">
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="mr-auto flex items-center gap-[11px] font-bold whitespace-nowrap">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG has nothing to optimize */}
          <img src={hat.src} alt="" width={36} height={36} />
          Valentin Silvestre
        </Link>
        <nav aria-label="Site" className="flex items-center gap-4 text-[15px]">
          <Link href="/projects" className={link} aria-current={current === "projects" ? "true" : undefined}>
            Projects
          </Link>
          <Link href={blogHref} className={link} aria-current={current === "blog" ? "true" : undefined}>
            Blog
          </Link>
          <a href="https://github.com/vasilvestre" className={`${link} hidden sm:inline`}>
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}
