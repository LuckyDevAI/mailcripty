import { BLOG_POSTS, findPostMeta, isBlogPostPublished, type BlogPost } from "../blog-posts";

/**
 * I corpi tradotti restano file JSON caricati solo quando l'articolo viene
 * aperto: la pagina del blog non deve scaricare tutte le lingue.
 */
const TRANSLATION_FILES = import.meta.glob("./translations/*.json") as Record<
  string,
  () => Promise<{ default: BlogPost }>
>;

export async function loadPost(slug: string, now = new Date()): Promise<BlogPost | undefined> {
  const meta = findPostMeta(slug);
  if (!meta || !isBlogPostPublished(meta, now)) return undefined;

  const staticPost = BLOG_POSTS.find((post) => post.slug === slug);
  if (staticPost) return staticPost;

  const entry = Object.entries(TRANSLATION_FILES).find(([path]) => path.endsWith(`/${slug}.json`));
  if (!entry) return undefined;
  return (await entry[1]()).default;
}
