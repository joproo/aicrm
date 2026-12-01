import { fail, handle, readJson } from "@/lib/api";
import { deleteLead, updateLead } from "@/lib/lead-repo";

type Context = { params: Promise<{ id: string }> };

const GONE = "이미 삭제된 리드입니다.";

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  return handle(async () =>
    (await updateLead(id, await readJson(request))) ? Response.json({ ok: true }) : fail(GONE, 404),
  );
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  return handle(async () => ((await deleteLead(id)) ? Response.json({ ok: true }) : fail(GONE, 404)));
}
