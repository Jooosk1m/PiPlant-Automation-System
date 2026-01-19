
import { GoogleGenAI, Type } from "@google/genai";
import { HealthStatus, AnalysisResult, ChatMessage } from "./types";

// Fix: Initializing GoogleGenAI with API_KEY strictly from process.env per guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzePlantImage = async (base64Image: string): Promise<AnalysisResult> => {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    As a professional botanist and plant pathology expert, analyze this plant leaf image.
    Provide a detailed health assessment including:
    1. Common name and Scientific identification (Genus species) of the plant.
    2. Botanical Family.
    3. Health Status (Healthy, Nutrient Deficiency, Disease, or Stress).
    4. Visual feature analysis (color patterns, chlorophyll estimation, yellowing/browning).
    5. Vigor Score: Compute an overall vigor percentage (0-100) based on foliage density, color vibrancy, and lack of damage.
    6. Insect Count: Count the number of visible insects, larvae, or pests on the leaves.
    7. Actionable recovery recommendations.
  `;

  const response = await ai.models.generateContent({
    model: model,
    contents: [
      {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: prompt }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          plantType: { type: Type.STRING },
          scientificName: { type: Type.STRING },
          family: { type: Type.STRING },
          status: { type: Type.STRING, enum: Object.values(HealthStatus) },
          confidence: { type: Type.NUMBER },
          detailedAnalysis: { type: Type.STRING },
          vigorScore: { type: Type.NUMBER, description: "Overall plant vigor from 0 to 100" },
          insectCount: { type: Type.NUMBER, description: "Total count of visible insects/pests" },
          colorAnalysis: {
            type: Type.OBJECT,
            properties: {
              dominantColor: { type: Type.STRING },
              chlorophyllEstimate: { type: Type.NUMBER },
              yellowingFactor: { type: Type.NUMBER },
              browningFactor: { type: Type.NUMBER }
            },
            required: ["dominantColor", "chlorophyllEstimate", "yellowingFactor", "browningFactor"]
          },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                priority: { type: Type.STRING },
                category: { type: Type.STRING }
              },
              required: ["title", "description", "priority", "category"]
            }
          }
        },
        required: ["plantType", "scientificName", "family", "status", "confidence", "detailedAnalysis", "colorAnalysis", "recommendations", "vigorScore", "insectCount"]
      }
    }
  });

  const data = JSON.parse(response.text);

  return {
    id: Math.random().toString(36).substr(2, 9),
    timestamp: Date.now(),
    imageUrl: `data:image/jpeg;base64,${base64Image}`,
    status: data.status as HealthStatus,
    confidence: data.confidence,
    plantType: data.plantType,
    scientificName: data.scientificName,
    family: data.family,
    analysis: data.detailedAnalysis,
    colorData: data.colorAnalysis,
    recommendations: data.recommendations,
    vigorScore: data.vigorScore,
    insectCount: data.insectCount
  };
};

export const startBotanistChat = async (diagnosis: AnalysisResult, history: ChatMessage[]) => {
  const model = "gemini-3-flash-preview";
  const chat = ai.chats.create({
    model: model,
    config: {
      systemInstruction: `You are an AI Botanist specialized in plant pathology. 
      The user is asking about a specific plant diagnosis they just received.
      Context:
      Plant: ${diagnosis.plantType} (${diagnosis.scientificName})
      Status: ${diagnosis.status}
      Vigor: ${diagnosis.vigorScore}%
      Insects Detected: ${diagnosis.insectCount}
      Diagnosis: ${diagnosis.analysis}
      Recommendations already given: ${diagnosis.recommendations.map(r => r.title).join(', ')}.
      
      Provide helpful, scientifically accurate, yet accessible advice. If they ask about recovery, be encouraging but realistic.`
    }
  });

  return chat;
};
