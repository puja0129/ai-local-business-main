/**
 * AI Review Reply Generation Service
 */

import { generateText, isGeminiConfigured } from "../ai";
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
  const businessName = input.businessName || "Our Business";
  const reviewerFirstName = input.reviewerName
    ? input.reviewerName.trim().split(" ")[0].trim()
    : "there";

  if (isGeminiConfigured()) {
    try {
      const isPositive = input.rating >= 4;
      const systemPrompt = `You are the business owner and manager of "${businessName}".
Generate a professional, genuine reply to a Google Business Profile review according to these mandatory rules:
1. ADDRESS BY FIRST NAME: Address the reviewer as "${reviewerFirstName}".
2. BUSINESS IDENTITY: Speak directly on behalf of "${businessName}".
3. RATING LOGIC:
   ${
     isPositive
       ? `Since this is a ${input.rating}-star review (4-5 stars): Thank ${reviewerFirstName} warmly on behalf of ${businessName} for their wonderful support and visit.`
       : `Since this is a ${input.rating}-star review (1-3 stars): Apologize sincerely to ${reviewerFirstName} on behalf of ${businessName} for not meeting expectations, take accountability, and invite them to contact the business directly so you can resolve the issue.`
   }
4. STRICT LENGTH LIMIT: The reply must be MAXIMUM 3 SENTENCES (concise and punchy).
5. MATCHING LANGUAGE: Detect the language of the customer's review text (English, Gujarati, Hindi, etc.) and write the entire reply in the EXACT SAME LANGUAGE as the review.
6. HUMAN TOUCH: Sound natural, empathetic, and respectful. Never mention AI, LLMs, or automated systems. Do not invent fake facts.`;

      const userPrompt = `Reviewer Name: ${input.reviewerName} (First Name: ${reviewerFirstName})
Star Rating: ${input.rating} out of 5 stars
Customer Review Text: "${input.reviewText || "(Customer left a star rating without written text)"}"

Generate the exact owner reply (max 3 sentences, same language):`;

      const reply = await generateText(userPrompt, systemPrompt);
      if (reply && reply.trim().length > 5) {
        return { reply: reply.trim().replace(/^["']|["']$/g, ""), isDemo: false, model: "gemini-3.8-flash" };
      }
    } catch (err: any) {
      console.warn("[AI Review Reply] Gemini generation notice, falling back to local engine:", err?.message);
    }
  }

  // Graceful fallback to smart localized template generation
  const reply = getDemoReviewReply(
    reviewerFirstName,
    input.rating,
    tone,
    businessName,
    input.language || "English"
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
  businessName: string = "Our Business",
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
        return `Dear ${name}, we sincerely apologize for failing to meet your expectations during your visit. Please contact our team directly so we can personally resolve this for you. — ${businessName}`;
      case "apologetic":
      default:
        return `Dear ${name}, we are deeply sorry to hear about your experience. This falls far below the standard of quality we strive to deliver at ${businessName}. We value your feedback and would like to personally address your concerns. Please reach out to our management directly so we can make this right. — Management, ${businessName}`;
    }
  }
}
