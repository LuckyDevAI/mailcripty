import { createFileRoute, Link } from "@tanstack/react-router";
import { BlogShell } from "@/components/blog/BlogShell";
import { blogChrome } from "@/lib/blog/chrome";
import { articleGroup, getArticleVersions, getPublishedArticles } from "@/lib/blog-posts";
import { blogLangDir, blogLanguage, toBlogLang } from "@/lib/blog-languages";
import { blogIndexChrome } from "@/lib/blog/index-chrome";
import { blogPublicationDate } from "@/lib/blog/publication-date";
import { useI18n } from "@/lib/i18n";

const TITLE = "MailCripty Blog — Encrypted email, privacy and data security";
const DESC =
  "Practical guides on end-to-end encrypted email, corporate information security, GDPR and data protection for professionals and companies. Made in UE.";
const URL = "https://mailcripty.com/blog";

export const Route = createFileRoute("/blog/")({
  validateSearch: (search: Record<string, unknown>): { lang?: string } =>
    typeof search["lang"] === "string" && blogLanguage(search["lang"])
      ? { lang: search["lang"] } : {},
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
  const { lang: siteLang } = useI18n();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const lang = toBlogLang(search.lang ?? siteLang);
  const t = blogChrome(lang);
  const copy = blogIndexChrome(lang);
  const articles = getPublishedArticles(new Date(), lang);
  return (
    <BlogShell lang={lang} dir={blogLangDir(lang)} onLanguageChange={(next) => void navigate({ search: { lang: toBlogLang(next) } })}>
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">Blog</p>
      <h1 className="mt-2 text-3xl font-semibold">{copy.title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{copy.description}</p>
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
                <time dateTime={a.date}>{blogPublicationDate(a)}</time> · {a.readMinutes} {t.read} · {languages} {t.languages}
              </p>
              <h2 className="mt-2 text-xl font-semibold">{a.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.description}</p>
              <span className="mt-3 inline-block text-sm font-medium text-primary">{copy.readArticle} →</span>
            </Link>
          );
        })}
      </div>
    </BlogShell>
  );
}
