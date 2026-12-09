import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const project = await prisma.project.findUnique({
    where: { publicToken: token },
    include: {
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      runs: { orderBy: { createdAt: "desc" }, take: 1, include: { report: { select: { status: true } } } },
    },
  });
  if (!project) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const run = project.runs[0];
  const payment = project.payments[0];
  return NextResponse.json({
    project: {
      id: project.id,
      url: project.normalizedUrl,
      status: project.status,
      paymentStatus: payment?.status ?? null,
      runStatus: run?.status ?? null,
      runError: run?.error ?? null,
      reportReady: run?.status === "completed" && !!run.report,
    },
  });
}
