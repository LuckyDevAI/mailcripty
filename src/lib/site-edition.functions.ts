import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { editionFromHost } from "@/lib/site-edition";

/** Return only an allowlisted edition, never reflect arbitrary request hosts. */
export const getSiteEdition = createServerFn({ method: "GET" }).handler(() => {
  const request = getRequest();
  const url = new URL(request.url);
  const host = url.hostname === "localhost"
    ? request.headers.get("x-forwarded-host") ?? url.hostname
    : url.hostname;
  return editionFromHost(host);
});