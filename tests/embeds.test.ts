import { describe, expect, it } from "vitest";
import { canonicalEmbedUrl, parseEmbedUrl } from "@/lib/embeds";

describe("parseEmbedUrl", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?si=abc", "dQw4w9WgXcQ"],
    ["https://youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=10", "dQw4w9WgXcQ"],
  ])("understands YouTube link %s", (url, id) => {
    expect(parseEmbedUrl(url)).toEqual({ provider: "YOUTUBE", id });
  });

  it.each([
    ["https://www.instagram.com/reel/C1abcDEF_-/", "C1abcDEF_-", "reel"],
    ["https://www.instagram.com/reels/C1abcDEF/?igsh=xyz", "C1abcDEF", "reel"],
    ["https://instagram.com/p/C9xyz/", "C9xyz", "p"],
    ["https://www.instagram.com/verdant_villa_13/reel/C1abc/", "C1abc", "reel"],
  ])("understands Instagram link %s", (url, id, type) => {
    expect(parseEmbedUrl(url)).toEqual({ provider: "INSTAGRAM", id, type });
  });

  it.each(["not a url", "https://example.com/video", "https://www.instagram.com/verdant_villa_13/", "https://youtube.com/watch?v=<script>"])(
    "rejects %s",
    (url) => expect(parseEmbedUrl(url)).toBeNull(),
  );

  it("builds a clean canonical link", () => {
    expect(canonicalEmbedUrl({ provider: "INSTAGRAM", id: "C1", type: "reel" })).toBe("https://www.instagram.com/reel/C1/");
  });
});
