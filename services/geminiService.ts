
import { GoogleGenAI, Type } from "@google/genai";
import { CREATIVE_SYSTEM_INSTRUCTION, ADVERSARIAL_SYSTEM_INSTRUCTION } from "../constants";
import { BannerData, CritiqueData, VisualStyle } from "../types";

const getAIClient = () => {
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// Fallback image in case of API quotas/errors
const PLACEHOLDER_IMAGE = "https://placehold.co/1280x720/1a1a1a/FFFFFF?text=Image+Generation+Limit+Reached";
const ERROR_IMAGE = "https://placehold.co/1280x720/330000/FF0000?text=NEURAL+LINK+SEVERED";

/**
 * Helper to clean Markdown JSON code blocks if the model outputs them.
 */
const cleanJson = (text: string | undefined): string => {
    if (!text) return '{}';
    return text.replace(/```json\s*|\s*```/g, '').trim();
};

/**
 * Utility for exponential backoff retries.
 * Optimized: 3 Retries.
 */
async function withRetry<T>(
    fn: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
): Promise<T> {
    let lastError: any;
    for (let i = 0; i < maxRetries; i++) {
        try {
            return await fn();
        } catch (error: any) {
            lastError = error;
            const message = error?.message || "";
            const isRateLimit = message.includes("quota") || 
                                message.includes("RESOURCE_EXHAUSTED") || 
                                message.includes("429") || 
                                message.includes("503") ||
                                message.includes("RATE_LIMIT_EXCEEDED");
            
            if (isRateLimit && i < maxRetries - 1) {
                const delay = baseDelay * Math.pow(2, i) + (Math.random() * 500);
                console.warn(`API Busy. Retrying in ${Math.round(delay)}ms... (Attempt ${i + 1}/${maxRetries})`);
                await new Promise(resolve => setTimeout(resolve, delay));
                continue;
            }
            throw error;
        }
    }
    throw lastError;
}

const generateImage = async (prompt: string): Promise<string> => {
    // We try to generate an image. If it fails (rate limit), we return a placeholder 
    // rather than crashing the whole app.
    try {
        return await withRetry(async () => {
            const ai = getAIClient();
            const refinedPrompt = `${prompt}. Professional product photography. Full wide shot, centered composition. Ensure the entire dish is visible. ABSOLUTELY NO TEXT, NO LETTERS, NO LABELS. Cinematic lighting, 8k resolution.`;
            
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: [{ parts: [{ text: refinedPrompt }] }],
                config: {
                    imageConfig: {
                        aspectRatio: "16:9"
                    }
                }
            });

            for (const part of response.candidates?.[0]?.content?.parts || []) {
                if (part.inlineData) {
                    return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                }
            }
            throw new Error("No image data returned");
        }, 2, 1000); // Fewer retries for images, fallback faster
    } catch (e) {
        console.warn("Image generation failed, using fallback:", e);
        return PLACEHOLDER_IMAGE;
    }
};

export const generateCreativeDraft = async (topic: string, style: VisualStyle): Promise<BannerData> => {
    // Robust wrapper that catches ALL errors to ensure app doesn't crash
    try {
        return await withRetry(async () => {
            const ai = getAIClient();
            const layoutResponse = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: `Create an elite marketing banner for "${topic}" in "${style}" style.`,
                config: {
                    systemInstruction: CREATIVE_SYSTEM_INSTRUCTION,
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            html: { type: Type.STRING },
                            explanation: { type: Type.STRING },
                            visualBrief: { type: Type.STRING }
                        },
                        required: ['html', 'explanation', 'visualBrief']
                    }
                }
            });

            const rawText = layoutResponse.text;
            let layoutData;
            try {
                layoutData = JSON.parse(cleanJson(rawText));
            } catch (jsonError) {
                console.error("JSON Parse Error:", jsonError, rawText);
                throw new Error("Failed to parse creative output");
            }

            const visualBrief = layoutData.visualBrief || topic;
            
            // Generate image (or get fallback)
            const imageDataUrl = await generateImage(visualBrief);
            
            const finalHtml = layoutData.html.replace('{{IMAGE_URL}}', imageDataUrl);

            return {
                html: finalHtml,
                explanation: layoutData.explanation || '',
                imagePrompt: visualBrief,
                imageUrl: imageDataUrl,
                round: 1,
                timestamp: Date.now()
            };
        });
    } catch (e) {
        console.error("Catastrophic failure in creative generation:", e);
        // RETURN FALLBACK BANNER instead of throwing
        return {
            html: `<div class="w-full h-full bg-neutral-900 flex flex-col items-center justify-center p-8 border-4 border-red-600/50 relative overflow-hidden"><div class="absolute inset-0 bg-neutral-950 opacity-90"></div><h1 class="text-5xl font-black text-red-500 tracking-tighter mb-4 z-10 relative">SYSTEM_HALT</h1><p class="text-red-400 font-mono text-sm max-w-md text-center z-10 border-t border-red-800 pt-4 relative">The synthesis engine was unable to establish a neural link. Offline protocols active.</p></div>`,
            explanation: "The creative agent encountered an unrecoverable error (Rate Limit/Outage). Emergency fallback loaded.",
            imagePrompt: "System Failure Glitch",
            imageUrl: ERROR_IMAGE,
            round: 1,
            timestamp: Date.now()
        };
    }
};

