import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { setSessionCookie } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(200),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", issues: parsed.error.issues }, { status: 400 });
  }
  const { name, email, password } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  const exists = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (exists) {
    return NextResponse.json({ error: "El email ya está registrado" }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const slugBase = normalizedEmail.split("@")[0].replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "cliente";
  const slug = `${slugBase}-${Date.now().toString(36)}`;

  const client = await prisma.client.create({ data: { name, slug } });
  const user = await prisma.user.create({
    data: { clientId: client.id, email: normalizedEmail, passwordHash, name, role: "client" },
  });
  await logAudit({ actorUserId: user.id, clientId: client.id, action: "user.registered", entityType: "user", entityId: user.id });
  await setSessionCookie(user.id);
  return NextResponse.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } }, { status: 201 });
}
