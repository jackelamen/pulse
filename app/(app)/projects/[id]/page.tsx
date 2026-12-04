import { ListClient } from "../../lists/[id]/list-client";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="pulse-page">
      <ListClient listId={id} />
    </div>
  );
}
