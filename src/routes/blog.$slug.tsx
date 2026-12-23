import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { BlogShell } from "@/components/blog/BlogShell";
import { Button } from "@/components/ui/button";
import { getPost, type BlogBlock } from "@/lib/blog-posts";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug);
    if (!post) throw notFound();
    return post;
  },
  head: ({ loaderData: p, params }) => {
    if (!p) return { meta: [{ title: "Articolo non trovato — MailCripty" }, { name: "robots", content: "noindex" }] };
    const url = `https://mailcripty.com/blog/${params.slug}`;
    const title = `${p.title} — MailCripty`;
    const en = p.lang === "en";
    const alt = p.alternate ? `https://mailcripty.com/blog/${p.alternate}` : null;
    return {
      meta: [
        { title },
        { name: "description", content: p.description },
        { property: "og:title", content: title },
        { property: "og:description", content: p.description },
        { property: "og:type", content: "article" },
        { property: "og:locale", content: en ? "en_US" : "it_IT" },
        { property: "og:url", content: url },
        { property: "article:published_time", content: p.date },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [
        { rel: "canonical", href: url },
        ...(alt
          ? [
              { rel: "alternate", hrefLang: en ? "en" : "it", href: url },
              { rel: "alternate", hrefLang: en ? "it" : "en", href: alt },
            ]
          : []),
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: p.title,
            description: p.description,
            datePublished: p.date,
            inLanguage: en ? "en-US" : "it-IT",
            mainEntityOfPage: url,
            author: p.author
              ? { "@type": "Person", name: p.author }
              : { "@type": "Organization", name: "MailCripty", url: "https://mailcripty.com" },
            publisher: { "@type": "Organization", name: "MailCripty", url: "https://mailcripty.com" },
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: p.faq.map((f) => ({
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
              { "@type": "ListItem", position: 1, name: "Home", item: "https://mailcripty.com/" },
              { "@type": "ListItem", position: 2, name: "Blog", item: "https://mailcripty.com/blog" },
              { "@type": "ListItem", position: 3, name: p.title, item: url },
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

function Block({ b }: { b: BlogBlock }) {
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
      <figure>
        <img src={b.src} alt={b.alt} loading="lazy" decoding="async" width={1536} height={1024} className="h-auto w-full rounded-lg" />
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

function BlogPostPage() {
  const p = Route.useLoaderData();
  const en = p.lang === "en";
  const t = en
    ? { guide: "Guide", read: "min read", summary: "Key takeaways", toc: "Table of contents", faq: "Frequently asked questions", more: "Learn more", code: "cryptographic code", gdpr: "GDPR compliance", pros: "MailCripty for professionals", ctaT: "Protect your company email", ctaD: "End-to-end encryption on your device, made in the EU. Start your 30-day free trial (500 MB); Pro follows unless you cancel.", signup: "Create your account", plans: "See plans", other: "Leggi in italiano" }
    : { guide: "Guida", read: "min di lettura", summary: "In sintesi", toc: "Indice", faq: "Domande frequenti", more: "Approfondisci", code: "codice crittografico", gdpr: "conformità GDPR", pros: "MailCripty per professionisti", ctaT: "Proteggi le email della tua azienda", ctaD: "Cifratura end-to-end sul dispositivo, Made in UE. Inizia la tua prova gratuita di 30 giorni (500 MB); poi parte Pro, salvo disdetta.", signup: "Crea l'account", plans: "Vedi i piani", other: "Read in English" };
  return (
    <BlogShell lang={en ? "en" : "it"}>
      <nav className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        <Link to="/blog" className="hover:text-foreground">Blog</Link> / {t.guide}
      </nav>
      <article>
        <h1 className="mt-3 text-3xl font-semibold leading-tight">{p.title}</h1>
        <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          <time dateTime={p.date}>{p.dateLabel}</time> · {p.readMinutes} {t.read}{p.author ? ` · ${p.author}` : ""}
        </p>
        {p.alternate && (
          <Link to="/blog/$slug" params={{ slug: p.alternate }} hrefLang={en ? "it" : "en"} className="mt-2 inline-block text-sm text-primary underline">{t.other}</Link>
        )}
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">{p.description}</p>

        <section className="panel mt-8 p-6">
          <h2 className="text-lg font-semibold">{t.summary}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            {p.takeaways.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>

        <nav className="mt-8 text-sm" aria-label={t.toc}>
          <h2 className="font-semibold">{t.toc}</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-primary">
            {p.sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="hover:underline">{s.title}</a></li>)}
            <li><a href="#faq" className="hover:underline">{t.faq}</a></li>
          </ol>
        </nav>

        {p.sections.map((s) => (
          <section key={s.id} id={s.id} className="mt-10 scroll-mt-6">
            <h2 className="text-2xl font-semibold">{s.title}</h2>
            <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
              {s.blocks.map((b, i) => <Block key={i} b={b} />)}
            </div>
          </section>
        ))}

        <section id="faq" className="mt-12 scroll-mt-6">
          <h2 className="text-2xl font-semibold">{t.faq}</h2>
          <div className="mt-4 space-y-5">
            {p.faq.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold">{f.q}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="panel mt-12 p-6">
          <h2 className="text-lg font-semibold">{p.checklist.title}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            {p.checklist.items.map((i) => <li key={i}>{i}</li>)}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            {t.more}: <Link to="/codice" className="text-primary underline">{t.code}</Link>,{" "}
            <Link to="/gdpr" className="text-primary underline">{t.gdpr}</Link>,{" "}
            <Link to="/professionisti" className="text-primary underline">{t.pros}</Link>.
          </p>
        </section>

        <section className="mt-10 rounded-xl border border-primary/40 bg-primary/10 p-6 text-center">
          <h2 className="text-xl font-semibold">{t.ctaT}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {t.ctaD}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Button asChild><Link to="/">{t.signup}</Link></Button>
            <Button asChild variant="outline"><Link to="/piani">{t.plans}</Link></Button>
          </div>
        </section>
      </article>
    </BlogShell>
  );
}
