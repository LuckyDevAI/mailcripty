import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { BlogShell } from "@/components/blog/BlogShell";
import { Button } from "@/components/ui/button";
import { blogChrome } from "@/lib/blog/chrome";
import { loadPost } from "@/lib/blog/post-body";
import { blogPublicationDate } from "@/lib/blog/publication-date";
import { blogLangDir, blogLanguage, toBlogLang, toSiteLang } from "@/lib/blog-languages";
import { articleGroup, getArticleVersions, type BlogBlock, type BlogPostMeta } from "@/lib/blog-posts";
import { useI18n } from "@/lib/i18n";

const SITE = "https://mailcripty.com";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const post = await loadPost(params.slug);
    if (!post) throw notFound();
    return { post, versions: getArticleVersions(articleGroup(post)) };
  },
  head: ({ loaderData: data, params }) => {
    if (!data) return { meta: [{ title: "Articolo non trovato — MailCripty" }, { name: "robots", content: "noindex" }] };
    const { post, versions } = data;
    const url = `${SITE}/blog/${params.slug}`;
    const title = `${post.title} — MailCripty`;
    const english = versions.find((v) => v.lang === "en");
    return {
      meta: [
        { title },
        { name: "description", content: post.description },
        { property: "og:title", content: title },
        { property: "og:description", content: post.description },
        { property: "og:type", content: "article" },
        { property: "og:locale", content: post.lang.replace("-", "_") },
        { property: "og:url", content: url },
        { property: "article:published_time", content: post.date },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [
        { rel: "canonical", href: url },
        ...versions.map((v) => ({
          rel: "alternate",
          hrefLang: blogLanguage(v.lang)?.hreflang ?? v.lang,
          href: `${SITE}/blog/${v.slug}`,
        })),
        ...(english ? [{ rel: "alternate", hrefLang: "x-default", href: `${SITE}/blog/${english.slug}` }] : []),
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description: post.description,
            datePublished: post.date,
            inLanguage: post.lang,
            mainEntityOfPage: url,
            author: post.author
              ? { "@type": "Person", name: post.author }
              : { "@type": "Organization", name: "MailCripty", url: SITE },
            publisher: { "@type": "Organization", name: "MailCripty", url: SITE },
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: post.faq.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
              { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
              { "@type": "ListItem", position: 3, name: post.title, item: url },
            ],
          }),
        },
      ],
    };
  },
  notFoundComponent: () => (
    <BlogShell>
      <h1 className="text-2xl font-semibold">Articolo non trovato</h1>
      <Link to="/blog" className="mt-4 inline-block text-primary underline">Torna al blog</Link>
    </BlogShell>
  ),
  component: BlogPostPage,
});

