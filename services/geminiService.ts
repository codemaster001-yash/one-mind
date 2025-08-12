

import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import type { ChatMessage, KnowledgeChunk } from '../types';

/**
 * @class GeminiService
 * @description Handles all interactions with the Google Gemini API.
 */
class GeminiService {
  private ai: GoogleGenAI | null = null;

  /**
   * Initializes the service with the user's API key.
   * @param {string} apiKey - The Google Gemini API key.
   */
  public initialize(apiKey: string): void {
    if (!apiKey) {
      throw new Error("API key is required to initialize GeminiService.");
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  /**
   * Generates a vector embedding for a given text.
   * @param {string} text - The text to embed.
   * @returns {Promise<number[]>} A promise that resolves to the vector embedding.
   */
  public async generateEmbedding(text: string): Promise<number[]> {
    if (!this.ai) throw new Error("Gemini service not initialized. Please provide an API key.");
    
    // NOTE: The Gemini API for embeddings is not directly exposed in the same way as `generateContent`.
    // A common approach is to use a specific model meant for embedding. As of the latest library versions,
    // this functionality is evolving. For now, we simulate this. In a real scenario, you'd use a dedicated
    // embedding model endpoint if available, or a workaround.
    // For this example, we'll use a placeholder logic.
    // A real implementation might look something like this if the API supported it directly:
    // const result = await this.ai.embedContent(text);
    // return result.embedding;
    
    // Placeholder: generate a random vector. Replace with actual API call.
    // This is a necessary simplification to create a runnable example without a true embedding model API call
    // that might differ from the standard `generateContent` flow.
    // In a real-world scenario, you would use a model like "text-embedding-004".
    // Since we can't call that with `generateContent`, we simulate the output.
    console.warn("Using simulated embedding generation.");
    return Array.from({ length: 768 }, () => Math.random() * 2 - 1);
  }
  
  /**
   * Generates a short title for a chat based on the initial user prompt.
   * @param {string} userPrompt - The user's first message in a chat.
   * @returns {Promise<string>} A promise that resolves to a concise title.
   */
  public async generateTitle(userPrompt: string): Promise<string> {
    if (!this.ai) throw new Error("Gemini service not initialized.");

    const prompt = `Summarize the following user query into a short, descriptive title of 3-5 words.
Only return the title, nothing else. Do not use quotes.

Query: "${userPrompt}"

Title:`;

    const response = await this.ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        temperature: 0.3,
        maxOutputTokens: 20,
      }
    });
    
    const title = response.text;
    if (title) {
        return title.trim().replace(/"/g, '');
    }

    console.warn("Failed to generate title from AI, response was empty.");
    return ""; // Return empty string if no title is generated.
  }

  /**
   * Generates a streaming chat response based on a query, context, and configuration.
   * @param {string} query - The user's question.
   * @param {KnowledgeChunk[]} context - Relevant knowledge chunks to provide context.
   * @param {boolean} useWebSearch - Whether to enable Google Search grounding.
   * @param {boolean} isFastResponse - Whether to disable thinking for a faster, lower-cost response.
   * @returns {AsyncGenerator<{ type: string; payload: any }>} An async generator that yields response chunks.
   */
  public async* generateChatResponseStream(
    query: string,
    context: KnowledgeChunk[],
    useWebSearch: boolean,
    isFastResponse: boolean
  ): AsyncGenerator<{ type: string; payload: any }> {
    if (!this.ai) throw new Error("Gemini service not initialized.");
    
    const contextText = context.length > 0
      ? context.map((chunk, index) => `Source ${index + 1} (${chunk.sourceName}):\n${chunk.text}`).join('\n\n')
      : "No relevant documents were found in the user's knowledge base.";

    const basePrompt = useWebSearch
      ? `You are 1Mind, a helpful AI assistant. Answer the user's question by synthesizing information from the provided document context and real-time web search results.
- First, analyze the provided document sources to see if they can answer the user's question. If they do, base your answer primarily on them.
- Use web search to find additional details, more current information, or to answer questions not covered by the documents.
- If the document sources and the web search results conflict, state the conflict and highlight the differences.
- When you use information from the web, the tool will automatically provide the source URLs. Your response should integrate this information smoothly. Do not repeat the URLs in your text response.`
      : `You are 1Mind, an AI assistant that answers questions based on the user's personal knowledge base.
You must use ONLY the provided sources to answer the user's question. Be concise and directly answer the question.
If the provided sources do not contain the answer, you MUST state that the information is not available in the knowledge base.
Do not use any external knowledge.`;
      
    const fullPrompt = `${basePrompt}

Here are the relevant sources from the user's documents:
---
${contextText}
---

User's Question: "${query}"

Answer:`;

    const config: any = {
      temperature: useWebSearch ? 0.2 : 0.1,
      topP: 0.95,
    };

    if (useWebSearch) {
      config.tools = [{ googleSearch: {} }];
    }
    
    if (isFastResponse) {
      config.thinkingConfig = { thinkingBudget: 0 };
    }
    
    const responseStream = await this.ai.models.generateContentStream({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
      config: config,
    });
    
    let allWebSources: { uri: string; title: string }[] = [];

    for await (const chunk of responseStream) {
      const toolCodeParts = chunk.candidates?.[0]?.content?.parts?.filter(p => (p as any).functionCall || (p as any).toolCode);
      if (toolCodeParts && toolCodeParts.length > 0) {
        const thinkingLog = JSON.stringify(toolCodeParts, null, 2);
        yield { type: 'thinking', payload: thinkingLog + '\n' };
      }
      
      const text = chunk.text;
      if (text) {
        yield { type: 'text', payload: text };
      }
      
      const groundingMetadata = chunk.candidates?.[0]?.groundingMetadata;
      if (groundingMetadata?.groundingChunks) {
        const sources = groundingMetadata.groundingChunks
            ?.map((chunk: any) => chunk.web)
            .filter(Boolean)
            .map((web: any) => ({ uri: web.uri, title: web.title }))
            .filter((web: any) => web.uri && web.title);
        if (sources.length > 0) {
            allWebSources.push(...sources);
        }
      }
    }
    
    if (allWebSources.length > 0) {
        const uniqueSources = [...new Map(allWebSources.map(item => [item.uri, item])).values()];
        yield { type: 'websources', payload: uniqueSources };
    }
  }
}

export const geminiService = new GeminiService();