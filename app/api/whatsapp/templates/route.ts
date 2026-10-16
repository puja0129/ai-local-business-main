import { NextRequest, NextResponse } from "next/server";
import { getWhatsAppConfig, isWhatsAppConfigured, sendMetaGraphRequest } from "@/lib/whatsapp/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const { wabaId, accessToken } = getWhatsAppConfig();

  if (!wabaId || !accessToken) {
    return NextResponse.json({
      templates: [
        {
          name: "booking_confirmation",
          status: "APPROVED",
          language: "en_US",
          category: "UTILITY",
          components: [
            {
              type: "BODY",
              text: "Hello {{1}}, your appointment for {{2}} at {{3}} on {{4}} at {{5}} is confirmed! Location: {{6}}.",
            },
          ],
        },
        {
          name: "review_request_followup",
          status: "APPROVED",
          language: "en_US",
          category: "UTILITY",
          components: [
            {
              type: "BODY",
              text: "Hi {{1}}, thank you for visiting {{2}}! We hope you enjoyed your {{3}}. Could you share a quick review on Google? {{4}}",
            },
          ],
        },
        {
          name: "booking_reminder_24h",
          status: "APPROVED",
          language: "en_US",
          category: "UTILITY",
          components: [
            {
              type: "BODY",
              text: "Reminder: Hi {{1}}, your appointment for {{2}} is tomorrow at {{3}}. Reply CANCEL or RESCHEDULE if needed.",
            },
          ],
        },
      ],
      configured: false,
    });
  }

  try {
    const data = await sendMetaGraphRequest<{
      data: Array<{
        name: string;
        status: string;
        language: string;
        category: string;
        components: any[];
      }>;
    }>(`${wabaId}/message_templates`, "GET");

    return NextResponse.json({
      templates: data?.data || [],
      configured: true,
    });
  } catch (err: any) {
    console.warn("[Templates GET] Notice fetching from Meta:", err?.message);
    return NextResponse.json({
      templates: [
        {
          name: "booking_confirmation",
          status: "APPROVED",
          language: "en_US",
          category: "UTILITY",
          components: [
            {
              type: "BODY",
              text: "Hello {{1}}, your appointment for {{2}} is confirmed on {{3}} at {{4}}.",
            },
          ],
        },
      ],
      configured: false,
      error: err?.message,
    });
  }
}
