import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const tools = await prisma.tool.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] });
  return NextResponse.json({ tools });
}
