import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

// Public confirm for simulated payments (Tangem test wallet / mock mode).
// Only payments with method "mock" can be confirmed without a session;
// real tangem_test payments still require staff confirmation.
export async function POST(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const payment = await prisma.payment.findUnique({ where: { id }, include: { project: true } });
  if (!payment) return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });
  if (payment.status !== "pending") {
    return NextResponse.json({ error: "El pago no está pendiente" }, { status: 409 });
  }
  if (payment.method !== "mock") {
    return NextResponse.json({ error: "Este pago requiere confirmación de analista" }, { status: 403 });
  }

  await prisma.$transaction([
    prisma.payment.update({ where: { id }, data: { status: "paid" } }),
    prisma.project.update({ where: { id: payment.projectId }, data: { status: "paid" } }),
  ]);
  await logAudit({
    actorUserId: null,
    clientId: payment.clientId,
    action: "payment.confirmed",
    entityType: "payment",
    entityId: id,
    metadata: { method: payment.method, projectId: payment.projectId, public: true },
  });
  return NextResponse.json({ ok: true });
}
