



import { v4 as uuidv4 } from 'uuid';
import { db } from './dbService';
import { geminiService } from './geminiService';
import { fileProcessor } from './fileProcessor';
import type { KnowledgeSource, KnowledgeChunk, ChatMessage } from '../types';

const TOP_K = 5; // Number of relevant chunks to retrieve

/**
 * @class RagService
 * @description Orchestrates the entire RAG pipeline from ingestion to querying.
 */
class RagService {
  /**
   * Generates text chunks and their embeddings from a raw text string.
   * This method performs the CPU/network-intensive work and does NOT interact with the database.
   * @private
   */
  private async generateChunksAndEmbeddings(
    sourceId: string,
    sourceName: string,
    text: string,
    onProgress: (progress: string) => void
  ): Promise<KnowledgeChunk[]> {
    const textChunks = fileProcessor.chunkText(text);
    if (textChunks.length === 0) {
      throw new Error("Could not extract any text from the content.");
    }
    
    onProgress(`Generating embeddings for ${textChunks.length} text chunks...`);
    const knowledgeChunks: KnowledgeChunk[] = [];

    for (const [index, t] of textChunks.entries()) {
      onProgress(`Generating embedding ${index + 1} of ${textChunks.length}...`);
      const embedding = await geminiService.generateEmbedding(t);
      const chunk: KnowledgeChunk = {
        id: uuidv4(),
        sourceId: sourceId,
        sourceName: sourceName,
        text: t,
        embedding,
      };
      knowledgeChunks.push(chunk);
    }
    
    return knowledgeChunks;
  }

  /**
   * Ingests a new file from scratch.
   */
  async ingestFile(file: File, onProgress: (progress: string) => void): Promise<{ source: KnowledgeSource; chunks: KnowledgeChunk[] }> {
    onProgress(`Processing file ${file.name}...`);
    const sourceId = uuidv4();

    const source: KnowledgeSource = {
      id: sourceId,
      name: file.name,
      type: file.type || 'text/plain',
      status: 'pending',
      createdAt: Date.now(),
    };

    // Add source to DB as pending immediately, so UI can show it.
    await db.knowledgeSources.add(source);

    try {
      // Step 1: Perform heavy async processing OUTSIDE of a transaction.
      const fileText = await fileProcessor.extractTextFromFile(file, onProgress);
      const chunks = await this.generateChunksAndEmbeddings(source.id, source.name, fileText, onProgress);

      // Step 2: Perform all DB writes for the processed data in a single, atomic transaction.
      await db.transaction('rw', db.knowledgeSources, db.knowledgeFiles, db.knowledgeChunks, async () => {
        await db.knowledgeFiles.add({ sourceId: source.id, file });
        await db.knowledgeChunks.bulkAdd(chunks);
        await db.knowledgeSources.update(source.id, { status: 'indexed' });
      });
      
      onProgress('Ingestion complete.');
      return { source: { ...source, status: 'indexed' }, chunks };

    } catch (error) {
      // If any part of the processing fails, update the source status to 'error'.
      await db.knowledgeSources.update(source.id, { status: 'error' });
      console.error(`Failed to ingest content from ${file.name}:`, error);
      throw error;
    }
  }

  /**
   * Re-processes an existing file source from its stored blob.
   */
  async reIndexSource(sourceId: string, onProgress: (progress: string) => void): Promise<{ source: KnowledgeSource; chunks: KnowledgeChunk[] }> {
    onProgress(`Re-indexing source...`);
    
    const [existingSource, knowledgeFile] = await Promise.all([
        db.knowledgeSources.get(sourceId),
        db.knowledgeFiles.get(sourceId)
    ]);

    if (!existingSource) throw new Error(`Source with ID ${sourceId} not found.`);
    if (!knowledgeFile) throw new Error(`Original file for source ${sourceId} not found. Only original file uploads can be re-indexed this way.`);

    const file = knowledgeFile.file;

    // Set status to pending in UI
    await db.knowledgeSources.update(sourceId, { status: 'pending' });

    try {
        // Heavy lifting outside transaction
        const fileText = await fileProcessor.extractTextFromFile(file, onProgress);
        const chunks = await this.generateChunksAndEmbeddings(sourceId, file.name, fileText, onProgress);

        // Atomic transaction to replace old data with new
        await db.transaction('rw', db.knowledgeSources, db.knowledgeChunks, async () => {
            await this.deleteSourceChunks(sourceId);
            await db.knowledgeChunks.bulkAdd(chunks);
            await db.knowledgeSources.update(sourceId, { status: 'indexed' });
        });

        return { source: { ...existingSource, status: 'indexed' }, chunks };
    } catch (error) {
       await db.knowledgeSources.update(sourceId, { status: 'error' });
       console.error(`Failed to re-index source ${sourceId}:`, error);
       throw error;
    }
  }

