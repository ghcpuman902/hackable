import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ["192.168.2.137", "*.local", "127.0.0.1", "localhost"],
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  /* Shared reports are private to whoever holds the link: never indexed, never cached, no referrer to their links. */
  async rewrites() {
    return [{ source: "/agent/patterns/:id.md", destination: "/agent/patterns/:id" }];
  },
  async headers() {
    /* Agent guides: /agent.md, /agent/patterns/:id.md and /llms.txt. A browser that asks for a page
       (Accept names text/html) gets the same bytes as text/plain, so it shows the guide instead of downloading it.
       Route handlers set the same types; these headers cover any static copy. */
    const browser = [{ type: "header" as const, key: "accept", value: ".*text/html.*" }];
    const md = (source: string) => [
      { source, has: browser, headers: [{ key: "Content-Type", value: "text/plain; charset=utf-8" }, { key: "Vary", value: "Accept" }, { key: "X-Content-Type-Options", value: "nosniff" }] },
      { source, missing: browser, headers: [{ key: "Content-Type", value: "text/markdown; charset=utf-8" }, { key: "Vary", value: "Accept" }, { key: "X-Content-Type-Options", value: "nosniff" }] },
    ];
    return [
      { source: "/r/:id", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }, { key: "Referrer-Policy", value: "no-referrer" }, { key: "Cache-Control", value: "private, no-store" }] },
      ...md("/agent.md"),
      ...md("/agent/patterns/:id.md"),
      { source: "/llms.txt", headers: [{ key: "Content-Type", value: "text/plain; charset=utf-8" }, { key: "X-Content-Type-Options", value: "nosniff" }] },
    ];
  },
};

export default nextConfig;
