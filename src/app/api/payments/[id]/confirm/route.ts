import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, isStaff } from "@/lib/session";
import { logAudit } from "@/lib/audit";

export async function POST(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const payment = await prisma.payment.findUnique({ where: { id }, include: { project: true } });
  if (!payment) return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });
  if (payment.status !== "pending") {
    return NextResponse.json({ error: "El pago no está pendiente" }, { status: 409 });
  }

  const isOwner = payment.project.clientId === user.clientId;
  const canAdmin = isStaff(user.role);
  const isMock = payment.method === "mock" && process.env.PAYMENT_MODE !== "tangem_test";

  if (!isOwner && !canAdmin) {
    return NextResponse.json({ error: "Sin acceso" }, { status: 403 });
  }
  if (payment.method === "tangem_test" && !canAdmin) {
    return NextResponse.json({ error: "Los pagos Tangem test requieren confirmación de analista" }, { status: 403 });
  }
  if (!isMock && !canAdmin) {
    return NextResponse.json({ error: "Confirmación no permitida" }, { status: 403 });
  }

  await prisma.$transaction([
    prisma.payment.update({ where: { id }, data: { status: "paid" } }),
    prisma.project.update({ where: { id: payment.projectId }, data: { status: "paid" } }),
  ]);
  await logAudit({
    actorUserId: user.id,
    clientId: payment.clientId,
    action: "payment.confirmed",
    entityType: "payment",
    entityId: id,
    metadata: { method: payment.method, projectId: payment.projectId },
  });
  return NextResponse.json({ ok: true });
}
