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
    return {
      meta: [
        { title },
        { name: "description", content: p.description },
        { property: "og:title", content: title },
        { property: "og:description", content: p.description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "article:published_time", content: p.date },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: p.title,
            description: p.description,
            datePublished: p.date,
            inLanguage: "it-IT",
            mainEntityOfPage: url,
            author: { "@type": "Organization", name: "MailCripty", url: "https://mailcripty.com" },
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
  return (
    <BlogShell>
      <nav className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        <Link to="/blog" className="hover:text-foreground">Blog</Link> / Guida
      </nav>
      <article>
        <h1 className="mt-3 text-3xl font-semibold leading-tight">{p.title}</h1>
        <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          <time dateTime={p.date}>{p.dateLabel}</time> · {p.readMinutes} min di lettura
        </p>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">{p.description}</p>

        <section className="panel mt-8 p-6">
          <h2 className="text-lg font-semibold">In sintesi</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            {p.takeaways.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>

        <nav className="mt-8 text-sm" aria-label="Indice">
          <h2 className="font-semibold">Indice</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-primary">
            {p.sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="hover:underline">{s.title}</a></li>)}
            <li><a href="#faq" className="hover:underline">Domande frequenti</a></li>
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
          <h2 className="text-2xl font-semibold">Domande frequenti</h2>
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
            Approfondisci: <Link to="/codice" className="text-primary underline">codice crittografico</Link>,{" "}
            <Link to="/gdpr" className="text-primary underline">conformità GDPR</Link>,{" "}
            <Link to="/professionisti" className="text-primary underline">MailCripty per professionisti</Link>.
          </p>
        </section>

        <section className="mt-10 rounded-xl border border-primary/40 bg-primary/10 p-6 text-center">
          <h2 className="text-xl font-semibold">Proteggi le email della tua azienda</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Cifratura end-to-end sul dispositivo, Made in UE. 500 MB gratis per 3 mesi, senza carta di credito.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Button asChild><Link to="/">Crea l'account</Link></Button>
            <Button asChild variant="outline"><Link to="/piani">Vedi i piani</Link></Button>
          </div>
        </section>
      </article>
    </BlogShell>
  );
}
