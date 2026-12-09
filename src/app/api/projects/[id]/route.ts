import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, isStaff } from "@/lib/session";
import { z } from "zod";

async function getProjectForUser(id: string) {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: "No autenticado" }, { status: 401 }) };
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      payments: { orderBy: { createdAt: "desc" } },
      runs: { orderBy: { createdAt: "desc" }, take: 1, include: { report: true } },
    },
  });
  if (!project) return { error: NextResponse.json({ error: "Proyecto no encontrado" }, { status: 404 }) };
  if (!isStaff(user.role) && project.clientId !== user.clientId) {
    return { error: NextResponse.json({ error: "Sin acceso" }, { status: 403 }) };
  }
  return { user, project };
}

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const res = await getProjectForUser(id);
  if ("error" in res) return res.error;
  return NextResponse.json(res.project);
}

const patchSchema = z.object({
  businessContext: z.string().max(4000).nullable().optional(),
});

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const res = await getProjectForUser(id);
  if ("error" in res) return res.error;
  const { project } = res;
  if (project.status !== "draft") {
    return NextResponse.json({ error: "Solo se puede editar antes de iniciar el análisis" }, { status: 409 });
  }
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });

  const updated = await prisma.project.update({
    where: { id },
    data: { businessContext: parsed.data.businessContext ?? null },
  });
  return NextResponse.json({ project: updated });
}
