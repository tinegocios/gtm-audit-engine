import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { paymentRequestInfo, verifyTangemPayment } from "@/lib/tangem";

const lastCheck = new Map<string, number>();
const CHECK_INTERVAL_MS = 10_000;

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const payment = await prisma.payment.findUnique({ where: { id } });
  if (!payment) return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });

  // Lazy on-chain verification, throttled to one RPC poll per 10s per payment
  if (payment.method === "tangem_test" && payment.status === "pending") {
    const last = lastCheck.get(id) ?? 0;
    if (Date.now() - last > CHECK_INTERVAL_MS) {
      lastCheck.set(id, Date.now());
      const result = await verifyTangemPayment(id);
      if (result.verified) {
        const fresh = await prisma.payment.findUnique({ where: { id } });
        if (fresh) return NextResponse.json(paymentRequestInfo(fresh));
      }
    }
  }

  const fresh = await prisma.payment.findUnique({ where: { id } });
  if (!fresh) return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });
  return NextResponse.json(paymentRequestInfo(fresh));
}
