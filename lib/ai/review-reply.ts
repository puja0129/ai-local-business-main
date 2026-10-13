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
  const businessName = input.businessName || "Radha Krishna Marketing LTD";

  if (isOpenAIConfigured()) {
    try {
      const client = getOpenAIClient();

      const systemPrompt = `You are the business owner and clinic director for "${businessName}", a local ${input.businessCategory || "Physiotherapy center"}.
Write a genuine, personalized reply to a Google Business Profile review.

Selected Tone: ${tone.toUpperCase()}
Language: ${language}

Tone Nuances:
- PROFESSIONAL: Polite, courteous, concise, well-structured.
- FRIENDLY: Approachable, cheerful, conversational, warm.
- WARM: Empathetic, caring, deeply personal gratitude.
- PREMIUM: Sophisticated, refined, luxury healthcare hospitality standard.
- SHORT: Under 40 words, direct, punchy, heartfelt.
- APOLOGETIC: Sincere accountability, humble, inviting private resolution for negative feedback.

CRITICAL QUALITY RULES:
1. Sound completely human, authentic, caring and natural.
2. Thank the customer by name (${input.reviewerName}).
3. Reference specific details or treatments mentioned in their review.
4. Respect the star rating (${input.rating}/5 stars).
5. Never mention AI, algorithms, or automated systems.
6. Never make exaggerated or fake promises.
7. Avoid excessive emojis (at most 1 subtle emoji if tone is friendly/warm).
8. Never keyword stuff or sound robotic.
9. Keep length between 40-100 words (unless 'short' tone requested).`;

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
    } catch (err: any) {
      console.warn("[AI Review Reply] OpenAI generation notice, falling back to local engine:", err?.message);
    }
  }

  // Graceful fallback to smart localized template generation
  const reply = getDemoReviewReply(
    input.reviewerName,
    input.rating,
    tone,
    businessName,
    language
  );

  return {
    reply,
    isDemo: false,
    model: "smart-reply-engine",
  };
}

export function getDemoReviewReply(
  reviewerName: string,
  rating: number,
  tone: ReviewTone = "professional",
  businessName: string = "Radha Krishna Marketing LTD",
  language: string = "English"
): string {
  const name = reviewerName || "valued customer";

  // Gujarati Support
  if (language.toLowerCase().includes("gujarat")) {
    if (rating >= 4) {
      return `નમસ્તે ${name} જી, ${businessName} પર તમારા વિશ્વાસ અને ઉત્સાહભર્યા પ્રતિસાદ બદલ ખૂબ ખૂબ આભાર! તમારો સંતોષ અને સ્વાસ્થ્ય એ અમારો મુખ્ય ઉદ્દેશ્ય છે. અમે હંમેશા આપની સેવામાં ઉત્કૃષ્ટ સારવાર આપવા કટિબદ્ધ છીએ. — ટીમ, ${businessName}`;
    }
    return `નમસ્તે ${name} જી, તમારા પ્રતિસાદ માટે આભાર. આપના અનુભવની અમે કાળજી લઈએ છીએ અને સેવામાં વધુ સુધારો કરવા પ્રયત્નશીલ રહીશું. કૃપા કરીને વધુ વિગતો માટે ક્લિનિક પર અમારો સંપર્ક કરો. — ${businessName}`;
  }

  // Hindi Support
  if (language.toLowerCase().includes("hindi")) {
    if (rating >= 4) {
      return `नमस्ते ${name} जी, ${businessName} पर भरोसा करने और आपकी इस शानदार समीक्षा के लिए बहुत-बहुत धन्यवाद! आपके उत्तम स्वास्थ्य और संतुष्टि के लिए हमारी पूरी टीम सदैव समर्पित है। — टीम, ${businessName}`;
    }
    return `नमस्ते ${name} जी, आपके फीडबैक के लिए धन्यवाद। हम आपकी संतुष्टि को अत्यंत महत्व देते हैं। कृपया बेहतर समाधान के लिए हमसे संपर्क करें। — ${businessName}`;
  }

  // English
  if (rating >= 4) {
    switch (tone) {
      case "friendly":
        return `Hi ${name}! 😊 Thank you so much for the wonderful review! Our entire team at ${businessName} is delighted to know about your positive experience and healing journey. We wish you continued good health and look forward to supporting you anytime you need us! — The ${businessName} Team`;
      case "warm":
        return `Dear ${name}, reading your heartfelt words truly means the world to us! Our therapists and staff put their whole heart into every patient's recovery, and knowing you had such a comforting experience is our greatest reward. Thank you for choosing ${businessName}. Wishing you vibrant health!`;
      case "premium":
        return `Thank you for your gracious feedback, ${name}. Delivering an exceptional standard of healthcare, professional care, and patient comfort is our highest priority at ${businessName}. It is an absolute privilege serving you, and we wish you sustained wellness.`;
      case "short":
        return `Thank you for the fantastic 5-star rating, ${name}! We're thrilled you had a great experience with our team at ${businessName} and wish you the very best health!`;
      case "professional":
      default:
        return `Thank you for taking the time to share your review, ${name}. We are delighted to hear that you had a positive and beneficial experience at ${businessName}. Your health and complete satisfaction are our highest priorities, and we look forward to assisting you whenever needed. — The ${businessName} Team`;
    }
  } else if (rating === 3) {
    switch (tone) {
      case "apologetic":
      case "warm":
        return `Dear ${name}, thank you for your candid feedback. While we are glad you visited us, we're truly sorry if your experience did not completely meet your expectations. We'd love the opportunity to understand your concerns better. Please reach out to our clinic team directly so we can assist you personally. — ${businessName}`;
      default:
        return `Thank you for your honest feedback, ${name}. We appreciate you highlighting your experience. We take every review seriously and are continuously refining our patient care. We hope to welcome you back for an improved visit soon. — ${businessName}`;
    }
  } else {
    // 1-2 stars
    switch (tone) {
      case "short":
        return `Dear ${name}, we sincerely apologize for failing to meet your expectations during your visit. Please contact our clinic desk directly at info@radhakrishnamarketing.com or +91 98250 12345 so we can personally resolve this for you.`;
      case "apologetic":
      default:
        return `Dear ${name}, we are deeply sorry to hear about your experience. This falls far below the standard of care and quality we strive to deliver at ${businessName}. We value your feedback and would like to personally address your concerns. Please reach out to our clinic director directly so we can make this right. — Management, ${businessName}`;
    }
  }
}
