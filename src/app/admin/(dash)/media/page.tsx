import { db } from "@/lib/db";
import { integrationStatus } from "@/lib/env";
import { PageTitle } from "@/components/admin/PageTitle";
import { Uploader } from "@/components/admin/media/Uploader";
import { SortableMediaGrid, type AdminMedia } from "@/components/admin/media/SortableMediaGrid";
import { EmbedForm } from "@/components/admin/media/EmbedForm";
import { CategoryManager } from "@/components/admin/media/CategoryManager";
import { MediaTabs } from "@/components/admin/media/MediaTabs";

export const metadata = { title: "Photos & videos" };

export default async function MediaPage() {
  const [items, categories] = await Promise.all([
    db.mediaItem.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }),
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }], include: { _count: { select: { media: true } } } }),
  ]);
  const cats = categories.map((c) => ({ id: c.id, name: c.name }));
  const toAdmin = (i: (typeof items)[number]): AdminMedia => ({
    id: i.id,
    kind: i.kind,
    url: i.url,
    title: i.title,
    alt: i.alt,
    categoryId: i.categoryId,
    isHero: i.isHero,
    embedProvider: i.embedProvider,
    embedId: i.embedId,
  });
  const photos = items.filter((i) => i.kind === "IMAGE").map(toAdmin);
  const videos = items.filter((i) => i.kind !== "IMAGE").map(toAdmin);
  const cloudinaryReady = integrationStatus().cloudinary;

  return (
    <>
      <PageTitle title="Photos & videos">Upload, organise and reorder everything shown on the website.</PageTitle>
      {!cloudinaryReady && (
        <p className="mb-6 rounded-xl bg-wood-300/25 px-4 py-3 text-sm text-wood-700">
          Uploads need Cloudinary. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in Render (SETUP_GUIDE.md, step 3).
        </p>
      )}
      <MediaTabs
        tabs={[
          {
            key: "photos",
            label: `Photos (${photos.length})`,
            content: (
              <>
                <Uploader categories={cats} accept="image/*" label="Upload photos" />
                <SortableMediaGrid items={photos} categories={cats} showCategory />
              </>
            ),
          },
          {
            key: "videos",
            label: `Videos (${videos.length})`,
            content: (
              <>
                <Uploader categories={[]} accept="video/*" label="Upload videos" />
                <EmbedForm />
                <SortableMediaGrid items={videos} categories={cats} showCategory={false} />
              </>
            ),
          },
          {
            key: "categories",
            label: "Categories",
            content: <CategoryManager categories={categories.map((c) => ({ id: c.id, name: c.name, count: c._count.media }))} />,
          },
        ]}
      />
    </>
  );
}
