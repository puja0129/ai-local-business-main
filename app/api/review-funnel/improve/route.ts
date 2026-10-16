import { NextRequest, NextResponse } from "next/server";
import { getOpenAIClient, isOpenAIConfigured } from "@/lib/ai/openai";

export const dynamic = "force-dynamic";

function detectLanguage(text: string): "Gujarati" | "Hindi" | "English" {
  if (!text) return "English";
  // Gujarati Unicode block: \u0A80-\u0AFF
  if (/[\u0A80-\u0AFF]/.test(text)) {
    return "Gujarati";
  }
  // Devanagari (Hindi) Unicode block: \u0900-\u097F
  if (/[\u0900-\u097F]/.test(text)) {
    return "Hindi";
  }
  return "English";
}

function generateLocalImprovedReview(
  businessName: string,
  rating: number,
  tags: string[],
  text: string,
  language: "Gujarati" | "Hindi" | "English"
): string {
  const tagsStr = tags.length > 0 ? tags.join(", ") : "";
  const baseText = text.trim();

  if (language === "Gujarati") {
    if (rating >= 4) {
      if (tags.length > 0 && baseText) {
        return `${businessName} સાથેનો મારો અનુભવ ખૂબ જ સારો રહ્યો. ખાસ કરીને ${tagsStr} મને ખૂબ ગમ્યું. ${baseText} આ સેવાથી હું સંપૂર્ણ સંતુષ્ટ છું અને અન્ય લોકોને પણ ભલામણ કરું છું.`;
      } else if (tags.length > 0) {
        return `${businessName} ખાતે સર્વિસ ઉત્તમ છે. મને ત્યાં ${tagsStr} નો અનુભવ ખૂબ સરસ લાગ્યો. ટીમનું કામ પ્રશંસનીય છે અને હું ખૂબ ખુશ છું.`;
      } else if (baseText) {
        return `${businessName} ની મુલાકાત લીધી. ${baseText} સર્વિસ એકંદરે ખૂબ સારી અને સંતોષકારક રહી.`;
      } else {
        return `${businessName} સાથે મારો અનુભવ ઉત્કૃષ્ટ રહ્યો. તેમની ટીમ અને સર્વિસ ખરેખર પ્રશંસનીય છે.`;
      }
    } else {
      // 1-3 stars
      if (tags.length > 0 && baseText) {
        return `${businessName} સાથે મારો અનુભવ મધ્યમ રહ્યો. ${baseText} જોકે ${tagsStr} બાબતે હજુ સુધારો કરવાની જરૂર છે. આશા છે કે મેનેજમેન્ટ આ બાબતે યોગ્ય પગલાં લેશે.`;
      } else if (baseText) {
        return `${businessName} ની મુલાકાત લીધી હતી. ${baseText} સર્વિસમાં હજુ સુધારાનો અવકાશ છે.`;
      } else {
        return `${businessName} સાથેનો અનુભવ મારી અપેક્ષા મુજબનો ન રહ્યો. સેવામાં સુધારાની જરૂર જણાય છે.`;
      }
    }
  }

  if (language === "Hindi") {
    if (rating >= 4) {
      if (tags.length > 0 && baseText) {
        return `${businessName} के साथ मेरा अनुभव बहुत ही शानदार रहा। मुझे विशेष रूप से ${tagsStr} बहुत पसंद आया। ${baseText} इनकी सेवाओं से मैं पूरी तरह संतुष्ट हूँ और दूसरों को भी यहाँ आने की सलाह देता हूँ।`;
      } else if (tags.length > 0) {
        return `${businessName} में सेवा बेहतरीन है। यहाँ ${tagsStr} का अनुभव वास्तव में सराहनीय रहा। पूरी टीम का काम बहुत अच्छा है।`;
      } else if (baseText) {
        return `${businessName} से सेवा ली। ${baseText} मेरा अनुभव काफी सुखद और संतोषजनक रहा।`;
      } else {
        return `${businessName} के साथ मेरा अनुभव बहुत अच्छा रहा। उनकी टीम और सेवा वास्तव में उत्कृष्ट है।`;
      }
    } else {
      // 1-3 stars
      if (tags.length > 0 && baseText) {
        return `${businessName} के साथ मेरा अनुभव सामान्य रहा। ${baseText} विशेषकर ${tagsStr} के संबंध में सुधार की आवश्यकता है। उम्मीद है प्रबंधन इस पर ध्यान देगा।`;
      } else if (baseText) {
        return `${businessName} में गया था। ${baseText} सेवा में अभी सुधार की गुंजाइश है।`;
      } else {
        return `${businessName} के साथ मेरा अनुभव उम्मीद के अनुसार नहीं रहा। सेवा में सुधार होना चाहिए।`;
      }
    }
  }

  // English
  if (rating >= 4) {
    if (tags.length > 0 && baseText) {
      return `I had a fantastic experience with ${businessName}. I was especially impressed by their ${tagsStr.toLowerCase()}. ${baseText} I highly recommend them to anyone looking for reliable and top-notch service.`;
    } else if (tags.length > 0) {
      return `I had a wonderful experience at ${businessName}. Their ${tagsStr.toLowerCase()} really stood out to me. The entire process was smooth, professional, and completely stress-free.`;
    } else if (baseText) {
      return `I had a great experience with ${businessName}. ${baseText} Everything was handled professionally and efficiently. I would definitely recommend them.`;
    } else {
      return `I had an excellent experience with ${businessName}. The service was professional, courteous, and efficient from start to finish. Highly recommended!`;
    }
  } else {
    // 1-3 stars
    if (tags.length > 0 && baseText) {
      return `My experience with ${businessName} was below expectations. ${baseText} In particular, there is definite room for improvement regarding ${tagsStr.toLowerCase()}. I hope management takes this feedback constructively to improve future customer visits.`;
    } else if (baseText) {
      return `I recently engaged with ${businessName}. ${baseText} Unfortunately, the experience did not fully meet what I expected. I hope they work on these service points.`;
    } else {
      return `My visit to ${businessName} did not meet expectations. The service could definitely be improved, and I hope management addresses these concerns.`;
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      businessName = "Business",
      businessCategory = "Local Business",
      rating = 5,
      tags = [],
      text = "",
      userLanguage,
    } = body;

    const detectedLang = userLanguage || detectLanguage(text);

    // Call OpenAI LLM if configured
    if (isOpenAIConfigured()) {
      try {
        const client = getOpenAIClient();
        const tagsString = Array.isArray(tags) && tags.length > 0 ? tags.join(", ") : "None specified";

        const systemPrompt = `You are an AI assistant helping a real customer write a natural, first-person Google review for "${businessName}" (${businessCategory}).
CRITICAL GOOGLE REVIEW RULES:
1. Write strictly 2 to 4 concise, natural sentences.
2. Voice: First-person customer perspective ("I", "My experience", "હું", "मैंने").
3. Language: Write entirely in ${detectedLang}. (English, Hindi, or Gujarati depending on customer input).
4. Star Rating: The customer gave ${rating} out of 5 stars. The sentiment must precisely match this rating.
5. NO FABRICATION: Do NOT invent or add facts, discounts, staff names, or services that were not provided in the customer notes or selected tags. Strictly synthesize only what the customer provided.
6. Tone: Natural, genuine, authentic. No robotic corporate clichés or hashtags.`;

        const userPrompt = `Customer Notes: "${text || "(No extra text written)"}"
Selected Tags: ${tagsString}
Customer Star Rating: ${rating}/5

Generate the natural first-person review now:`;

        const completion = await client.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          max_tokens: 200,
          temperature: 0.6,
        });

        const aiReview = completion.choices[0]?.message?.content?.trim();
        if (aiReview && aiReview.length > 10) {
          return NextResponse.json({
            success: true,
            improvedText: aiReview,
            language: detectedLang,
            source: "openai",
          });
        }
      } catch (aiErr: any) {
        console.warn("[Review Funnel AI] OpenAI API notice, falling back to local engine:", aiErr?.message);
      }
    }

    // Local smart generation fallback
    const improvedText = generateLocalImprovedReview(
      businessName,
      Number(rating) || 5,
      Array.isArray(tags) ? tags : [],
      text || "",
      detectedLang
    );

    return NextResponse.json({
      success: true,
      improvedText,
      language: detectedLang,
      source: "local-engine",
    });
  } catch (error: any) {
    console.error("[Review Funnel AI] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to improve review" },
      { status: 500 }
    );
  }
}
