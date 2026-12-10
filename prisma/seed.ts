import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/db";
import { TOOL_CATALOG } from "../src/lib/tool-catalog";
import { runAnalysisPipeline } from "../src/lib/pipeline";

async function main() {
  // Tools catalog (idempotent upsert by slug)
  for (const t of TOOL_CATALOG) {
    await prisma.tool.upsert({
      where: { slug: t.slug },
      update: {
        name: t.name,
        category: t.category,
        integrationType: t.integrationType,
        status: "active",
        metadataJson: {
          description: t.description,
          limitation: t.limitation,
          cost: "unknown",
          priority: t.priority,
          source: t.source,
        },
      },
      create: {
        slug: t.slug,
        name: t.name,
        category: t.category,
        integrationType: t.integrationType,
        status: "active",
        metadataJson: {
          description: t.description,
          limitation: t.limitation,
          cost: "unknown",
          priority: t.priority,
          source: t.source,
        },
      },
    });
  }
  console.log(`Tools: ${TOOL_CATALOG.length}`);

  // Public deployments seed the catalog without creating known demo credentials.
  if (process.env.SEED_CATALOG_ONLY === "1") return;

  // Demo users
  const password = await bcrypt.hash("demo1234", 10);
  const demoClient = await prisma.client.upsert({
    where: { slug: "cliente-demo" },
    update: {},
    create: { name: "Cliente Demo", slug: "cliente-demo" },
  });

  const users = [
    { email: "client@demo.dev", name: "Cliente Demo", role: "client" as const, clientId: demoClient.id },
    { email: "analyst@demo.dev", name: "Analista Demo", role: "analyst" as const, clientId: null },
    { email: "admin@demo.dev", name: "Admin Demo", role: "admin" as const, clientId: null },
  ];
  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { passwordHash: password, role: u.role, clientId: u.clientId },
      create: { ...u, passwordHash: password },
    });
  }
  console.log("Users: client@demo.dev, analyst@demo.dev, admin@demo.dev (demo1234)");

  // Demo project for tinegocios.com (paid)
  const demoUrl = "https://tinegocios.com";
  let project = await prisma.project.findFirst({ where: { normalizedUrl: demoUrl, clientId: demoClient.id } });
  if (!project) {
    const clientUser = await prisma.user.findUnique({ where: { email: "client@demo.dev" } });
    if (!clientUser) throw new Error("client@demo.dev missing");
    project = await prisma.project.create({
      data: {
        clientId: demoClient.id,
        createdByUserId: clientUser.id,
        url: demoUrl,
        normalizedUrl: demoUrl,
        businessContext: "Caso demo del hackathon: negocio en México (tinegocios.com).",
        status: "paid",
        payments: {
          create: { clientId: demoClient.id, amount: 5, currency: "USD", method: "mock", status: "paid" },
        },
      },
    });
    console.log(`Demo project: ${project.id}`);
  } else {
    console.log(`Demo project exists: ${project.id}`);
  }

  // Optionally run the demo analysis so a report + snapshots exist
  if (process.env.SEED_ANALYZE === "1") {
    const existing = await prisma.analysisRun.findFirst({
      where: { projectId: project.id, status: "completed" },
    });
    if (!existing) {
      const run = await prisma.analysisRun.create({ data: { projectId: project.id, status: "queued" } });
      await prisma.project.update({ where: { id: project.id }, data: { status: "analyzing" } });
      console.log(`Running demo analysis (run ${run.id})…`);
      await runAnalysisPipeline(run.id);
      const done = await prisma.analysisRun.findUnique({ where: { id: run.id } });
      console.log(`Demo analysis status: ${done?.status}${done?.error ? ` — ${done.error}` : ""}`);
    } else {
      console.log("Demo analysis already completed");
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
