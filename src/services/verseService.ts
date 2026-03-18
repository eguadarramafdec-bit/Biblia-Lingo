import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function fetchVerse(reference: string, version: string = 'Reina Valera 1960'): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Dame únicamente el texto del versículo bíblico "${reference}" en la versión ${version}. No incluyas comillas, ni la referencia, ni introducciones, ni explicaciones. Solo el texto puro del versículo.`,
      config: {
        temperature: 0.1,
      }
    });
    
    return response.text?.trim() || "No se pudo encontrar el versículo.";
  } catch (error) {
    console.error("Error fetching verse:", error);
    throw new Error("Error al buscar el versículo. Intenta de nuevo.");
  }
}
