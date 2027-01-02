/** Keep the publication day stable across visitor time zones. */
export function blogPublicationDate(post: { date: string; dateLabel: string; lang: string }): string {
  if (post.dateLabel.trim()) return post.dateLabel;
  return new Intl.DateTimeFormat(post.lang, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(post.date));
}