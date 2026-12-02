import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ["192.168.2.137", "*.local", "127.0.0.1", "localhost"],
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  /* Shared reports are private to whoever holds the link: never indexed, never cached, no referrer to their links. */
  async headers() {
    /* The agent guide (public/agent.md) is served as text/markdown to agents and tools. A browser that asks for a page
       (Accept names text/html) gets the same bytes as text/plain, so it shows the guide instead of downloading it. */
    const browser = [{ type: "header" as const, key: "accept", value: ".*text/html.*" }];
    return [
      { source: "/r/:id", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }, { key: "Referrer-Policy", value: "no-referrer" }, { key: "Cache-Control", value: "private, no-store" }] },
      { source: "/agent.md", has: browser, headers: [{ key: "Content-Type", value: "text/plain; charset=utf-8" }, { key: "Vary", value: "Accept" }, { key: "X-Content-Type-Options", value: "nosniff" }] },
      { source: "/agent.md", missing: browser, headers: [{ key: "Content-Type", value: "text/markdown; charset=utf-8" }, { key: "Vary", value: "Accept" }, { key: "X-Content-Type-Options", value: "nosniff" }] },
    ];
  },
};

export default nextConfig;
