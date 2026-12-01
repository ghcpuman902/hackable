import { describe, expect, it } from "vitest";
import { checkable, checkFrame, frameAllowed, isPrivateAddress } from "../frame-check";

const h = (o: Record<string, string>) => new Headers(o);

describe("hover previews: may a page be framed?", () => {
  it("says no to X-Frame-Options or a frame-ancestors list, yes to a plain page", () => {
    expect(frameAllowed(h({ "content-type": "text/html" })).frame).toBe(true);
    expect(frameAllowed(h({ "x-frame-options": "SAMEORIGIN" })).frame).toBe(false);
    expect(frameAllowed(h({ "content-security-policy": "default-src 'self'; frame-ancestors 'self' https://a.example" })).frame).toBe(false);
    expect(frameAllowed(h({ "content-security-policy": "frame-ancestors *", "content-type": "text/html" })).frame).toBe(true);
    expect(frameAllowed(h({ "content-type": "application/json" })).frame).toBe(false);
  });
  it("only looks at https addresses on public looking host names", () => {
    expect(checkable("https://fieldnotes.example/post")).not.toBeNull();
    for (const bad of ["http://fieldnotes.example/", "https://127.0.0.1/", "https://[::1]/", "https://localhost/", "https://router.local/", "https://a:b@fieldnotes.example/", "https://fieldnotes.example:8443/", "file:///etc/passwd", "javascript:alert(1)"]) {
      expect(checkable(bad), bad).toBeNull();
    }
  });
  it("knows private, loopback and link local addresses", () => {
    for (const ip of ["10.1.2.3", "127.0.0.1", "169.254.169.254", "172.16.0.1", "192.168.1.1", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1"]) expect(isPrivateAddress(ip), ip).toBe(true);
    for (const ip of ["8.8.8.8", "151.101.1.69", "2606:4700::1111"]) expect(isPrivateAddress(ip), ip).toBe(false);
  });
  it("never fetches a refused address", async () => {
    let calls = 0;
    const fake = (async () => { calls++; return new Response(""); }) as typeof fetch;
    expect((await checkFrame("http://fieldnotes.example/", fake)).frame).toBe(false);
    expect((await checkFrame("https://169.254.169.254/latest", fake)).frame).toBe(false);
    expect(calls).toBe(0);
  });
});
