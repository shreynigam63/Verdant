// Helpers for building optimised Cloudinary image/video URLs.
// Works in both server and browser code (no secrets here).

const UPLOAD = "/upload/";

export function isCloudinary(url: string): boolean {
  return url.includes("res.cloudinary.com") && url.includes(UPLOAD);
}

/** Inserts a transformation (e.g. "w_800,f_auto") after "/upload/". */
export function withTransform(url: string, transform: string): string {
  if (!isCloudinary(url)) return url;
  return url.replace(UPLOAD, `${UPLOAD}${transform}/`);
}

export function imageUrl(url: string, width: number, extra = ""): string {
  const t = ["f_auto", "q_auto", "c_limit", `w_${width}`, extra].filter(Boolean).join(",");
  return withTransform(url, t);
}

/** A 1200×630 crop used when links are shared on WhatsApp / Facebook. */
export function ogImageUrl(url: string): string {
  return withTransform(url, "f_jpg,q_auto,c_fill,g_auto,w_1200,h_630");
}

function swapExt(url: string, ext: string) {
  return url.replace(/\.[a-z0-9]+(\?.*)?$/i, `.${ext}`);
}

/** Web-friendly MP4 version of an uploaded video. */
export function videoUrl(url: string, width = 1280): string {
  return swapExt(withTransform(url, `q_auto,vc_auto,c_limit,w_${width}`), "mp4");
}

/** A still frame from the start of a video, used as its poster. */
export function videoPosterUrl(url: string, width = 1280): string {
  return swapExt(withTransform(url, `so_0,f_auto,q_auto,c_limit,w_${width}`), "jpg");
}

export function srcSet(url: string, widths = [640, 960, 1280, 1920]) {
  return widths.map((w) => ({ src: imageUrl(url, w), width: w }));
}
