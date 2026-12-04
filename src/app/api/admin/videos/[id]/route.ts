import { handleSave } from "@/lib/video-upload";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleSave(request, id);
}
