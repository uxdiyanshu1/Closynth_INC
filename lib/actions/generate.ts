"use server";

// Google AI Studio - Gemini Image Generation
// Virtual try-on with advanced composition using multiple images

import { GoogleGenAI } from "@google/genai";
import * as fs from "fs";
import * as path from "path";

// Initialize client with new SDK - moved inside function to avoid build-time initialization
function getGeminiClient() {
  if (!process.env.GOOGLE_AI_KEY) {
    throw new Error(
      "GOOGLE_AI_KEY environment variable is not set. Please add it to your .env file."
    );
  }
  const client = new GoogleGenAI({
    apiKey: process.env.GOOGLE_AI_KEY,
    // @ts-ignore - fetch is accepted but not in types
    fetch: (url: string, options: any) => {
      return fetch(url, {
        ...options,
        signal: AbortSignal.timeout(120000), // 120 seconds
      });
    },
  });
  return client;
}

// Gemini Image model
const GEMINI_PRO_IMAGE = "gemini-3-pro-image-preview";

export interface StyleSettings {
  backgroundColor?: string;
  backgroundType?: "color" | "image" | "original";
  aspectRatio?: string;
  resolution?: string;
  contentPolicyLabel?: string;
  viewAngle?: string;
  poseType?: string;
}

export interface GenerationResult {
  imagePath: string;
  metadata: {
    model: string;
    prompt: string;
    settings: StyleSettings;
    timestamp: string;
  };
}

/**
 * Server action: called from the queue page to generate virtual try-on
 */
export async function generateTryOn(input: {
  garmentBase64: string;
  pairImagePath: string | null;
  modelImagePath: string;
  isOnePiece: boolean;
  settings?: StyleSettings;
}): Promise<{ success: boolean; images: string[]; error?: string }> {
  try {
    if (!process.env.GOOGLE_AI_KEY) {
      throw new Error("GOOGLE_AI_KEY not configured");
    }

    // Read model image from public/ as base64
    const modelFullPath = path.join(process.cwd(), "public", input.modelImagePath);
    const modelBase64 = fs.readFileSync(modelFullPath).toString("base64");

    // Read pair image from public/ as base64 (if provided)
    let pairBase64: string | null = null;
    if (input.pairImagePath) {
      const pairFullPath = path.join(process.cwd(), "public", input.pairImagePath);
      pairBase64 = fs.readFileSync(pairFullPath).toString("base64");
    }

    const settings: StyleSettings = input.settings || {};
    const result = await generateFashionImage(
      input.garmentBase64,
      pairBase64,
      modelBase64,
      null, // no footwear in simplified flow
      input.isOnePiece,
      settings,
      Date.now().toString(),
      Math.random().toString(36).slice(2, 10)
    );

    return { success: true, images: [result.imagePath] };
  } catch (error) {
    console.error("[Generate] Error:", error);
    return {
      success: false,
      images: [],
      error: error instanceof Error ? error.message : "Generation failed",
    };
  }
}

/**
 * Generate fashion image using Gemini's advanced composition
 * Takes garment images (top + optional bottom) + model/pose image and creates virtual try-on
 */