function Block({ b, priority = false }: { b: BlogBlock; priority?: boolean }) {
  if (b.type === "p") return <p>{b.text}</p>;
  if (b.type === "articles")
    return (
      <ul className="list-disc space-y-2 pl-5">
        {b.items.map((item) => (
          <li key={item.slug}>
            <Link to="/blog/$slug" params={{ slug: item.slug }} className="text-primary underline">{item.text}</Link>
          </li>
        ))}
      </ul>
    );
  if (b.type === "image")
    return (
      <figure className={b.portrait ? "mx-auto max-w-[360px]" : undefined}>
        <img src={b.src} alt={b.alt} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" width={b.width ?? 1536} height={b.height ?? 1024} className="h-auto w-full rounded-lg" />
      </figure>
    );
  if (b.type === "ul")
    return (
      <ul className="list-disc space-y-1 pl-5">
        {b.items.map((i) => <li key={i}>{i}</li>)}
      </ul>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr>{b.head.map((h) => <th key={h} className="border-b border-border p-2 font-semibold text-foreground">{h}</th>)}</tr>
        </thead>
        <tbody>
          {b.rows.map((r) => (
            <tr key={r[0]}>{r.map((c, i) => <td key={i} className="border-b border-border p-2 align-top">{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LanguagePicker({ versions, current }: { versions: BlogPostMeta[]; current: string }) {
  const navigate = useNavigate();
  const { setLang } = useI18n();
  const currentLang = versions.find((v) => v.slug === current)?.lang ?? "en";
  return (
    <label className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <span className="font-mono text-[11px] uppercase tracking-[0.14em]">{blogChrome(currentLang).language}</span>
      <select
        value={current}
        onChange={(event) => {
          const version = versions.find((v) => v.slug === event.target.value);
          if (!version) return;
          setLang(toSiteLang(version.lang));
          void navigate({ to: "/blog/$slug", params: { slug: version.slug } });
        }}
        className="rounded-md border border-border bg-background px-2 py-1 text-sm text-foreground"
      >
        {versions.map((v) => (
          <option key={v.slug} value={v.slug}>
            {blogLanguage(v.lang)?.label ?? v.lang}
          </option>
        ))}
      </select>
    </label>
  );
}

function BlogPostPage() {
  const { post, versions } = Route.useLoaderData();
  const navigate = useNavigate();
  const { setLang } = useI18n();
  useEffect(() => { setLang(toSiteLang(post.lang)); }, [post.lang, setLang]);
  const t = blogChrome(post.lang);
  return (
    <BlogShell lang={post.lang} dir={blogLangDir(post.lang)} onLanguageChange={(lang) => {
      const version = versions.find((v) => v.lang === toBlogLang(lang));
      if (version) void navigate({ to: "/blog/$slug", params: { slug: version.slug } });
    }}>
      <nav className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        <Link to="/blog" search={{ lang: post.lang }} className="hover:text-foreground">Blog</Link> / {t.guide}
      </nav>
      <article>
        <h1 className="mt-3 text-3xl font-semibold leading-tight">{post.title}</h1>
        <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          <time dateTime={post.date}>{blogPublicationDate(post)}</time> · {post.readMinutes} {t.read}{post.author ? ` · ${post.author}` : ""}
        </p>
        {versions.length > 1 && <LanguagePicker versions={versions} current={post.slug} />}
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">{post.description}</p>

        <section className="panel mt-8 p-6">
          <h2 className="text-lg font-semibold">{t.summary}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            {post.takeaways.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>

        <nav className="mt-8 text-sm" aria-label={t.toc}>
          <h2 className="font-semibold">{t.toc}</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-primary">
            {post.sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="hover:underline">{s.title}</a></li>)}
            <li><a href="#faq" className="hover:underline">{t.faq}</a></li>
          </ol>
        </nav>

        {post.sections.map((s) => (
          <section key={s.id} id={s.id} className="mt-10 scroll-mt-6">
            <h2 className="text-2xl font-semibold">{s.title}</h2>
            <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
              {s.blocks.map((b, i) => <Block key={i} b={b} priority={s.id === "story-1" && b.type === "image"} />)}
            </div>
          </section>
        ))}

        <section id="faq" className="mt-12 scroll-mt-6">
          <h2 className="text-2xl font-semibold">{t.faq}</h2>
          <div className="mt-4 space-y-5">
            {post.faq.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold">{f.q}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="panel mt-12 p-6">
          <h2 className="text-lg font-semibold">{post.checklist.title}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            {post.checklist.items.map((i) => <li key={i}>{i}</li>)}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            {t.more}: <Link to="/codice" className="text-primary underline">{t.code}</Link>,{" "}
            <Link to="/gdpr" className="text-primary underline">{t.gdpr}</Link>,{" "}
            <Link to="/professionisti" className="text-primary underline">{t.pros}</Link>.
          </p>
        </section>

        <section className="mt-10 rounded-xl border border-primary/40 bg-primary/10 p-6 text-center">
          <h2 className="text-xl font-semibold">{t.ctaT}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t.ctaD}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Button asChild><Link to="/">{t.signup}</Link></Button>
            <Button asChild variant="outline"><Link to="/piani">{t.plans}</Link></Button>
          </div>
        </section>
      </article>
    </BlogShell>
  );
}
