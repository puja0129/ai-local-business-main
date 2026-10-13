/**
 * Central OpenAI Client Management
 * All OpenAI operations are strictly server-side.
 */

import OpenAI from "openai";

let cachedApiKey: string | null = null;
let openaiClient: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  const currentKey = process.env.OPENAI_API_KEY;
  if (!currentKey || currentKey.trim() === "") {
    throw new Error("OPENAI_API_KEY is not configured");
  }
  if (!openaiClient || cachedApiKey !== currentKey) {
    openaiClient = new OpenAI({ apiKey: currentKey });
    cachedApiKey = currentKey;
  }
  return openaiClient;
}

export function isOpenAIConfigured(): boolean {
  return !!(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim() !== "");
}

export interface OpenAIHealthStatus {
  status: "CONNECTED" | "NEEDS_CONFIGURATION" | "PERMISSION_REQUIRED" | "ERROR";
  message: string;
}

export async function checkOpenAIHealth(): Promise<OpenAIHealthStatus> {
  if (!isOpenAIConfigured()) {
    return {
      status: "NEEDS_CONFIGURATION",
      message: "Missing OPENAI_API_KEY environment variable.",
    };
  }

  try {
    const client = getOpenAIClient();
    // Use lightweight models list query to verify credentials safely without generating tokens
    await client.models.list();
    return {
      status: "CONNECTED",
      message: "Connected & Active: OpenAI API authenticated successfully (GPT-4o & DALL-E ready).",
    };
  } catch (error: any) {
    const errorMsg = error?.message || "Failed to reach OpenAI API.";
    if (error?.status === 401 || errorMsg.includes("Incorrect API key")) {
      return {
        status: "ERROR",
        message: "Invalid API key: Check that your OPENAI_API_KEY is correct and active.",
      };
    }
    if (error?.status === 429) {
      return {
        status: "ERROR",
        message: "OpenAI Quota or Rate Limit reached: Verify your OpenAI billing/credits.",
      };
    }
    return {
      status: "ERROR",
      message: `OpenAI Error: ${errorMsg}`,
    };
  }
}

export function validatePrompt(prompt: string, maxLength: number = 4000): string {
  if (!prompt || typeof prompt !== "string") {
    throw new Error("Prompt must be a non-empty string");
  }
  const trimmed = prompt.trim();
  if (trimmed.length === 0) {
    throw new Error("Prompt cannot be empty");
  }
  if (trimmed.length > maxLength) {
    throw new Error(`Prompt exceeds maximum allowed length of ${maxLength} characters`);
  }
  return trimmed;
}