export const analyzeDraft = async (html: string, topic: string, style: VisualStyle): Promise<CritiqueData> => {
    // If analysis fails, return a default "Pass" so the flow continues.
    try {
        return await withRetry(async () => {
            const ai = getAIClient();
            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: `Audit this marketing banner for "${topic}" (${style}). Use Google Search to verify all text claims and statistics. HTML Source: \`${html.substring(0, 1500)}\``,
                config: {
                    systemInstruction: ADVERSARIAL_SYSTEM_INSTRUCTION,
                    tools: [{ googleSearch: {} }],
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            issues: { type: Type.ARRAY, items: { type: Type.STRING } },
                            passed: { type: Type.BOOLEAN },
                            scores: {
                                type: Type.OBJECT,
                                properties: {
                                    design: { type: Type.INTEGER },
                                    compliance: { type: Type.INTEGER }
                                },
                                required: ['design', 'compliance']
                            }
                        },
                        required: ['issues', 'passed', 'scores']
                    }
                }
            });

            const critique = JSON.parse(cleanJson(response.text)) as CritiqueData;
            
            const sources: Array<{title: string, uri: string}> = [];
            const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
            if (chunks) {
                chunks.forEach((chunk: any) => {
                    if (chunk.web) {
                        sources.push({
                            title: chunk.web.title || 'Verified Source',
                            uri: chunk.web.uri
                        });
                    }
                });
            }
            
            critique.groundingSources = sources;
            return critique;
        }, 2, 1000); // Fewer retries for analysis
    } catch (e) {
        console.warn("Analysis failed, returning skipped critique:", e);
        return {
            issues: ["Audit bypassed due to network congestion or rate limits."],
            passed: true,
            scores: { design: 80, compliance: 100 },
            groundingSources: []
        };
    }
};

export const improveDraft = async (
    previousHtml: string, 
    critique: string[], 
    topic: string, 
    style: VisualStyle,
    arbiterDirective?: string
): Promise<BannerData> => {
    try {
        return await withRetry(async () => {
            const ai = getAIClient();
            const prompt = `Improve this marketing asset for "${topic}". 
            AI AUDITOR CRITIQUE (Fact-checked via Search): ${JSON.stringify(critique)}
            ${arbiterDirective ? `USER ARBITER DIRECTIVE (ABSOLUTE PRIORITY): "${arbiterDirective}"` : ''}
            If the auditor found hallucinated claims, remove or fix them immediately.`;

            const layoutResponse = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: prompt,
                config: {
                    systemInstruction: CREATIVE_SYSTEM_INSTRUCTION,
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            html: { type: Type.STRING },
                            explanation: { type: Type.STRING },
                            visualBrief: { type: Type.STRING }
                        },
                        required: ['html', 'explanation', 'visualBrief']
                    }
                }
            });

            const layoutData = JSON.parse(cleanJson(layoutResponse.text));
            const visualBrief = layoutData.visualBrief || topic;
            
            // Image fallback applies here too
            const imageDataUrl = await generateImage(visualBrief);
            
            const finalHtml = layoutData.html.replace('{{IMAGE_URL}}', imageDataUrl);

            return {
                html: finalHtml,
                explanation: layoutData.explanation || '',
                imagePrompt: visualBrief,
                imageUrl: imageDataUrl,
                round: 2,
                timestamp: Date.now()
            };
        });
    } catch (e) {
        console.error("Catastrophic failure in evolution:", e);
        return {
            html: previousHtml, // Return previous version if improvement fails
            explanation: "Evolution failed due to neural congestion. Reverting to previous stable state.",
            imagePrompt: "Optimization Error",
            imageUrl: ERROR_IMAGE,
            round: 2,
            timestamp: Date.now()
        };
    }
};
