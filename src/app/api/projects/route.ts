import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser, isStaff } from "@/lib/session";
import { normalizeUrl, UrlValidationError } from "@/lib/url";
import { logAudit } from "@/lib/audit";

const AUDIT_FEE_USD = 5;

const createSchema = z.object({
  url: z.string().min(4).max(2048),
  businessContext: z.string().max(4000).optional().nullable(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const projects = await prisma.project.findMany({
    where: isStaff(user.role) ? {} : { clientId: user.clientId ?? "__none__" },
    orderBy: { createdAt: "desc" },
    include: {
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      runs: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, status: true } },
    },
    take: 100,
  });
  return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (user.role !== "client" || !user.clientId) {
    return NextResponse.json({ error: "Solo clientes pueden crear proyectos" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", issues: parsed.error.issues }, { status: 400 });
  }

  let normalized: string;
  try {
    normalized = normalizeUrl(parsed.data.url);
  } catch (e) {
    const msg = e instanceof UrlValidationError ? e.message : "URL inválida";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const paymentMode = process.env.PAYMENT_MODE ?? "mock";
  const project = await prisma.project.create({
    data: {
      clientId: user.clientId,
      createdByUserId: user.id,
      url: parsed.data.url.trim(),
      normalizedUrl: normalized,
      businessContext: parsed.data.businessContext ?? null,
      status: "draft",
      payments: {
        create: {
          clientId: user.clientId,
          amount: AUDIT_FEE_USD,
          currency: "USD",
          method: paymentMode === "tangem_test" ? "tangem_test" : "mock",
          status: "pending",
        },
      },
    },
    include: { payments: true },
  });

  await logAudit({
    actorUserId: user.id,
    clientId: user.clientId,
    action: "project.created",
    entityType: "project",
    entityId: project.id,
    metadata: { url: normalized },
  });

  return NextResponse.json({ project }, { status: 201 });
}
