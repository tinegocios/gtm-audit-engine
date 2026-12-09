import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createPreview, PreviewError } from "@/lib/preview";

const schema = z.object({ url: z.string().min(4).max(2048) });

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ingresa una URL válida" }, { status: 400 });
  }
  try {
    const preview = await createPreview(parsed.data.url);
    return NextResponse.json({ id: preview.id }, { status: 201 });
  } catch (e) {
    const msg = e instanceof PreviewError ? e.message : "Error al analizar el sitio";
    return NextResponse.json({ error: msg }, { status: 422 });
  }
}
