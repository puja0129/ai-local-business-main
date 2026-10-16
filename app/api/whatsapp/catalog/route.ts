import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getStoredBusiness } from "@/lib/business-store";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp/messages";
import { sendMetaGraphRequest, getWhatsAppConfig, isWhatsAppConfigured } from "@/lib/whatsapp/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const businessId = business?.id || "default";

    let services = await prisma.service.findMany({
      where: { businessId, isActive: true },
      orderBy: { createdAt: "asc" },
    });

    if (services.length === 0) {
      const defaultItems = [
        {
          businessId,
          name: "Local SEO & 3-Pack Growth Setup",
          description: "Targeted keyword ranking, Google Maps 3-pack optimization, and citations.",
          price: "₹9,999",
          durationMinutes: 60,
          category: "Digital Marketing",
          imageUrl: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600",
        },
        {
          businessId,
          name: "Google Business Profile Full Audit & Fix",
          description: "Comprehensive GBP cleanup, category alignment, hours, and attributes setup.",
          price: "₹4,999",
          durationMinutes: 45,
          category: "Google Business",
          imageUrl: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=600",
        },
        {
          businessId,
          name: "WhatsApp Cloud CRM & Automation Setup",
          description: "Meta Cloud API connection, 24/7 AI Receptionist, interactive catalog, and templates.",
          price: "₹7,999",
          durationMinutes: 60,
          category: "WhatsApp Solutions",
          imageUrl: "https://images.unsplash.com/photo-1611746872915-64382b5c76da?auto=format&fit=crop&w=600",
        },
        {
          businessId,
          name: "Local High-Converting Web Design",
          description: "Mobile-first, SEO-ready local business landing page with JSON-LD schema.",
          price: "₹14,999",
          durationMinutes: 90,
          category: "Web Development",
          imageUrl: "https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=600",
        },
      ];

      for (const item of defaultItems) {
        try {
          await prisma.service.create({ data: item });
        } catch (e) {
          // ignore
        }
      }

      services = await prisma.service.findMany({
        where: { businessId, isActive: true },
      });
    }

    return NextResponse.json({
      success: true,
      items: services.map((s) => ({
        id: s.id,
        title: s.name,
        name: s.name,
        price: s.price,
        description: s.description,
        category: s.category || "Services",
        durationMinutes: s.durationMinutes,
        imageUrl: s.imageUrl,
        inStock: true,
      })),
    });
  } catch (err: any) {
    console.error("[Catalog GET] Error:", err);
    return NextResponse.json({ items: [] });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const businessId = business?.id || "default";

    // Action: Send catalog via interactive WhatsApp message
    if (body.action === "send_catalog") {
      const { recipientPhone } = body;
      if (!recipientPhone) {
        return NextResponse.json({ error: "recipientPhone required" }, { status: 400 });
      }

      const services = await prisma.service.findMany({
        where: { businessId, isActive: true },
        take: 10,
      });

      // Construct interactive list message for Meta WhatsApp Graph API
      if (isWhatsAppConfigured()) {
        try {
          const { phoneNumberId } = getWhatsAppConfig();
          const cleanPhone = recipientPhone.replace(/[^0-9]/g, "");

          const interactivePayload = {
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: cleanPhone,
            type: "interactive",
            interactive: {
              type: "list",
              header: {
                type: "text",
                text: `${business?.name || "Business"} Services`,
              },
              body: {
                text: "Explore our verified services and book directly below:",
              },
              footer: {
                text: "Select a service to view details & book",
              },
              action: {
                button: "View Catalog",
                sections: [
                  {
                    title: "Featured Services",
                    rows: services.map((s) => ({
                      id: `svc_${s.id}`,
                      title: s.name.slice(0, 24),
                      description: `${s.price} • ${s.durationMinutes} mins`.slice(0, 72),
                    })),
                  },
                ],
              },
            },
          };

          await sendMetaGraphRequest(`${phoneNumberId}/messages`, "POST", interactivePayload);

          return NextResponse.json({
            success: true,
            message: `Interactive WhatsApp catalog list sent to ${recipientPhone}!`,
          });
        } catch (interactiveErr: any) {
          console.warn("[Send Catalog] Interactive list notice, sending text list:", interactiveErr);
        }
      }

      // Fallback text format
      const catalogText =
        `📋 *${business?.name || "Our Business"} — Services & Catalog*\n\n` +
        services.map((s, i) => `${i + 1}. *${s.name}* (${s.price})\n   ${s.description || "Professional service"}\n`).join("\n") +
        `\nReply with the service name to book an appointment!`;

      await sendWhatsAppTextMessage(recipientPhone, catalogText);

      return NextResponse.json({
        success: true,
        message: `Catalog sent to ${recipientPhone}!`,
      });
    }

    // CRUD: Add new service
    const { title, name, description, price, durationMinutes = 30, category, imageUrl } = body;
    const serviceName = name || title;
    if (!serviceName) {
      return NextResponse.json({ error: "Service name is required" }, { status: 400 });
    }

    const created = await prisma.service.create({
      data: {
        businessId,
        name: serviceName,
        description: description || null,
        price: price ? (price.startsWith("₹") || price.startsWith("$") ? price : `₹${price}`) : "₹500",
        durationMinutes: Number(durationMinutes) || 30,
        category: category || "Services",
        imageUrl: imageUrl || null,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, item: created });
  } catch (err: any) {
    console.error("[Catalog POST] Error:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

    await prisma.service.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
