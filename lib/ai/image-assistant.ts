/**
 * AI Image Assistant & Prompt Generator
 */

import { getOpenAIClient, isOpenAIConfigured } from "./openai";

export type ImageStyle = "Professional" | "Luxury" | "Modern" | "Promotional" | "Minimal";
export type ImagePurpose = "Google Business" | "Social Media" | "Website" | "Promotion";

export interface GenerateImageInput {
  businessName: string;
  businessCategory: string;
  topic: string;
  style: ImageStyle;
  purpose: ImagePurpose;
}

export interface ImageConceptResult {
  imageUrl: string;
  promptUsed: string;
  title: string;
  isDemo: boolean;
  model: string;
}

const DEMO_IMAGE_COLLECTION = [
  {
    url: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1000&auto=format&fit=crop&q=80",
    title: "Luxury Salon Aesthetic & Styling Chairs",
    topic: "salon interior",
  },
  {
    url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1000&auto=format&fit=crop&q=80",
    title: "Golden Balayage Hair Highlights",
    topic: "hair color",
  },
  {
    url: "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=1000&auto=format&fit=crop&q=80",
    title: "High-Definition Bridal Couture Makeover",
    topic: "bridal makeup",
  },
  {
    url: "https://images.unsplash.com/photo-1562322140-8baeececf3df?w=1000&auto=format&fit=crop&q=80",
    title: "Precision Haircut & Styling Session",
    topic: "haircut",
  },
  {
    url: "https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?w=1000&auto=format&fit=crop&q=80",
    title: "Deep Conditioning Spa Treatment",
    topic: "hair spa",
  },
];

export async function generateAIImage(
  input: GenerateImageInput
): Promise<ImageConceptResult> {
  const prompt = `A commercial photograph for "${input.businessName}", a high-end ${input.businessCategory}. Theme: ${input.topic}. Aesthetic Style: ${input.style}, tailored for ${input.purpose}. Crisp detail, studio lighting, award-winning commercial photography, 4k resolution, no watermarks.`;

  if (isOpenAIConfigured()) {
    try {
      const client = getOpenAIClient();
      const response = await client.images.generate({
        model: "dall-e-3",
        prompt,
        n: 1,
        size: "1024x1024",
      });

      const imageUrl = response.data?.[0]?.url;
      if (imageUrl) {
        return {
          imageUrl,
          promptUsed: prompt,
          title: `${input.topic} (${input.style})`,
          isDemo: false,
          model: "dall-e-3",
        };
      }
    } catch (err) {
      console.warn("[AI Image Assistant] DALL-E error, using demo fallback:", err);
    }
  }

  // Graceful Demo Mode
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const matched = DEMO_IMAGE_COLLECTION.find((item) =>
    input.topic.toLowerCase().includes(item.topic)
  ) || DEMO_IMAGE_COLLECTION[Math.floor(Math.random() * DEMO_IMAGE_COLLECTION.length)];

  return {
    imageUrl: matched.url,
    promptUsed: prompt,
    title: matched.title,
    isDemo: true,
    model: "demo-image-preview",
  };
}
