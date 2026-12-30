import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { getOpenApiSpec } from "@/lib/openapi-spec";
import { getRequestOrigin } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.replace(/\r?\n/g, " \n ").split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (word === "\n") {
      if (current) lines.push(current);
      current = "";
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const spec = getOpenApiSpec(origin) as {
    info?: { title?: string; version?: string; description?: string };
    servers?: Array<{ url?: string }>;
    paths?: Record<string, Record<string, {
      summary?: string;
      description?: string;
      parameters?: Array<{ name?: string; in?: string; required?: boolean; description?: string }>;
      responses?: Record<string, { description?: string }>;
    }>>;
  };

  const pdf = await PDFDocument.create();
  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdf.embedFont(StandardFonts.Courier);

  const PAGE_W = 595.28; // A4
  const PAGE_H = 841.89;
  const MARGIN = 44;
  const MAX_W = PAGE_W - MARGIN * 2;

  const emerald = rgb(11 / 255, 110 / 255, 79 / 255);
  const ink = rgb(20 / 255, 24 / 255, 31 / 255);
  const muted = rgb(90 / 255, 98 / 255, 112 / 255);
  const border = rgb(230 / 255, 225 / 255, 216 / 255);
  const surface = rgb(250 / 255, 249 / 255, 246 / 255);

  let page: PDFPage = pdf.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN + 20) {
      page = pdf.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - MARGIN;
    }
  };

  const drawWrapped = (
    text: string,
    opts: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; indent?: number; lineGap?: number } = {}
  ) => {
    const f = opts.font ?? fontRegular;
    const size = opts.size ?? 10;
    const color = opts.color ?? ink;
    const indent = opts.indent ?? 0;
    const lineGap = opts.lineGap ?? size + 4;
    const lines = wrapText(text, f, size, MAX_W - indent);
    for (const line of lines) {
      ensureSpace(lineGap);
      page.drawText(line, { x: MARGIN + indent, y, size, font: f, color });
      y -= lineGap;
    }
  };

  // Header Banner
  page.drawRectangle({
    x: MARGIN,
    y: y - 54,
    width: MAX_W,
    height: 62,
    color: emerald,
  });
  page.drawText("NimohDollar Developer API Documentation", {
    x: MARGIN + 16,
    y: y - 20,
    size: 16,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText(
    `Version ${spec.info?.version ?? "1.0.0"}  |  Base URL: ${origin}/v1  |  Generated ${new Date().toISOString().slice(0, 10)}`,
    {
      x: MARGIN + 16,
      y: y - 40,
      size: 9,
      font: fontRegular,
      color: rgb(225 / 255, 245 / 255, 238 / 255),
    }
  );
  y -= 78;

  // Authentication & Basics
  drawWrapped("1. Authentication & Headers", { font: fontBold, size: 12, color: emerald, lineGap: 18 });
  drawWrapped("All API requests require your Live API Key in the Authorization header:", { size: 10 });
  y -= 2;
  drawWrapped("Authorization: Bearer ck_live_xxxxxxxxxxxxxxxxxxxxxxxx", { font: fontMono, size: 9.5, indent: 12, lineGap: 15 });
  drawWrapped("Idempotency-Key: <unique-order-reference>  (recommended on POST /v1/orders)", { font: fontMono, size: 9.5, indent: 12, lineGap: 15 });
  drawWrapped("Content-Type: application/json", { font: fontMono, size: 9.5, indent: 12, lineGap: 18 });

  // Quick Start Example
  drawWrapped("2. Quick Start — Place a Data Order", { font: fontBold, size: 12, color: emerald, lineGap: 18 });
  const sampleLines = [
    `curl -X POST "${origin}/v1/orders" \\`,
    `  -H "Authorization: Bearer ck_live_xxxxxxxxxxxxxxxxxxxxxxxx" \\`,
    `  -H "Idempotency-Key: ORDER-10001" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -d '{"network":"MTN","packageId":"mtn-1gb","recipient":"0241234567","reference":"ORDER-10001"}'`,
  ];
  ensureSpace(sampleLines.length * 13 + 16);
  page.drawRectangle({
    x: MARGIN,
    y: y - sampleLines.length * 13 - 8,
    width: MAX_W,
    height: sampleLines.length * 13 + 14,
    color: surface,
    borderColor: border,
    borderWidth: 1,
  });
  y -= 6;
  for (const line of sampleLines) {
    page.drawText(line, { x: MARGIN + 10, y, size: 8.2, font: fontMono, color: ink });
    y -= 13;
  }
  y -= 16;

  // Endpoints from OpenAPI Spec
  drawWrapped("3. API Endpoints Reference", { font: fontBold, size: 12, color: emerald, lineGap: 18 });
  const paths = spec.paths ?? {};
  for (const [path, methods] of Object.entries(paths)) {
    for (const [method, op] of Object.entries(methods)) {
      ensureSpace(64);
      const header = `${method.toUpperCase()}  /v1${path}`;
      page.drawRectangle({
        x: MARGIN,
        y: y - 16,
        width: MAX_W,
        height: 20,
        color: surface,
        borderColor: border,
        borderWidth: 0.75,
      });
      page.drawText(header, { x: MARGIN + 8, y: y - 10, size: 10, font: fontMono, color: emerald });
      y -= 28;

      if (op.summary) {
        drawWrapped(op.summary, { font: fontBold, size: 10, indent: 8, lineGap: 14 });
      }
      if (op.description) {
        drawWrapped(op.description, { size: 9.5, color: muted, indent: 8, lineGap: 13 });
      }
      if (Array.isArray(op.parameters) && op.parameters.length > 0) {
        const paramText = op.parameters
          .map((p) => `${p.name} (${p.in}${p.required ? ", required" : ""})`)
          .join(", ");
        drawWrapped(`Params: ${paramText}`, { font: fontMono, size: 8.5, color: muted, indent: 8, lineGap: 13 });
      }
      if (op.responses) {
        const codes = Object.entries(op.responses)
          .map(([code, info]) => `${code}: ${info.description ?? ""}`)
          .join("  |  ");
        drawWrapped(`Responses: ${codes}`, { size: 8.5, color: muted, indent: 8, lineGap: 13 });
      }
      y -= 8;
    }
  }

  // Webhooks Section
  ensureSpace(70);
  drawWrapped("4. Webhooks & Signature Verification", { font: fontBold, size: 12, color: emerald, lineGap: 18 });
  drawWrapped(
    "Configure a webhook URL in your Developer API settings to receive order.completed and order.failed events. Verify the X-Signature header using HMAC-SHA256 with your webhook secret.",
    { size: 9.5, color: muted, lineGap: 14 }
  );

  // Page numbers
  const pages = pdf.getPages();
  pages.forEach((p, idx) => {
    p.drawText(`NimohDollar API Reference  •  Page ${idx + 1} of ${pages.length}`, {
      x: MARGIN,
      y: 22,
      size: 8,
      font: fontRegular,
      color: muted,
    });
  });

  const bytes = await pdf.save();
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="nimohdollar-api-docs.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
