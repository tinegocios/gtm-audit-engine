import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, isStaff } from "@/lib/session";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !isStaff(user.role)) {
    return NextResponse.json({ error: "Solo staff" }, { status: 403 });
  }
  const { searchParams } = req.nextUrl;
  const take = Math.min(Number(searchParams.get("take") ?? "100"), 500);
  const events = await prisma.auditEvent.findMany({ orderBy: { createdAt: "desc" }, take });
  return NextResponse.json({ events });
}
