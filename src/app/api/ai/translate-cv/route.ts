import { handleTranslateCvPost } from "@/lib/ai/cv-translator";

export async function POST(request: Request) {
  return handleTranslateCvPost(request);
}
