import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { sendEmail, getBrevoConfig } from "@/lib/email";
import { handleRouteError, apiError } from "@/lib/api-helpers";
import { z } from "zod";

const testEmailSchema = z.object({
  toEmail: z.string().trim().email("Invalid email address").or(z.literal("")).optional(),
  apiKey: z.string().trim().max(255).optional(),
  senderEmail: z.string().trim().email("Invalid sender email address").or(z.literal("")).optional(),
  senderName: z.string().trim().max(100).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await request.json().catch(() => ({}));
    const input = testEmailSchema.parse(body);

    const config = await getBrevoConfig();
    const effectiveApiKey = input.apiKey?.trim() || config.apiKey;

    if (!effectiveApiKey) {
      return apiError(
        400,
        "No Brevo API key is configured. Please enter your Brevo API key and save changes before testing."
      );
    }

    const recipient = input.toEmail?.trim() || admin.email;
    const res = await sendEmail(
      {
        to: recipient,
        toName: admin.name || "Admin",
        subject: "NimohDollar Email Test",
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #E6E1D8; border-radius: 16px; background-color: #FFFFFF;">
            <h2 style="color: #0B6E4F; margin-top: 0;">Email Test</h2>
            <p style="color: #5A6270; font-size: 15px; line-height: 1.6;">
              Good news! Your email setup is working properly.
            </p>
            <div style="background-color: #FAF9F6; border-left: 4px solid #0B6E4F; padding: 12px 16px; margin: 20px 0; border-radius: 6px;">
              <p style="margin: 0 0 6px 0; font-size: 13px; color: #5A6270;">Sent to: <strong style="color: #14181F;">${recipient}</strong></p>
              <p style="margin: 0; font-size: 13px; color: #5A6270;">Sent at: <strong style="color: #14181F;">${new Date().toISOString()}</strong></p>
            </div>
            <p style="color: #5A6270; font-size: 12px; margin-bottom: 0;">
              Sent by NimohDollar Admin Settings
            </p>
          </div>
        `,
        text: `NimohDollar Email Test\n\nGood news! Your email setup is working properly.\n\nSent to: ${recipient}\nSent at: ${new Date().toISOString()}`,
      },
      {
        apiKey: effectiveApiKey,
        senderEmail: input.senderEmail?.trim() || undefined,
        senderName: input.senderName?.trim() || undefined,
        allowSimulation: false, // Must test real Brevo API, never simulate for this test tool
      }
    );

    if (!res.success) {
      return apiError(400, res.error || "Failed to dispatch test email via Brevo.");
    }

    return NextResponse.json({
      ok: true,
      messageId: res.messageId,
      recipient,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
