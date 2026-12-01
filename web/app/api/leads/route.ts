import { connection } from "next/server";
import { handle, readJson } from "@/lib/api";
import { createLead, listLeads } from "@/lib/lead-repo";

export async function GET() {
  // 빌드 때 미리 만들지 않고 요청 때마다 DB를 읽는다.
  await connection();
  return handle(async () => Response.json({ leads: await listLeads() }));
}

export async function POST(request: Request) {
  return handle(async () => Response.json({ lead: await createLead(await readJson(request)) }, { status: 201 }));
}
