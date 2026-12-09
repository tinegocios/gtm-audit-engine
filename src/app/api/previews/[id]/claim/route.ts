import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { isTangemConfigured, uniqueTangemAmount } from "@/lib/tangem";

const schema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(120).optional(),
});

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const preview = await prisma.preview.findUnique({ where: { id } });
  if (!preview) return NextResponse.json({ error: "Preview no encontrado" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ingresa un email válido" }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase().trim();

  // Find or create user (frictionless: password aleatoria, la cuenta se puede reclamar después)
  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    const name = parsed.data.name?.trim() || email.split("@")[0];
    const slugBase = email.split("@")[0].replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "cliente";
    const client = await prisma.client.create({
      data: { name, slug: `${slugBase}-${Date.now().toString(36)}` },
    });
    user = await prisma.user.create({
      data: {
        clientId: client.id,
        email,
        name,
        role: "client",
        passwordHash: await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10),
      },
    });
    await logAudit({ actorUserId: user.id, clientId: client.id, action: "user.self_registered", entityType: "user", entityId: user.id });
  }
  if (!user.clientId) {
    return NextResponse.json({ error: "Esta cuenta no tiene cliente asociado" }, { status: 409 });
  }

  // Reuse existing project for same URL+client if present
  let project = await prisma.project.findFirst({
    where: { clientId: user.clientId, normalizedUrl: preview.normalizedUrl },
    include: { payments: { orderBy: { createdAt: "desc" } } },
  });

  const paymentMode = process.env.PAYMENT_MODE === "tangem_test" && isTangemConfigured() ? "tangem_test" : "mock";
  const amount = paymentMode === "tangem_test" ? uniqueTangemAmount(await prisma.payment.count()) : 5;

  if (!project) {
    project = await prisma.project.create({
      data: {
        clientId: user.clientId,
        createdByUserId: user.id,
        url: preview.url,
        normalizedUrl: preview.normalizedUrl,
        businessContext: null,
        status: "draft",
        payments: {
          create: {
            clientId: user.clientId,
            amount,
            currency: "USD",
            method: paymentMode,
            status: "pending",
          },
        },
      },
      include: { payments: { orderBy: { createdAt: "desc" } } },
    });
  }

  const pendingPayment = project.payments.find((p) => p.status === "pending");
  const paidPayment = project.payments.find((p) => p.status === "paid");
  if (paidPayment) {
    return NextResponse.json({
      projectId: project.id,
      publicToken: project.publicToken,
      alreadyPaid: true,
      paymentMethod: paidPayment.method,
    });
  }
  if (!pendingPayment) {
    return NextResponse.json({ error: "No se pudo crear el pago" }, { status: 500 });
  }

  await logAudit({
    actorUserId: user.id,
    clientId: user.clientId,
    action: "preview.claimed",
    entityType: "preview",
    entityId: preview.id,
    metadata: { projectId: project.id, email },
  });

  return NextResponse.json({
    projectId: project.id,
    publicToken: project.publicToken,
    paymentId: pendingPayment.id,
    paymentMethod: pendingPayment.method,
    alreadyPaid: false,
  });
}
