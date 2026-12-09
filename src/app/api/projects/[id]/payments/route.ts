import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, isStaff } from "@/lib/session";
import { logAudit } from "@/lib/audit";

async function getProjectForUser(id: string) {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: "No autenticado" }, { status: 401 }) };
  const project = await prisma.project.findUnique({ where: { id }, include: { payments: { orderBy: { createdAt: "desc" } } } });
  if (!project) return { error: NextResponse.json({ error: "Proyecto no encontrado" }, { status: 404 }) };
  if (!isStaff(user.role) && project.clientId !== user.clientId) {
    return { error: NextResponse.json({ error: "Sin acceso" }, { status: 403 }) };
  }
  return { user, project };
}

export async function POST(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const res = await getProjectForUser(id);
  if ("error" in res) return res.error;
  const { user, project } = res;

  const existing = project.payments.find((p) => p.status === "pending");
  if (existing) return NextResponse.json({ payment: existing });
  if (project.payments.some((p) => p.status === "paid")) {
    return NextResponse.json({ error: "El proyecto ya está pagado" }, { status: 409 });
  }

  const paymentMode = process.env.PAYMENT_MODE ?? "mock";
  const payment = await prisma.payment.create({
    data: {
      projectId: project.id,
      clientId: project.clientId,
      amount: 5,
      currency: "USD",
      method: paymentMode === "tangem_test" ? "tangem_test" : "mock",
      status: "pending",
    },
  });
  await logAudit({
    actorUserId: user.id,
    clientId: project.clientId,
    action: "payment.created",
    entityType: "payment",
    entityId: payment.id,
    metadata: { projectId: project.id },
  });
  return NextResponse.json({ payment }, { status: 201 });
}
