import { generateReviewReply } from "./lib/ai/review-reply.ts";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function test() {
  console.log("Testing AI Review Reply...");
  const result = await generateReviewReply({
    businessName: "Radha Krishna Marketing LTD",
    businessCategory: "Marketing Agency",
    reviewerName: "Bhavik Patel",
    reviewText: "Outstanding service! They helped grow my local business profile and customer reviews drastically within just 2 weeks.",
    rating: 5,
    tone: "professional",
    language: "English",
  });
  console.log("AI Review Reply Result:", JSON.stringify(result, null, 2));
}

test().catch(console.error);
