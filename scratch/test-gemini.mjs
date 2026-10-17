import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

const response = await fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    contents: [
      {
        parts: [
          {
            text: "You are the business owner. Write a warm, polite Gujarati reply to customer Ramesh who gave 5 stars and wrote: 'ખૂબ જ સરસ સર્વિસ અને સ્વાદિષ્ટ ભોજન!'. Keep it under 50 words. Sign off as The Management Team.",
          },
        ],
      },
    ],
  }),
});

const data = await response.json();
console.log("=== GEMINI GUJARATI TEST RESULT ===");
console.log(data.candidates?.[0]?.content?.parts?.[0]?.text);
