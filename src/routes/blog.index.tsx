import { createFileRoute, Link } from "@tanstack/react-router";
import { BlogShell } from "@/components/blog/BlogShell";
import { blogChrome } from "@/lib/blog/chrome";
import { articleGroup, getArticleVersions, getPublishedArticles } from "@/lib/blog-posts";

const TITLE = "MailCripty Blog — Encrypted email, privacy and data security";
const DESC =
  "Practical guides on end-to-end encrypted email, corporate information security, GDPR and data protection for professionals and companies. Made in UE.";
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
          name: "MailCripty Blog",
          url: URL,
          blogPost: getPublishedArticles().map((p) => ({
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
  const t = blogChrome("en");
  const articles = getPublishedArticles();
  return (
    <BlogShell lang="en">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">Blog</p>
      <h1 className="mt-2 text-3xl font-semibold">Encrypted email, privacy and data security</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{DESC}</p>
      <div className="mt-10 space-y-6">
        {articles.map((a) => {
          const languages = getArticleVersions(articleGroup(a)).length;
          return (
            <Link
              key={a.slug}
              to="/blog/$slug"
              params={{ slug: a.slug }}
              className="panel block p-6 transition-colors hover:border-primary"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                {a.dateLabel} · {a.readMinutes} {t.read} · {languages} {t.languages}
              </p>
              <h2 className="mt-2 text-xl font-semibold">{a.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.description}</p>
              <span className="mt-3 inline-block text-sm font-medium text-primary">Read the article →</span>
            </Link>
          );
        })}
      </div>
    </BlogShell>
  );
}
