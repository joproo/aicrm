import { fail, handle, readJson } from "@/lib/api";
import { moveLead } from "@/lib/lead-repo";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    const lead = await moveLead(id, await readJson(request));
    return lead ? Response.json({ lead }) : fail("이미 삭제된 리드입니다.", 404);
  });
}
