import { handleSave } from "@/lib/video-upload";

export async function POST(request: Request) {
  return handleSave(request);
}
