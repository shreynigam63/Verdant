import { describe, expect, it } from "vitest";
import { imageUrl, ogImageUrl, videoPosterUrl, videoUrl } from "@/lib/cloudinary-url";
import { signParams } from "@/lib/cloudinary-server";
import loader from "@/lib/image-loader";

const img = "https://res.cloudinary.com/demo/image/upload/v1712/verdant-villa/pool.jpg";
const vid = "https://res.cloudinary.com/demo/video/upload/v1712/verdant-villa/tour.mov";

describe("Cloudinary URLs", () => {
  it("adds resize + auto-format to images", () => {
    expect(imageUrl(img, 800)).toBe("https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_800/v1712/verdant-villa/pool.jpg");
  });
  it("makes a 1200x630 share image", () => {
    expect(ogImageUrl(img)).toContain("/upload/f_jpg,q_auto,c_fill,g_auto,w_1200,h_630/");
  });
  it("converts any uploaded video to web MP4 and makes a poster", () => {
    expect(videoUrl(vid)).toMatch(/\/upload\/q_auto,vc_auto,c_limit,w_1280\/v1712\/verdant-villa\/tour\.mp4$/);
    expect(videoPosterUrl(vid)).toMatch(/\/upload\/so_0,f_auto,q_auto,c_limit,w_1280\/.*tour\.jpg$/);
  });
  it("leaves non-Cloudinary images alone in the image loader", () => {
    expect(loader({ src: "/testimg/a.jpg", width: 640 })).toBe("/testimg/a.jpg?w=640");
    expect(loader({ src: img, width: 640 })).toContain("w_640");
  });
});

describe("Cloudinary signature", () => {
  it("matches Cloudinary's documented example", () => {
    // Example from Cloudinary's "Generating authentication signatures" docs.
    const sig = signParams(
      { eager: "w_400,h_300,c_pad|w_260,h_200,c_crop", public_id: "sample_image", timestamp: 1315060510 },
      "abcd",
    );
    expect(sig).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });
});
