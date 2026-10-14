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
      console.warn("[AI Website Generator] OpenAI notice, using localized generator engine:", err?.message);
    }
  }

  // Graceful fallback to smart localized website generation
  return {
    content: getDemoWebsiteContent(input),
    isDemo: true,
  };
}

export function getDemoWebsiteContent(input: WebsiteGenerationInput): WebsiteSection {
  const isMarketing = (input.category || "").toLowerCase().includes("market") || (input.category || "").toLowerCase().includes("agency");
  const isHealthcare = (input.category || "").toLowerCase().includes("health") || (input.category || "").toLowerCase().includes("physio") || (input.category || "").toLowerCase().includes("clinic");
  const loc = input.location || "Rajkot, Gujarat";
  const name = input.businessName || "Radha Krishna Marketing LTD";
  const cat = input.category || "Marketing Agency";

  const defaultServices = isMarketing
    ? [
        { name: "Local SEO & Google Maps Ranking", description: "Rank #1 on Google Search and Maps for high-intent customer keywords in your city.", icon: "📍", price: "₹9,999/mo" },
        { name: "Google Business Profile Management", description: "End-to-end profile optimization, weekly posts, review replies, and photo management.", icon: "⭐", price: "₹7,499/mo" },
        { name: "WhatsApp Cloud CRM & Automation", description: "Automated instant customer replies, catalog sharing, and lead capture 24/7.", icon: "💬", price: "₹8,999/mo" },
        { name: "Targeted Social Media & Google Ads", description: "High-ROI digital ad campaigns on Google, Instagram, and Facebook to generate inquiries.", icon: "🚀", price: "₹14,999/mo" },
        { name: "High-Converting Website Design", description: "Fast, mobile-optimized, conversion-focused landing pages and local business websites.", icon: "🌐", price: "₹19,999" },
      ]
    : isHealthcare
    ? [
        { name: "Advanced Physiotherapy", description: "Specialized pain relief and functional musculoskeletal rehabilitation.", icon: "🩺", price: "₹800/session" },
        { name: "Spine & Joint Rehabilitation", description: "Postural correction and targeted exercises for chronic back & neck pain.", icon: "🦴", price: "₹1,200/session" },
        { name: "Sports Injury Recovery", description: "Rapid ligament, tendon, and muscular injury physical therapy protocols.", icon: "🏃", price: "₹1,500/session" },
      ]
    : [
        { name: `${cat} Consultation`, description: `Personalized professional ${cat.toLowerCase()} solutions tailored to your specific requirements.`, icon: "✨", price: "Custom Quote" },
        { name: `Premium ${cat} Package`, description: `Full-spectrum end-to-end delivery with dedicated support and quality assurance.`, icon: "🏆", price: "Custom Quote" },
        { name: "Express Local Service", description: `Same-day response and priority scheduling for clients in ${loc}.`, icon: "⚡", price: "Custom Quote" },
      ];

  const services = input.services && input.services.length > 0
    ? input.services.slice(0, 6).map((serviceName, i) => {
        const icons = ["🚀", "📍", "⭐", "💬", "🌐", "🎯"];
        const prices = ["₹7,999", "₹9,999", "₹14,999", "₹8,499", "₹12,999", "₹19,999"];
        return {
          name: serviceName,
          description: `Comprehensive ${serviceName.toLowerCase()} designed to maximize growth and client trust in ${loc}.`,
          icon: icons[i % icons.length],
          price: prices[i % prices.length],
        };
      })
    : defaultServices;

  const reviews = isMarketing
    ? [
        {
          author: "Amit Dave",
          rating: 5,
          comment: `Outstanding digital marketing and Google Business Profile management in ${loc}! Our customer footfall and inquiries doubled within two months. Very professional team.`,
        },
        {
          author: "Priya Patel",
          rating: 5,
          comment: `Best agency in ${loc}. Quick response, genuine local SEO strategies, and great support for WhatsApp automation. Highly recommended!`,
        },
        {
          author: "Rajesh Shah",
          rating: 5,
          comment: `Working with ${name} transformed our local reach. We consistently rank top 3 on Google Maps now. Top notch results!`,
        },
      ]
    : [
        {
          author: "Ramesh Mehta",
          rating: 5,
          comment: `Exceptional service and friendly staff at ${name}. Highly satisfied with the results and prompt communication in ${loc}!`,
        },
        {
          author: "Kavita Sharma",
          rating: 5,
          comment: `The team went above and beyond to understand our needs. Professional, punctual, and reliable.`,
        },
        {
          author: "Anand Verma",
          rating: 5,
          comment: `First-class experience from start to finish. Hands down the best ${cat.toLowerCase()} in ${loc}!`,
        },
      ];

  const gallery = [
    { url: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80", caption: "Corporate Workspace" },
    { url: "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=800&q=80", caption: "Client Strategy Conference Room" },
    { url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80", caption: "Consulting & Growth Session" },
  ];

  const faq = isMarketing
    ? [
        {
          question: "How long does it take to rank on Google Maps in Rajkot?",
          answer: "Most local business profiles start seeing noticeable improvements in map pack visibility, call inquiries, and direction requests within 3 to 6 weeks of consistent optimization.",
        },
        {
          question: "What is included in Google Business Profile management?",
          answer: "We handle keyword optimization, verified category selection, weekly promotional Google posts, photo uploads, 24/7 AI review responses, and monthly ranking tracking.",
        },
        {
          question: "How does the WhatsApp CRM integration work?",
          answer: "We connect the official Meta WhatsApp Cloud API to your business number, enabling instant automated greeting, catalog sharing, inquiry qualification, and review booster messages.",
        },
        {
          question: "Where is your office located and can we meet in person?",
          answer: `Our main office is located at 311 Nakshatra 9, MG Rd, Rajkot, Gujarat. You can schedule an appointment or visit us during normal business hours.`,
        },
      ]
    : [
        {
          question: "How do I schedule an appointment?",
          answer: `You can book instantly online, message us directly on WhatsApp, or call our team at ${input.phone || "+91 98250 12345"}.`,
        },
        {
          question: "Do you offer free initial consultations?",
          answer: "Yes, we offer a complimentary 15-minute consultation to understand your requirements and suggest the best roadmap.",
        },
        {
          question: "What are your operating hours?",
          answer: "We are open Monday through Saturday from 9:00 AM to 8:00 PM, and Sundays by prior appointment.",
        },
        {
          question: "Where are you located in the city?",
          answer: `We are conveniently situated in ${loc} with ample parking and straightforward transit access.`,
        },
      ];

  return {
    hero: {
      headline: isMarketing ? `Grow Your Business & Rank #1 in ${loc}` : `Premier ${cat} in ${loc}`,
      subheadline: `${name} — Proven ${cat.toLowerCase()} solutions, Google Business dominance, and high-converting client acquisition.`,
      ctaPrimary: isMarketing ? "Get Free Growth Audit" : "Book Consultation",
      ctaSecondary: "Explore Services",
    },
    about: {
      title: `Welcome to ${name}`,
      body: `${input.description || `${name} is a premier ${cat.toLowerCase()} dedicated to helping local businesses thrive with cutting-edge strategies, data-backed execution, and unwavering client commitment in ${loc}.`} Our team blends modern digital tools with deep local market insights to deliver measurable, sustainable results.`,
      highlights: ["100% Verified Google Business Profile", "Data-Driven Growth Strategies", "Dedicated WhatsApp Client Support"],
    },
    services,
    reviews,
    gallery,
    faq,
    contact: {
      address: input.location || "311 Nakshatra 9, MG Rd, Takshashila Society 2, Rajkot, Gujarat 360001",
      phone: input.phone || "+91 98250 12345",
      email: input.email || "darshikpatel10@gmail.com",
      hours: "Mon - Sat: 9:00 AM - 8:00 PM | Sun: By Appointment",
    },
    seo: {
      title: `${name} — Leading ${cat} in ${loc}`,
      description: `Elevate your local reach with ${name} in ${loc}. Premier ${cat.toLowerCase()} services, local search visibility, and customer growth consulting.`,
      primaryKeyword: `${cat.toLowerCase()} ${loc.toLowerCase()}`,
      secondaryKeywords: [`best ${cat.toLowerCase()} rajkot`, `google business ranking ${loc.toLowerCase()}`, `local business marketing gujarat`],
      ogTitle: `${name} | ${loc}`,
      ogDescription: `Top-rated ${cat.toLowerCase()} in ${loc}. Discover our services and schedule your strategy consultation today.`,
    },
  };
}
