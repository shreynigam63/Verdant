"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { getUploadSignature, saveUploadedMedia } from "@/app/admin/actions/media";

type Cat = { id: number; name: string };
type Job = { name: string; progress: number; status: "waiting" | "uploading" | "done" | "error"; error?: string };

const MAX_IMAGE_BYTES = 9.5 * 1024 * 1024; // Cloudinary free plan limit is 10 MB per image
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // and 100 MB per video

/** Shrinks very large photos in the browser so they fit Cloudinary's free-plan limit. */
async function shrinkIfNeeded(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.size <= MAX_IMAGE_BYTES) return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 4000 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process image"))), "image/jpeg", 0.88),
  );
}

type CloudinaryResponse = {
  public_id: string;
  secure_url: string;
  resource_type: "image" | "video";
  width?: number;
  height?: number;
  duration?: number;
  error?: { message: string };
};

function uploadToCloudinary(
  blob: Blob,
  fileName: string,
  sig: { uploadUrl: string; apiKey: string; timestamp: number; signature: string; folder: string },
  onProgress: (p: number) => void,
): Promise<CloudinaryResponse> {
  return new Promise((resolve, reject) => {
    const fd = new FormData();
    fd.append("file", blob, fileName);
    fd.append("api_key", sig.apiKey);
    fd.append("timestamp", String(sig.timestamp));
    fd.append("signature", sig.signature);
    fd.append("folder", sig.folder);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", sig.uploadUrl);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText) as CloudinaryResponse;
        if (xhr.status >= 200 && xhr.status < 300) resolve(json);
        else reject(new Error(json.error?.message ?? `Upload failed (${xhr.status})`));
      } catch {
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error, check your internet connection"));
    xhr.send(fd);
  });
}

export function Uploader({ categories, accept, label }: { categories: Cat[]; accept: string; label: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [categoryId, setCategoryId] = useState<string>("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [drag, setDrag] = useState(false);
  const busy = jobs.some((j) => j.status === "uploading" || j.status === "waiting");

  const update = (i: number, patch: Partial<Job>) => setJobs((js) => js.map((j, idx) => (idx === i ? { ...j, ...patch } : j)));

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const files = Array.from(list);
    setJobs(files.map((f) => ({ name: f.name, progress: 0, status: "waiting" })));

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        if (file.type.startsWith("video/") && file.size > MAX_VIDEO_BYTES) {
          throw new Error("Video is larger than 100 MB. Please compress it first (see SETUP_GUIDE.md).");
        }
        update(i, { status: "uploading" });
        const sig = await getUploadSignature();
        if (!sig.ok) throw new Error(sig.error);
        const blob = await shrinkIfNeeded(file);
        const res = await uploadToCloudinary(blob, file.name, sig, (p) => update(i, { progress: p }));
        const saved = await saveUploadedMedia({
          publicId: res.public_id,
          secureUrl: res.secure_url,
          resourceType: res.resource_type === "video" ? "video" : "image",
          width: res.width ?? null,
          height: res.height ?? null,
          duration: res.duration ?? null,
          categoryId: categoryId ? Number(categoryId) : null,
          title: "",
        });
        if (!saved.ok) throw new Error(saved.error);
        update(i, { status: "done", progress: 100 });
      } catch (e) {
        update(i, { status: "error", error: (e as Error).message });
      }
    }
    if (inputRef.current) inputRef.current.value = "";
    router.refresh();
  }

  return (
    <div className="card p-5">
      <div className={`flex flex-col gap-3 sm:flex-row sm:items-end ${categories.length === 0 ? "hidden" : ""}`}>
        <div className="sm:w-64">
          <label className="label" htmlFor="upload-category">Category for these uploads</label>
          <select id="upload-category" className="field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!busy) handleFiles(e.dataTransfer.files);
        }}
        className={`${categories.length ? "mt-4" : ""} flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
          drag ? "border-leaf-500 bg-leaf-100" : "border-cream-300 hover:border-leaf-400 hover:bg-cream-50"
        }`}
      >
        <span className="font-serif text-2xl text-forest-900">{label}</span>
        <span className="text-sm text-pebble-600">Drag files here, or tap to choose. You can pick many at once.</span>
        <input ref={inputRef} type="file" multiple accept={accept} className="sr-only" disabled={busy} onChange={(e) => handleFiles(e.target.files)} />
      </label>

      {jobs.length > 0 && (
        <ul className="mt-4 space-y-2 text-sm">
          {jobs.map((j, i) => (
            <li key={i} className="rounded-xl bg-cream-50 px-4 py-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate">{j.name}</span>
                <span className={j.status === "error" ? "text-wood-700" : j.status === "done" ? "text-leaf-600" : "text-pebble-600"}>
                  {j.status === "done" ? "Uploaded ✓" : j.status === "error" ? "Failed" : j.status === "waiting" ? "Waiting" : `${j.progress}%`}
                </span>
              </div>
              {j.status === "uploading" && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream-200">
                  <div className="h-full bg-leaf-500 transition-all" style={{ width: `${j.progress}%` }} />
                </div>
              )}
              {j.error && <p className="mt-1 text-xs text-wood-700">{j.error}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
