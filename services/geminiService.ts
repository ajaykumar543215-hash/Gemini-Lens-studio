import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.API_KEY || '';

// Initialize client securely
const ai = new GoogleGenAI({ apiKey: API_KEY });

export async function editImageWithGemini(
  base64Image: string,
  prompt: string,
  onStream?: (text: string) => void
): Promise<string | null> {
  try {
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');

    const model = 'gemini-2.5-flash-image';
    
    // We send the image and the text prompt.
    // The "annotation" is baked into the image by the Canvas before calling this service 
    // if the user chose to include it.
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: cleanBase64
            }
          },
          {
            text: prompt
          }
        ]
      }
    });

    if (!response || !response.candidates || response.candidates.length === 0) {
      throw new Error("No response from Gemini");
    }

    const content = response.candidates[0].content;
    
    // Parse response for image
    // Gemini 2.5 Flash Image returns image in parts
    if (content.parts) {
      for (const part of content.parts) {
        if (part.inlineData && part.inlineData.data) {
          // Found the image
          return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No image generated in response");

  } catch (error) {
    console.error("Gemini Service Error:", error);
    throw error;
  }
}