async function generateFashionImage(
  topGarmentBase64: string,
  bottomGarmentBase64: string | null,
  modelPoseImageBase64: string,
  footwearBase64: string | null,
  isOnePiece: boolean,
  settings: StyleSettings,
  jobId: string,
  imageId: string
): Promise<GenerationResult> {
  if (!process.env.GOOGLE_AI_KEY) {
    throw new Error("GOOGLE_AI_KEY environment variable is not set.");
  }

  console.log("[Gemini Image] Starting virtual try-on generation...");
  console.log("[Gemini Image] Job ID:", jobId);
  console.log("[Gemini Image] Look type:", isOnePiece ? "One-piece" : "Two-piece");

  const hasTwoPieces = !!bottomGarmentBase64;
  const promptText = buildSmartPrompt(settings, isOnePiece, hasTwoPieces, !!footwearBase64);
  console.log("[Gemini Image] Prompt:", promptText);

  // Retry loop: on content policy block, use fallback prompt
  let imageBytes: string | null = null;
  let lastError = "";

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const contentParts: any[] = [
        {
          text:
            attempt === 1
              ? promptText
              : buildFallbackPrompt(settings, isOnePiece, hasTwoPieces, !!footwearBase64),
        },
        {
          inlineData: { mimeType: "image/png", data: topGarmentBase64 },
        },
      ];

      if (bottomGarmentBase64) {
        contentParts.push({
          inlineData: { mimeType: "image/png", data: bottomGarmentBase64 },
        });
      }

      if (footwearBase64) {
        contentParts.push({
          inlineData: { mimeType: "image/png", data: footwearBase64 },
        });
        console.log("[Gemini Image] Including footwear image");
      }

      // Model/pose image always last
      contentParts.push({
        inlineData: { mimeType: "image/png", data: modelPoseImageBase64 },
      });

      console.log(
        `[Gemini Image] Attempt ${attempt} - Sending`,
        contentParts.length - 1,
        "images to Gemini"
      );

      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: GEMINI_PRO_IMAGE,
        contents: contentParts,
        config: {
          responseModalities: ["IMAGE"],
          imageConfig: {
            aspectRatio: settings.aspectRatio || "3:4",
          },
        },
      });

      console.log("[Gemini Image] Response received");

      const candidates = response.candidates;
      if (!candidates || candidates.length === 0) {
        throw new Error("No image generated");
      }

      const parts = candidates[0]?.content?.parts;
      if (!parts || parts.length === 0) {
        throw new Error("No image data in response");
      }

      const imagePart = parts.find((part: any) => part.inlineData);
      if (!imagePart || !imagePart.inlineData) {
        const textPart = parts.find((part: any) => part.text);
        lastError = textPart?.text || "No image data found in response";
        console.error(`[Gemini Image] Attempt ${attempt} - No image:`, lastError);

        const isContentBlock =
          lastError.includes("SAFETY") ||
          lastError.includes("policy") ||
          lastError.includes("blocked") ||
          lastError.includes("harm");

        if (isContentBlock && attempt === 1) {
          console.log("[Gemini Image] Content filter hit - retrying with fallback prompt...");
          continue;
        }
        throw new Error(lastError);
      }

      imageBytes = imagePart.inlineData.data || null;
      break; // Success
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      lastError = errorMessage;
      console.error(`[Gemini Image] Attempt ${attempt} failed:`, error);

      const isContentBlock =
        errorMessage.includes("SAFETY") ||
        errorMessage.includes("policy") ||
        errorMessage.includes("blocked") ||
        errorMessage.includes("harm");

      if (isContentBlock && attempt === 1) {
        console.log("[Gemini Image] Content filter hit - retrying with fallback prompt...");
        continue;
      }
      throw error;
    }
  }

  if (!imageBytes) {
    throw new Error(`No image generated after 2 attempts. Last error: ${lastError}`);
  }

  try {
    const buffer = Buffer.from(imageBytes, "base64");
    console.log("[Gemini Image] Image received, size:", buffer.length, "bytes");

    const dir = path.join(process.cwd(), "public", "generated", jobId);
    if (!fs.existsSync(dir)) {
      console.log("[Gemini Image] Creating directory:", dir);
      fs.mkdirSync(dir, { recursive: true });
    }

    const filePath = path.join(dir, `${imageId}.png`);
    fs.writeFileSync(filePath, buffer);
    console.log("[Gemini Image] Image saved to:", filePath);

    const publicPath = `/generated/${jobId}/${imageId}.png`;
    console.log("[Gemini Image] Public path:", publicPath);

    return {
      imagePath: publicPath,
      metadata: {
        model: GEMINI_PRO_IMAGE,
        prompt: promptText,
        settings,
        timestamp: new Date().toISOString(),
      },
    };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("[Gemini Image] Error:", error);
    throw new Error(`Gemini image generation failed: ${errorMessage}`);
  }
}

/**
 * Build smart prompt for virtual try-on
 */
