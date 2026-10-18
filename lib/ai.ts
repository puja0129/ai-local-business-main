/**
 * Central Google Gemini AI Client & Text Generation Service
 * Server-side only: never expose GEMINI_API_KEY to browser, never log the key.
 */

import { GoogleGenAI } from "@google/genai";

let genAIClient: GoogleGenAI | null = null;
let cachedKey: string | null = null;

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  if (!key || !key.trim()) {
    throw new Error("GEMINI_API_KEY is not configured in environment variables.");
  }
  return key.trim();
}

export function getGeminiClient(): GoogleGenAI {
  const key = getApiKey();
  if (!genAIClient || cachedKey !== key) {
    genAIClient = new GoogleGenAI({ apiKey: key });
    cachedKey = key;
  }
  return genAIClient;
}

export function isGeminiConfigured(): boolean {
  try {
    const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
    return !!(key && key.trim().length > 0);
  } catch {
    return false;
  }
}

/**
 * Primary helper function to generate text using Google Gemini
 * Model: "gemini-2.5-flash" (with graceful fallback to gemini-3.5-flash / gemini-3.8-flash)
 */
export async function generateText(prompt: string, system?: string): Promise<string> {
  if (!prompt || typeof prompt !== "string") {
    throw new Error("Prompt must be a non-empty string");
  }

  const ai = getGeminiClient();
  // Resilient model fallback chain starting with active Gemini 3.8 / 3.5 flash models
  const modelsToTry = [
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-flash-latest",
    "gemini-2.5-flash",
  ];

  let lastError: any = null;

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: system ? { systemInstruction: system } : undefined,
      });

      const text = response.text?.trim() ?? "";
      if (text) {
        return text;
      }
    } catch (err: any) {
      lastError = err;
      const msg = (err?.message || "") + " " + JSON.stringify(err);
      // If model temporarily overloaded, deprecated, or unavailable, try next active model in chain
      if (
        msg.includes("404") ||
        msg.includes("no longer available") ||
        msg.includes("NOT_FOUND") ||
        msg.includes("503") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("high demand")
      ) {
        await new Promise((r) => setTimeout(r, 250));
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error("Failed to generate response from Gemini API.");
}

export interface GeminiHealthStatus {
  status: "CONNECTED" | "NEEDS_CONFIGURATION" | "ERROR";
  message: string;
}

/**
 * Test Gemini API connection safely without leaking keys
 */
export async function checkGeminiHealth(): Promise<GeminiHealthStatus> {
  if (!isGeminiConfigured()) {
    return {
      status: "NEEDS_CONFIGURATION",
      message: "Missing GEMINI_API_KEY in environment variables.",
    };
  }

  try {
    const output = await generateText("Say OK in one word.", "You are a test ping agent.");
    if (output) {
      return {
        status: "CONNECTED",
        message: "Connected & Active: Google Gemini API authenticated successfully (gemini-2.5-flash).",
      };
    }
    return {
      status: "ERROR",
      message: "Gemini API reached but returned empty response.",
    };
  } catch (err: any) {
    const rawMsg = err?.message || "Unknown error";
    // Sanitize any key from error message
    const cleanMsg = rawMsg
      .replace(/AIza[a-zA-Z0-9_\-]+/g, "[REDACTED_KEY]")
      .replace(/AQ\.[a-zA-Z0-9_\-]+/g, "[REDACTED_KEY]");
    return {
      status: "ERROR",
      message: `Gemini Error: ${cleanMsg}`,
    };
  }
}
