import { MediaType, GeneratedContent, ThemeType, WorldAnalysis } from "../types";

/**
 * Puter.js AI Service
 * Provides free AI access using Puter's "User Pays" model
 * No API keys required!
 */

// Ensure Puter is available
const waitForPuter = (): Promise<void> => {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.puter) {
      resolve();
    } else {
      const checkPuter = setInterval(() => {
        if (typeof window !== 'undefined' && window.puter) {
          clearInterval(checkPuter);
          resolve();
        }
      }, 100);
    }
  });
};

// 1. Prompt Enhancer using Puter.js
export const enhanceUserPrompt = async (originalPrompt: string): Promise<string> => {
  await waitForPuter();

  try {
    const enhancedPrompt = `You are a world-building expert. Rewrite the following user prompt into a highly detailed, cinematic, and immersive description suitable for generating a photorealistic 3D environment and video background.
      
User Prompt: "${originalPrompt}"
      
Requirements:
- Describe the lighting (e.g., golden hour, neon noir, bioluminescent, overcast).
- Describe the ground texture (e.g., wet asphalt with puddles, mossy rocks, red sand dunes).
- Describe the atmosphere (e.g., thick fog, falling ash, crystal clear, humid mist).
- Describe specific objects in the scene (e.g., towering skyscrapers, ancient oak trees, floating monoliths).
- Keep it under 60 words.
- Return ONLY the enhanced description.`;

    const enhanced = await puter.ai.chat(enhancedPrompt, {
      model: "gemini-1.5-flash", // Using stable Gemini model
      temperature: 0.7,
    });

    console.log("Enhanced Prompt:", enhanced);
    return enhanced.trim();
  } catch (error) {
    console.warn("Prompt enhancement failed, using original.", error);
    return originalPrompt;
  }
};

// 2. Creative Prompt Generator
export const generateCreativePrompt = async (): Promise<string> => {
  await waitForPuter();

  try {
    const prompt = "Generate a single, short, vivid, and highly visual description of a unique sci-fi or fantasy world. Focus on lighting, colors, and atmosphere. Maximum 25 words. Do not include quotes.";

    const result = await puter.ai.chat(prompt, {
      model: "gemini-1.5-flash",
      temperature: 0.9,
    });

    return result.trim();
  } catch (error) {
    console.error("Failed to generate creative prompt:", error);
    return "A futuristic cyberpunk city with neon lights reflecting in rain puddles.";
  }
};

// 3. World Analysis
const analyzeWorldRequest = async (prompt: string): Promise<WorldAnalysis> => {
  await waitForPuter();

  try {
    const analysisPrompt = `Analyze the following world description and classify it strictly into one of the allowed themes. Return a JSON object describing its visual properties for a 3D engine.
      
Description: "${prompt}"
      
Output Schema (JSON only, no markdown):
{
  "theme": "NATURE" | "CITY" | "DESERT" | "ALIEN" | "SNOW",
  "groundColor": "Hex color code matching the terrain description (e.g., #2d3a25 for grass, #1a1a1a for asphalt). CRITICAL: This must match the bottom of the skybox.",
  "fogColor": "Hex color code for the atmosphere/horizon. CRITICAL: This must blend perfectly with the skybox color.",
  "lightColor": "Hex color code for lights/glow/bioluminescence",
  "skyColor": "Hex color code for clouds",
  "density": "HIGH" | "MEDIUM" | "LOW"
}
      
Rules:
- If it mentions buildings, streets, neon, cyberpunk, or architecture, choose "CITY".
- If it mentions sand, dunes, canyons, or mars, choose "DESERT".
- If it mentions ice, snow, winter, or tundra, choose "SNOW".
- If it mentions crystals, space, purple, or weird shapes, choose "ALIEN".
- Only choose "NATURE" for forests, jungles, meadows, or plains.
      
Example:
{"theme": "CITY", "groundColor": "#050505", "fogColor": "#0a0a0a", "lightColor": "#00ffff", "skyColor": "#222222", "density": "HIGH"}

Return ONLY the JSON object, no other text.`;

    const response = await puter.ai.chat(analysisPrompt, {
      model: "gemini-1.5-flash", // Switch to stable model
      temperature: 0.1, // Lower temperature for more deterministic output
    });

    // Robust JSON extraction
    let jsonText = response.trim();
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonText = jsonMatch[0];
    }

    const data = JSON.parse(jsonText) as WorldAnalysis;

    // Validate fields with fallbacks
    return {
      theme: data.theme || 'NATURE',
      groundColor: data.groundColor || '#1a221a',
      fogColor: data.fogColor || '#1a221a',
      lightColor: data.lightColor || '#ffffff',
      skyColor: data.skyColor || '#cccccc',
      density: data.density || 'MEDIUM'
    };

  } catch (error) {
    console.warn("World analysis failed, defaulting to basic settings", error);
    return {
      theme: 'NATURE',
      groundColor: '#1a221a',
      fogColor: '#1a221a',
      lightColor: '#ffffff',
      skyColor: '#ffffff',
      density: 'MEDIUM'
    };
  }
};

// 4. Main World Content Generator
export const generateWorldContent = async (originalPrompt: string): Promise<GeneratedContent> => {
  await waitForPuter();

  // 1. Enhance the prompt first
  const enhancedPrompt = await enhanceUserPrompt(originalPrompt);

  // 2. Start world analysis in parallel
  const analysisPromise = analyzeWorldRequest(enhancedPrompt);

  // 3. Generate image using Puter.js
  // Note: Puter.js provides txt2img for image generation
  // For now, we'll use Pollinations.ai API which is free and doesn't require auth
  try {
    const imagePrompt = `Equirectangular 360 degree panoramic view of ${enhancedPrompt}. Seamless, 8k resolution, highly detailed, photorealistic, wide angle, vr environment texture.`;

    // Use Pollinations.ai for free image generation (no auth required)
    const encodedPrompt = encodeURIComponent(imagePrompt);
    const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1920&height=1080&nologo=true&enhance=true`;

    const analysis = await analysisPromise;

    return {
      url: imageUrl,
      type: MediaType.IMAGE,
      prompt: enhancedPrompt,
      analysis
    };

  } catch (error: any) {
    console.error("Image generation failed:", error);
    throw new Error("Could not generate world. Please try again.");
  }
};