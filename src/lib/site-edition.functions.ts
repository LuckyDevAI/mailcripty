import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { editionFromRequestHost } from "@/lib/site-edition";

/** Return only an allowlisted edition, never reflect arbitrary request hosts. */
export const getSiteEdition = createServerFn({ method: "GET" }).handler(() => {
  const request = getRequest();
  const url = new URL(request.url);
  return editionFromRequestHost(url.hostname, request.headers.get("x-forwarded-host"));
});