  /**
   * Updates the content of an existing text-based source from the editor.
   */
  async updateSourceContent(sourceId: string, newText: string, onProgress: (progress: string) => void): Promise<{ source: KnowledgeSource; chunks: KnowledgeChunk[] }> {
    onProgress(`Updating content for source...`);
    const source = await db.knowledgeSources.get(sourceId);
    if (!source) throw new Error(`Source with ID ${sourceId} not found.`);
    
    await db.knowledgeSources.update(sourceId, { status: 'pending' });
    
    try {
      // Heavy lifting outside transaction
      const chunks = await this.generateChunksAndEmbeddings(sourceId, source.name, newText, onProgress);

      // Atomic transaction to replace old data and file blob
      await db.transaction('rw', db.knowledgeSources, db.knowledgeChunks, db.knowledgeFiles, async () => {
        await this.deleteSourceChunks(sourceId);
        await db.knowledgeChunks.bulkAdd(chunks);
        // Content is now custom, so remove the original file blob to prevent re-indexing from old source
        await db.knowledgeFiles.delete(sourceId).catch(() => {}); 
        await db.knowledgeSources.update(sourceId, { status: 'indexed' });
      });

      return { source: { ...source, status: 'indexed' }, chunks };
    } catch (error) {
      await db.knowledgeSources.update(sourceId, { status: 'error' });
      console.error(`Failed to update source content for ${sourceId}:`, error);
      throw error;
    }
  }

  /**
   * "Ingests" a URL by fetching its content (requires a backend proxy) and processing it.
   */
  async ingestUrl(url: string, onProgress: (progress: string) => void): Promise<{ source: KnowledgeSource; chunks: KnowledgeChunk[] }> {
    onProgress(`Scraping content from ${url}...`);

    console.warn("URL ingestion is simulated. A backend proxy is required for a real implementation to handle CORS.");
    const simulatedText = `This is simulated content from ${url}.\n\nA real implementation requires a server-side function to fetch and parse the website's HTML content to bypass browser security (CORS) restrictions. This function would use a library like Cheerio or JSDOM on a Node.js server (like a Netlify Function) to extract the meaningful text from the page, which would then be sent back to this application for indexing.`;
    
    const source: KnowledgeSource = {
      id: uuidv4(),
      name: url,
      type: `website/${new URL(url).hostname}`,
      status: 'pending',
      createdAt: Date.now(),
    };
    
    await db.knowledgeSources.add(source);

    try {
      const chunks = await this.generateChunksAndEmbeddings(source.id, source.name, simulatedText, onProgress);
      await db.transaction('rw', db.knowledgeSources, db.knowledgeChunks, async () => {
         await db.knowledgeChunks.bulkAdd(chunks);
         await db.knowledgeSources.update(source.id, { status: 'indexed' });
      });
      return { source: { ...source, status: 'indexed' }, chunks };
    } catch (error) {
      await db.knowledgeSources.update(source.id, { status: 'error' });
      console.error(`Failed to ingest content from ${url}:`, error);
      throw error;
    }
  }

  private async deleteSourceChunks(sourceId: string): Promise<void> {
    const chunksToDelete = await db.knowledgeChunks.where('sourceId').equals(sourceId).primaryKeys();
    if (chunksToDelete.length > 0) {
      await db.knowledgeChunks.bulkDelete(chunksToDelete);
    }
  }

  async deleteSource(sourceId: string): Promise<void> {
    await db.transaction('rw', db.knowledgeSources, db.knowledgeChunks, db.knowledgeFiles, async () => {
        await this.deleteSourceChunks(sourceId);
        await db.knowledgeSources.delete(sourceId);
        await db.knowledgeFiles.delete(sourceId).catch(() => {}); // Delete file if it exists, ignore error if not
    });
    console.log(`Deleted source ${sourceId} and its associated data.`);
  }

  async* query(
    queryText: string,
    mentionedSourceIds: string[] = [],
    useWebSearch: boolean = false,
    isFastResponse: boolean = false
  ): AsyncGenerator<{ type: string; payload: any }> {
    const relevantChunks = await this.findRelevantChunks(queryText, mentionedSourceIds);

    if (!useWebSearch && relevantChunks.length === 0) {
      const emptyResponse: ChatMessage = {
        id: uuidv4(),
        role: 'ai',
        text: "I couldn't find any relevant information in your knowledge base to answer that question. Try ingesting more documents or be more specific.",
      };
      yield { type: 'final', payload: { chatMessage: emptyResponse, sourceChunks: [] } };
      return;
    }

    const stream = geminiService.generateChatResponseStream(
      queryText,
      relevantChunks,
      useWebSearch,
      isFastResponse
    );

    for await (const update of stream) {
      yield update;
    }

    yield { type: 'sources', payload: relevantChunks };
  }
  
  private async findRelevantChunks(queryText: string, mentionedSourceIds: string[] = []): Promise<KnowledgeChunk[]> {
    let chunksQuery = db.knowledgeChunks.toCollection();
    if (mentionedSourceIds.length > 0) {
      // If specific sources are mentioned, search only within them.
      chunksQuery = db.knowledgeChunks.where('sourceId').anyOf(mentionedSourceIds);
    }
    const allChunks = await chunksQuery.toArray();
    if (allChunks.length === 0) return [];

    const queryEmbedding = await geminiService.generateEmbedding(queryText);
    
    const scoredChunks = allChunks.map(chunk => ({
      chunk,
      similarity: this.cosineSimilarity(queryEmbedding, chunk.embedding),
    }));

    scoredChunks.sort((a, b) => b.similarity - a.similarity);
    
    return scoredChunks.slice(0, TOP_K).map(item => item.chunk);
  }

  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}

export const ragService = new RagService();