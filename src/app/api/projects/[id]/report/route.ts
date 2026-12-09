import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, isStaff } from "@/lib/session";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const project = await prisma.project.findUnique({ where: { id }, select: { clientId: true } });
  if (!project) return NextResponse.json({ error: "Proyecto no encontrado" }, { status: 404 });
  if (!isStaff(user.role) && project.clientId !== user.clientId) {
    return NextResponse.json({ error: "Sin acceso" }, { status: 403 });
  }

  const run = await prisma.analysisRun.findFirst({
    where: { projectId: id, status: "completed" },
    orderBy: { createdAt: "desc" },
    include: { report: true },
  });
  if (!run?.report) return NextResponse.json({ error: "Reporte no disponible" }, { status: 404 });
  return NextResponse.json({ report: run.report });
}
