/**
 * AI Review Reply Generation Service
 */

import { getOpenAIClient, isOpenAIConfigured } from "./openai";
import type { ReviewTone } from "@/types";

export interface GenerateReplyInput {
  businessName: string;
  businessCategory: string;
  reviewerName: string;
  reviewText: string;
  rating: number;
  tone?: ReviewTone;
  language?: string;
}

export async function generateReviewReply(
  input: GenerateReplyInput
): Promise<{ reply: string; isDemo: boolean; model: string }> {
  const tone = input.tone ?? "professional";
  const language = input.language ?? "English";

  if (isOpenAIConfigured()) {
    try {
      const client = getOpenAIClient();

      const systemPrompt = `You are the business owner and reputation manager for "${input.businessName}", a local ${input.businessCategory}.
Write a genuine, personalized reply to a Google Business Profile review.

Selected Tone: ${tone.toUpperCase()}
Language: ${language}

Tone Nuances:
- PROFESSIONAL: Polite, courteous, concise, well-structured.
- FRIENDLY: Approachable, cheerful, conversational, warm.
- WARM: Empathetic, caring, deeply personal gratitude.
- PREMIUM: Sophisticated, refined, luxury hospitality standard.
- SHORT: Under 40 words, direct, punchy, heartfelt.
- APOLOGETIC: Sincere accountability, humble, inviting private resolution for negative feedback.

CRITICAL QUALITY RULES:
1. Sound completely human, authentic, and natural.
2. Thank the customer by name (${input.reviewerName}).
3. Reference specific details or treatments mentioned in their review.
4. Respect the star rating (${input.rating}/5 stars).
5. Never mention AI, algorithms, or automated systems.
6. Never make exaggerated or fake promises (e.g. "We promise this will never happen in 100 years").
7. Avoid excessive emojis (at most 1 subtle emoji if tone is friendly/warm).
8. Never keyword stuff or sound robotic.
9. Keep length between 40-120 words (unless 'short' tone requested).`;

      const userPrompt = `Reviewer Name: ${input.reviewerName}
Star Rating: ${input.rating} out of 5 stars
Review Text: "${input.reviewText || "(No written comment, star rating only)"}"

Generate the owner's response now.`;

      const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 300,
        temperature: 0.7,
      });

      const reply = response.choices[0]?.message?.content?.trim() ?? "";
      return { reply, isDemo: false, model: "gpt-4o-mini" };
    } catch (err) {
      console.warn("[AI Review Reply] OpenAI generation error, using fallback:", err);
    }
  }

  // Graceful Demo Fallback
  await new Promise((resolve) => setTimeout(resolve, 800));
  const fallback = getDemoReviewReply(input.reviewerName, input.rating, tone, input.businessName);
  return { reply: fallback, isDemo: true, model: "demo-simulator" };
}

export function getDemoReviewReply(
  reviewerName: string,
  rating: number,
  tone: ReviewTone = "professional",
  businessName: string = "ABC Salon"
): string {
  const name = reviewerName || "valued customer";

  if (rating >= 4) {
    switch (tone) {
      case "friendly":
        return `Hi ${name}! 😊 Thank you so much for the amazing review! We loved having you at ${businessName} and are so happy you enjoyed your visit. Can't wait to see you again soon! — The ${businessName} Team`;
      case "warm":
        return `Dear ${name}, reading your kind words truly made our day! Our team puts their heart into every single visit, and knowing you had such a wonderful experience means the world to us. Thank you for choosing ${businessName}. We look forward to welcoming you back with open arms!`;
      case "premium":
        return `Thank you for your gracious feedback, ${name}. Delivering an exceptional standard of craftsmanship and comfort is our highest priority at ${businessName}. It was an absolute pleasure hosting you, and we look forward to your next visit.`;
      case "short":
        return `Thank you for the fantastic 5-star rating, ${name}! We're thrilled you had a great experience at ${businessName} and look forward to your next visit!`;
      case "professional":
      default:
        return `Thank you for taking the time to share your feedback, ${name}. We are delighted to hear that you had a positive experience at ${businessName}. Your satisfaction is our top priority, and we look forward to serving you again in the future. — The ${businessName} Team`;
    }
  } else if (rating === 3) {
    switch (tone) {
      case "apologetic":
      case "warm":
        return `Dear ${name}, thank you for your candid feedback. While we're glad some parts of your visit were positive, we're truly sorry we fell short of your expectations. We'd love the opportunity to make things right for you. Please reach out to our management directly so we can ensure your next visit is nothing short of exceptional.`;
      default:
        return `Thank you for your honest feedback, ${name}. We appreciate you highlighting both what went well and where we can improve. We take every review seriously and are actively working on elevating our guest experience. We hope to welcome you back for an improved visit soon. — ${businessName}`;
    }
  } else {
    // 1-2 stars
    switch (tone) {
      case "short":
        return `Dear ${name}, we sincerely apologize for failing to meet our standards during your visit. Please contact our manager directly at management@abcsalon.demo so we can personally resolve this for you.`;
      case "apologetic":
      default:
        return `Dear ${name}, we are deeply sorry to hear about your experience. This falls far below the standard of care and quality we strive to deliver at ${businessName}. We value your feedback and would like to personally address your concerns. Please reach out to our management team directly at hello@abcsalon.demo so we can make this right. — Management, ${businessName}`;
    }
  }
}
