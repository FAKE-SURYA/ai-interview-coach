
import { GoogleGenAI, Type } from '@google/genai';
import type { Feedback } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const questionGenerationModel = 'gemini-2.5-flash';
const feedbackModel = 'gemini-2.5-pro';

export const generateInterviewQuestions = async (jobRole: string): Promise<string[]> => {
    try {
        const response = await ai.models.generateContent({
            model: questionGenerationModel,
            contents: `You are an expert interviewer. Generate 5 diverse interview questions (mix of technical and behavioral) for a '${jobRole}' position.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        questions: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.STRING
                            }
                        }
                    }
                }
            }
        });

        const jsonText = response.text.trim();
        const result = JSON.parse(jsonText);
        
        if (result && Array.isArray(result.questions)) {
            return result.questions;
        } else {
            throw new Error("Invalid format for generated questions.");
        }
    } catch (error) {
        console.error("Error generating interview questions:", error);
        throw new Error("Could not generate questions from the API.");
    }
};

export const analyzeAnswer = async (question: string, answer: string, jobRole: string): Promise<Feedback> => {
    try {
        const prompt = `
            As an expert interview coach for a '${jobRole}' role, analyze the following answer to the interview question.
            Provide constructive, concise feedback focusing on these areas:
            1. Clarity and Conciseness: Is the answer easy to understand and to the point?
            2. Technical Accuracy: Is the technical information correct and relevant (if applicable)?
            3. Completeness (STAR method): For behavioral questions, does the answer follow a structured approach like STAR (Situation, Task, Action, Result)? Mention if it does or how it could.
            4. Overall Impression: Give a brief, overall summary and a key suggestion for improvement.

            Question: "${question}"
            User's Answer: "${answer}"
        `;

        const response = await ai.models.generateContent({
            model: feedbackModel,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        clarity: { type: Type.STRING, description: "Feedback on clarity and conciseness." },
                        accuracy: { type: Type.STRING, description: "Feedback on technical accuracy." },
                        completeness: { type: Type.STRING, description: "Feedback on structure, like the STAR method." },
                        overall: { type: Type.STRING, description: "Overall impression and key suggestion." }
                    },
                    required: ["clarity", "accuracy", "completeness", "overall"]
                }
            }
        });

        const jsonText = response.text.trim();
        return JSON.parse(jsonText) as Feedback;

    } catch (error) {
        console.error("Error analyzing answer:", error);
        throw new Error("Could not analyze the answer using the API.");
    }
};
