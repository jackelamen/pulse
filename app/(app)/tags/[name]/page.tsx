import { TagDetailClient } from "./tag-detail-client";

export const dynamic = "force-dynamic";

export default async function TagDetailPage({ params }: { params: Promise<{ name: string }> }) {
  const { name: rawName } = await params;
  const name = decodeURIComponent(rawName);
  return (
    <div className="pulse-page">
      <header className="mb-5">
        <p className="pulse-eyebrow">Tag</p>
        <h1 className="pulse-title">
          #{name}
        </h1>
      </header>
      <TagDetailClient tag={name} />
    </div>
  );
}
