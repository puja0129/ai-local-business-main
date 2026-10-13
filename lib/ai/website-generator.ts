/**
 * AI Website Generator Service
 * Produces structured JSON website content and SEO meta tags.
 */

import { getOpenAIClient, isOpenAIConfigured } from "./openai";
import type { WebsiteGenerationInput, WebsiteSection } from "@/types";

export async function generateWebsiteContent(
  input: WebsiteGenerationInput
): Promise<{ content: WebsiteSection; isDemo: boolean }> {
  if (isOpenAIConfigured()) {
    try {
      const client = getOpenAIClient();

      const systemPrompt = `You are an elite local business website architect and conversion copywriter.
Generate a complete, high-converting structured website for a local business.
Return a valid JSON object matching this exact structure:
{
  "hero": {
    "headline": "Punchy value proposition (max 10 words)",
    "subheadline": "Compelling subtitle with location (max 25 words)",
    "ctaPrimary": "e.g. Book Appointment",
    "ctaSecondary": "e.g. View Services"
  },
  "about": {
    "title": "e.g. About ABC Salon",
    "body": "2 paragraphs highlighting craftsmanship, customer care, and ambiance.",
    "highlights": ["10+ Years Experience", "Award-Winning Stylists", "Premium Organic Products"]
  },
  "services": [
    { "name": "Service name", "description": "Crisp 1-sentence value description", "icon": "Emoji icon", "price": "e.g. £45" }
  ],
  "reviews": [
    { "author": "Customer Name", "rating": 5, "comment": "Authentic sounding testimonial" }
  ],
  "gallery": [
    { "url": "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600", "caption": "Salon Ambience" }
  ],
  "faq": [
    { "question": "Question 1", "answer": "Answer 1" },
    { "question": "Question 2", "answer": "Answer 2" },
    { "question": "Question 3", "answer": "Answer 3" },
    { "question": "Question 4", "answer": "Answer 4" }
  ],
  "contact": {
    "address": "${input.location}",
    "phone": "${input.phone || "+44 20 7946 0958"}",
    "email": "${input.email || "hello@business.com"}",
    "hours": "Mon-Sat: 9:00 AM - 7:00 PM | Sun: 10:00 AM - 5:00 PM"
  },
  "seo": {
    "title": "Brand Name — Category in City | Primary Benefit",
    "description": "Natural, enticing Google meta description (under 155 characters).",
    "primaryKeyword": "main local keyword",
    "secondaryKeywords": ["keyword 1", "keyword 2", "keyword 3"],
    "ogTitle": "Social Share Title",
    "ogDescription": "Social Share Description"
  }
}
Guidelines:
- Generate 4 to 6 services.
- 3 realistic customer reviews.
- 4 comprehensive FAQ items.
- Keep tone sophisticated, welcoming, and high-converting.
- Return pure JSON only.`;

      const userPrompt = `Business Name: ${input.businessName}
Category: ${input.category}
Location: ${input.location}
Description: ${input.description}
Services Offered: ${input.services.join(", ")}
Phone: ${input.phone}
Email: ${input.email}

Generate complete website JSON now.`;

      const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 1500,
        temperature: 0.7,
        response_format: { type: "json_object" },
      });

      const raw = response.choices[0]?.message?.content ?? "{}";
      const parsed = JSON.parse(raw) as WebsiteSection;

      return { content: parsed, isDemo: false };
    } catch (err: any) {
      console.error("[AI Website Generator] OpenAI error:", err);
      throw new Error(`OpenAI website generation failed: ${err?.message || "Unknown error"}`);
    }
  }

  throw new Error("OPENAI_API_KEY is not configured for AI website generation.");
}

