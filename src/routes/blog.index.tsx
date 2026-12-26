import { createFileRoute, Link } from "@tanstack/react-router";
import { BlogShell } from "@/components/blog/BlogShell";
import { getPublishedPosts } from "@/lib/blog-posts";

const TITLE = "Blog MailCripty — Email cifrata, privacy e sicurezza dei dati";
const DESC =
  "Guide pratiche su email cifrata end-to-end, sicurezza delle informazioni aziendali, GDPR e protezione dei dati per professionisti e aziende. Made in UE.";
const URL = "https://mailcripty.com/blog";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Blog MailCripty",
          url: URL,
          blogPost: getPublishedPosts().map((p) => ({
            "@type": "BlogPosting",
            headline: p.title,
            datePublished: p.date,
            url: `${URL}/${p.slug}`,
          })),
        }),
      },
    ],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  return (
    <BlogShell>
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">Blog</p>
      <h1 className="mt-2 text-3xl font-semibold">Email cifrata, privacy e sicurezza dei dati</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{DESC}</p>
      <div className="mt-10 space-y-6">
        {getPublishedPosts().map((p) => (
          <Link
            key={p.slug}
            to="/blog/$slug"
            params={{ slug: p.slug }}
            className="panel block p-6 transition-colors hover:border-primary"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              {p.lang === "en" ? "English · " : ""}{p.dateLabel} · {p.readMinutes} {p.lang === "en" ? "min read" : "min di lettura"}
            </p>
            <h2 className="mt-2 text-xl font-semibold">{p.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.description}</p>
            <span className="mt-3 inline-block text-sm font-medium text-primary">{p.lang === "en" ? "Read the article →" : "Leggi l'articolo →"}</span>
          </Link>
        ))}
      </div>
    </BlogShell>
  );
}
