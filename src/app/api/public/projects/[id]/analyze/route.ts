import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/db";
import { runAnalysisPipeline } from "@/lib/pipeline";
import { logAudit } from "@/lib/audit";

// Public analyze trigger: the paid payment is the gate, no session required.
export async function POST(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: { payments: true, runs: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!project) return NextResponse.json({ error: "Proyecto no encontrado" }, { status: 404 });
  if (!project.payments.some((p) => p.status === "paid")) {
    return NextResponse.json({ error: "El proyecto debe estar pagado" }, { status: 402 });
  }

  const latest = project.runs[0];
  if (latest && ["queued", "fetching", "analyzing", "synthesizing"].includes(latest.status)) {
    return NextResponse.json({ run: latest, alreadyRunning: true });
  }

  const run = await prisma.analysisRun.create({
    data: { projectId: project.id, status: "queued" },
  });
  await prisma.project.update({ where: { id: project.id }, data: { status: "analyzing" } });
  await logAudit({
    actorUserId: null,
    clientId: project.clientId,
    action: "analysis.started",
    entityType: "analysis_run",
    entityId: run.id,
    metadata: { projectId: project.id, public: true },
  });

  after(async () => {
    await runAnalysisPipeline(run.id);
  });

  return NextResponse.json({ run }, { status: 202 });
}
