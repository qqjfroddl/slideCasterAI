import { GoogleGenAI, Modality, GenerateContentResponse } from "@google/genai";
import { Audience, ScriptLength, Voice, Speed } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Helper: Exponential backoff for retrying requests
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  retries = 3,
  delay = 2000,
  factor = 2
): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    // Check for 429 (Resource Exhausted) or 503 (Service Unavailable)
    const isRateLimit = error?.status === 429 || error?.code === 429 || error?.message?.includes('429') || error?.status === 'RESOURCE_EXHAUSTED';
    const isServerOverload = error?.status === 503;

    if (retries > 0 && (isRateLimit || isServerOverload)) {
      console.warn(`Gemini API Quota/Rate Limit hit. Retrying in ${delay}ms... (${retries} retries left)`);
      await sleep(delay);
      return retryWithBackoff(fn, retries - 1, delay * factor, factor);
    }
    throw error;
  }
}

export const generateScriptForSlide = async (
  slideTitle: string,
  audience: Audience,
  length: ScriptLength,
  context?: string,
  imageData?: string // Base64 image data string
): Promise<string> => {
  if (!apiKey) {
    console.warn("No API Key provided. Returning mock data.");
    return `[데모 모드] API 키가 없습니다. 실제 환경에서는 Gemini가 "${slideTitle}" 슬라이드의 이미지를 분석하여 ${audience} 대상을 위한 한국어 대본을 생성합니다.`;
  }

  let extraLengthInstruction = "";
  if (length === ScriptLength.Short) {
      extraLengthInstruction = "CRITICAL: The user wants a VERY SHORT script. Limit to 1-2 sentences maximum. Just the core takeaway. Do not describe details. Keep it under 15 seconds.";
  }

  const promptText = `
    You are an expert educational scriptwriter. 
    Analyze the provided slide image and write a presentation script for it.
    
    Slide Title Reference: "${slideTitle}"
    Context: ${context || 'General presentation'}
    Target Audience: ${audience}
    Desired Length: ${length}
    ${extraLengthInstruction}
    
    Instructions:
    1. Focus on the visual content of the slide (charts, bullets, text).
    2. Adapt the tone to the target audience.
    3. Keep the timing appropriate for the desired length.
    4. Output ONLY the spoken script text. No stage directions, no markdown formatting like **bold**.
    5. **MUST WRITE IN KOREAN (한국어).**
  `;

  try {
    const parts: any[] = [{ text: promptText }];

    // If we have image data, add it to the prompt parts
    if (imageData) {
        // Remove data URL prefix if present (data:image/jpeg;base64,)
        const base64Data = imageData.split(',')[1] || imageData;
        parts.push({
            inlineData: {
                mimeType: 'image/jpeg',
                data: base64Data
            }
        });
    }

    const response = await retryWithBackoff<GenerateContentResponse>(() => ai.models.generateContent({
      model: 'gemini-3-flash-preview', 
      contents: {
          parts: parts
      },
    }));
    return response.text || "";
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    // Return a user-friendly message if quota is exhausted after retries
    if (error?.status === 429 || error?.code === 429 || error?.message?.includes('429')) {
       return `(오류: API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.)`;
    }
    // Return the actual error message to help the user debug
    return `대본 생성 오류: ${error instanceof Error ? error.message : "알 수 없는 오류"}. API 키를 확인해주세요.`;
  }
};

export const rewriteScript = async (
  currentScript: string,
  instruction: string
): Promise<string> => {
   if (!apiKey) return currentScript + " (재작성됨)";

   const prompt = `
    Rewrite the following script based on this instruction: "${instruction}".
    
    Original Script: "${currentScript}"
    
    Instructions:
    1. Output ONLY the spoken script text.
    2. **MUST WRITE IN KOREAN (한국어).**
   `;

   try {
    const response = await retryWithBackoff<GenerateContentResponse>(() => ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
    }));
    return response.text || currentScript;
   } catch (error) {
       console.error("Gemini API Rewrite Error:", error);
       return currentScript;
   }
}

export const generateSpeech = async (text: string, voice: Voice = 'Kore', speed: Speed = Speed.Normal): Promise<string | null> => {
    if (!apiKey || !text) return null;

    try {
        // NOTE: gemini-2.5-flash-preview-tts does not support systemInstruction in the config and returns 500.
        // We instruct the model via the prompt text instead.
        let speedInstruction = "";
        if (speed === Speed.Slow) {
            speedInstruction = "Read this slowly and distinctly.";
        } else if (speed === Speed.Fast) {
            speedInstruction = "Read this quickly and efficiently.";
        } else {
            speedInstruction = "Read this in a consistent, calm, and clear educational tone.";
        }

        const styledText = `${speedInstruction} : ${text}`;

        const response = await retryWithBackoff<GenerateContentResponse>(() => ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: styledText }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: voice },
                    },
                },
            },
        }));
        
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        return base64Audio || null;

    } catch (error) {
        console.error("Gemini TTS Error:", error);
        throw error;
    }
}