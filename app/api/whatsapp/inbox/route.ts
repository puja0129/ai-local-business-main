import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getStoredBusiness } from "@/lib/business-store";
import { prisma } from "@/lib/prisma";
import type { WhatsAppConversation, WhatsAppMessage } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const businessId = business?.id || "default";

    const contacts = await prisma.waContact.findMany({
      where: { businessId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const conversations: WhatsAppConversation[] = [];
    const messagesMap: Record<string, WhatsAppMessage[]> = {};

    for (const c of contacts) {
      const msgs = c.messages || [];
      const lastMsg = msgs[msgs.length - 1];
      const tags = Array.isArray(c.tags) ? (c.tags as string[]) : [];
      const isAgentHandoff = tags.includes("human_agent_handoff");

      conversations.push({
        id: c.id,
        customerName: c.name || "Customer",
        customerPhone: c.phone,
        status: isAgentHandoff ? "human_agent" : "ai_active",
        lastMessage: lastMsg?.body || "New conversation started",
        lastMessageTimestamp: lastMsg
          ? new Date(lastMsg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        unreadCount: msgs.filter((m) => m.direction === "inbound" && m.status !== "read").length,
        isAiEnabled: !isAgentHandoff,
      });

      messagesMap[c.id] = msgs.map((m) => ({
        id: m.id,
        conversationId: c.id,
        sender: m.direction === "inbound" ? "customer" : "business",
        text: m.body || "",
        timestamp: new Date(m.createdAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        status: (m.status as any) || "delivered",
        isDemo: false,
      }));
    }

    return NextResponse.json({
      success: true,
      conversations,
      messagesMap,
    });
  } catch (err: any) {
    console.error("[WhatsApp Inbox GET] Error:", err);
    return NextResponse.json({ conversations: [], messagesMap: {} });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { contactId, action, isAiEnabled } = body;

    if (!contactId) {
      return NextResponse.json({ error: "contactId is required" }, { status: 400 });
    }

    const contact = await prisma.waContact.findUnique({ where: { id: contactId } });
    if (!contact) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }

    let tags = Array.isArray(contact.tags) ? (contact.tags as string[]) : [];

    if (action === "toggle_ai") {
      if (isAiEnabled) {
        tags = tags.filter((t) => t !== "human_agent_handoff");
      } else {
        if (!tags.includes("human_agent_handoff")) {
          tags.push("human_agent_handoff");
        }
      }

      await prisma.waContact.update({
        where: { id: contactId },
        data: { tags },
      });

      return NextResponse.json({
        success: true,
        isAiEnabled,
        message: isAiEnabled
          ? "24/7 AI Concierge enabled for this chat."
          : "Switched chat to manual human agent mode.",
      });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[WhatsApp Inbox POST] Error:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