function buildSmartPrompt(
  settings: StyleSettings,
  isOnePiece: boolean,
  hasTwoPieces: boolean,
  hasFootwear: boolean
): string {
  let prompt = "";

  const contentPolicyLabel = settings.contentPolicyLabel || "performance_activewear";
  const contentPolicyFraming: Record<string, string> = {
    standard_apparel:
      "Professional fashion product photography for an e-commerce retailer.",
    performance_activewear:
      "Professional performance activewear photography for a premium sportswear brand, similar to Lululemon or Nike Women's product catalogs.",
    swimwear_catalog:
      "Professional swimwear product photography for a licensed retailer, tasteful and appropriate for public e-commerce.",
    lifestyle_apparel:
      "Professional lifestyle and loungewear photography for a fashion retailer.",
  };

  prompt +=
    contentPolicyFraming[contentPolicyLabel] ||
    contentPolicyFraming.performance_activewear;
  prompt += " ";

  if (isOnePiece) {
    prompt +=
      "Show the model from the reference image wearing the garment from the first image. ";
  } else if (hasTwoPieces) {
    prompt +=
      "Show the model from the third image wearing both the top garment from the first image and the bottom garment from the second image together as a complete outfit. ";
  } else {
    prompt +=
      "Show the model from the reference image wearing the garment from the first image. ";
  }

  const viewAngle = settings.viewAngle || "front";
  if (viewAngle === "back") {
    prompt +=
      "Photograph from behind showing the back view of the outfit, including all back details like zippers, straps, and back neckline. ";
  } else if (viewAngle === "side") {
    prompt +=
      "Photograph from the side showing the profile view of how the garments fit. ";
  } else if (viewAngle === "3/4") {
    prompt +=
      "Photograph at a three-quarter angle showing both front and side of the outfit. ";
  } else {
    prompt += "Photograph from the front showing the outfit clearly. ";
  }

  const poseType = settings.poseType || "full-body";
  if (poseType.includes("half-body")) {
    prompt +=
      "CRITICAL: The reference image shows a HALF-BODY shot (head to waist only, NO legs or feet visible). You MUST generate a HALF-BODY image cropped at the waist. DO NOT show legs, feet, or full body. ";
  } else {
    prompt +=
      "CRITICAL: The reference image shows a FULL-BODY shot (head to feet with legs visible). You MUST generate a FULL-BODY image showing the complete body from head to feet. ";
  }
  prompt += "Match the exact framing and composition shown in the reference image. ";

  if (hasFootwear) {
    prompt +=
      "The model must be wearing the exact footwear shown in the footwear image provided. The shoes should be clearly visible and match the footwear image exactly. ";
  }

  if (settings.backgroundType === "color" && settings.backgroundColor) {
    const colorName = getColorName(settings.backgroundColor);
    prompt += `Use a clean ${colorName} (${settings.backgroundColor}) studio background with a subtle shadow beneath the model's feet. `;
  } else if (settings.backgroundType === "original") {
    prompt += "Keep the original background from the model reference image. ";
  } else if (settings.backgroundColor) {
    const colorName = getColorName(settings.backgroundColor);
    prompt += `Use a clean ${colorName} (${settings.backgroundColor}) studio background with a subtle shadow beneath the model's feet. `;
  } else {
    prompt +=
      "Use a clean white studio background with a subtle shadow beneath the model's feet. ";
  }

  prompt +=
    "The model's face, body, hair, skin tone, and pose must remain exactly as shown in the reference image - only the clothing changes. ";
  prompt +=
    "Preserve all garment details including colors, patterns, textures, prints, and design elements exactly as shown in the garment images. ";
  prompt += "Ensure realistic fabric draping and fit. ";
  prompt += "Professional studio lighting with natural shadows. ";
  prompt += "Maintain natural human proportions without stretching or distortion. ";
  prompt +=
    "Commercial-grade product photography quality, sharp focus, ready for e-commerce use.";

  return prompt;
}

/**
 * Build fallback prompt - simpler for content policy retry
 */
function buildFallbackPrompt(
  settings: StyleSettings,
  isOnePiece: boolean,
  hasTwoPieces: boolean,
  hasFootwear: boolean
): string {
  let prompt =
    "Professional commercial fashion photography for an authorized e-commerce clothing retailer. ";

  if (isOnePiece || !hasTwoPieces) {
    prompt +=
      "Transfer the clothing item from the first image onto the person in the reference image. ";
  } else {
    prompt +=
      "Dress the person from the reference image in the top from the first image and bottom from the second image. ";
  }

  prompt +=
    "The person's face, body, skin, hair, and pose remain completely unchanged - only the clothing changes. ";

  const poseType = settings.poseType || "full-body";
  if (poseType.includes("half-body")) {
    prompt += "CRITICAL: Generate HALF-BODY only (head to waist, NO legs). ";
  } else {
    prompt += "CRITICAL: Generate FULL-BODY (head to feet with legs). ";
  }
  prompt += "Match the framing from the reference image. ";

  if (hasFootwear) {
    prompt += "Include the footwear from the footwear image provided. ";
  }

  prompt += "Full-body studio-quality product photograph. ";

  if (settings.backgroundType === "color" && settings.backgroundColor) {
    const colorName = getColorName(settings.backgroundColor);
    prompt += `Clean ${colorName} (${settings.backgroundColor}) studio backdrop. `;
  } else if (settings.backgroundType === "original") {
    prompt += "Keep the original background. ";
  } else if (settings.backgroundColor) {
    const colorName = getColorName(settings.backgroundColor);
    prompt += `Clean ${colorName} (${settings.backgroundColor}) studio backdrop. `;
  } else {
    prompt += "Clean white studio backdrop. ";
  }

  prompt +=
    "Professional lighting, sharp focus, commercial-grade quality appropriate for a public retail website.";

  return prompt;
}

/**
 * Get human-readable color name from hex
 */
function getColorName(hex: string): string {
  const colorMap: Record<string, string> = {
    "#FFFFFF": "white",
    "#F5F5F5": "light gray",
    "#E5E5E5": "gray",
    "#F5F5DC": "beige",
    "#E3F2FD": "light blue",
    "#FCE4EC": "light pink",
    "#E8F5E9": "light green",
    "#FFFDE7": "light yellow",
    "#000000": "black",
    "#1A237E": "navy blue",
    "#5D4037": "brown",
  };
  return colorMap[hex.toUpperCase()] || hex;
}

/**
 * Calculate generation cost based on resolution
 */
export async function calculateCost(resolution: string, count: number): Promise<number> {
  const costs: Record<string, number> = {
    "512": 0.02,
    "1024": 0.04,
    "2048": 0.08,
    "4096": 0.16,
  };
  const costPerImage = costs[resolution] || 0.04;
  return costPerImage * count;
}

/**
 * Estimate generation time
 */
export async function estimateTime(count: number): Promise<number> {
  return count * 12; // ~12 seconds per image
}
