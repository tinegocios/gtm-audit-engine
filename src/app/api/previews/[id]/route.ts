import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const preview = await prisma.preview.findUnique({ where: { id } });
  if (!preview) return NextResponse.json({ error: "Preview no encontrado" }, { status: 404 });
  return NextResponse.json({ preview });
}