export function getDemoWebsiteContent(input: WebsiteGenerationInput): WebsiteSection {
  return {
    hero: {
      headline: `Luxury Hair & Beauty in ${input.location || "London"}`,
      subheadline: `${input.businessName} — Where personalized craftsmanship meets indulgent relaxation. Loved by hundreds of 5-star clients.`,
      ctaPrimary: "Book Appointment",
      ctaSecondary: "Explore Services",
    },
    about: {
      title: `Welcome to ${input.businessName}`,
      body: `${input.description || "We are a boutique salon dedicated to giving you exceptional results in a serene, luxurious atmosphere."} Our passionate stylists tailor every session to your unique style and needs, using only the finest salon-grade products.`,
      highlights: ["Expert Certified Colorists", "Complimentary Consultations", "Luxury Refreshments & Organic Products"],
    },
    services: input.services.length > 0
      ? input.services.slice(0, 6).map((serviceName, i) => {
          const prices = ["£45", "£120", "£250", "£55", "£150", "£75"];
          const icons = ["✂️", "🎨", "💄", "💆", "✨", "💇"];
          return {
            name: serviceName,
            description: `Bespoke ${serviceName.toLowerCase()} treatment designed for effortless elegance and lasting health.`,
            icon: icons[i % icons.length],
            price: prices[i % prices.length],
          };
        })
      : [
          { name: "Signature Haircut & Blowdry", description: "Precision styling with customized wash and blowdry finish.", icon: "✂️", price: "£45" },
          { name: "Balayage & Hair Colouring", description: "Hand-painted sun-kissed dimension and toner gloss.", icon: "🎨", price: "£120" },
          { name: "Bridal Luxury Makeover", description: "Flawless HD makeup, hair styling, and couture draping.", icon: "💄", price: "£250" },
          { name: "Deep Nourishing Hair Spa", description: "Keratin infusion with therapeutic head and scalp massage.", icon: "💆", price: "£55" },
        ],
    reviews: [
      {
        author: "Sarah Johnson",
        rating: 5,
        comment: "My hair has never looked better! The stylists genuinely listen to what you want. Highly recommend ABC Salon!",
      },
      {
        author: "Priya Sharma",
        rating: 5,
        comment: "The bridal trial here was perfection. Felt so relaxed and confident on my big day.",
      },
      {
        author: "James Mitchell",
        rating: 5,
        comment: "First-class service from start to finish. Best salon in Kensington by far.",
      },
    ],
    gallery: [
      { url: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600", caption: "Salon Interior" },
      { url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600", caption: "Balayage Colour" },
      { url: "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=600", caption: "Bridal Artistry" },
    ],
    faq: [
      {
        question: "How do I book an appointment?",
        answer: `You can book instantly online, message us on WhatsApp, or call our team at ${input.phone || "+44 20 7946 0958"}.`,
      },
      {
        question: "Do you offer complimentary consultations?",
        answer: "Yes! We offer a 15-minute 1-on-1 consultation for all new hair color, balayage, and bridal bookings.",
      },
      {
        question: "What is your cancellation policy?",
        answer: "We kindly request at least 24 hours notice for any cancellations or rescheduling requests.",
      },
      {
        question: "Where are you located and is there parking?",
        answer: `We are located in ${input.location || "Kensington, London"} with nearby underground access and pay-and-display parking.`,
      },
    ],
    contact: {
      address: input.location || "311 Nakshatra 9, MG Rd, Takshashila Society 2, Rajkot, Gujarat 360001",
      phone: input.phone || "+91 98250 12345",
      email: input.email || "darshikpatel10@gmail.com",
      hours: "Mon - Sat: 9:00 AM - 8:00 PM | Sun: 10:00 AM - 1:00 PM",
    },
    seo: {
      title: `${input.businessName} — Leading ${input.category} in ${input.location}`,
      description: `Experience premier physiotherapy, electrotherapy, and pain rehabilitation at ${input.businessName} in ${input.location}. Book an appointment or message us on WhatsApp.`,
      primaryKeyword: `${input.category.toLowerCase()} ${input.location.toLowerCase()}`,
      secondaryKeywords: ["physiotherapy center rajkot", "physiotherapist mg road rajkot", "pain relief clinic", "spine rehab"],
      ogTitle: `${input.businessName} | ${input.location}`,
      ogDescription: `Premier ${input.category.toLowerCase()} services in ${input.location}. Discover our treatments and book your consultation today.`,
    },
  };
}
