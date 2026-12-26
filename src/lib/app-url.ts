import { getPublicEnv } from "@/lib/env";

/** Canonical origin for links shared outside the current browser session. */
export function getAppUrl(path = "/") {
  const base = getPublicEnv().appUrl;
  return new URL(path.startsWith("/") ? path : `/${path}`, `${base.replace(/\/+$/, "")}/`).toString();
}

export function getLetterBoxUrl(username: string) {
  return getAppUrl(`/${encodeURIComponent(username)}`);
}
