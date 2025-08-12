/**
 * @fileoverview Defines shared TypeScript types for the 1Mind application.
 */

/**
 * Represents a user-uploaded document or knowledge source.
 */
export interface KnowledgeSource {
  id: string; // UUID for the source
  name: string; // Original file name
  type: string; // File MIME type e.g., 'application/pdf'
  status: 'pending' | 'indexed' | 'error';
  createdAt: number; // Timestamp
}

/**
 * Represents a single chunk of text extracted from a KnowledgeSource,
 * along with its vector embedding.
 */
export interface KnowledgeChunk {
  id: string; // UUID for the chunk
  sourceId: string; // Foreign key to KnowledgeSource
  sourceName: string; // For display purposes
  text: string; // The actual text content of the chunk
  embedding: number[]; // The vector embedding of the text
}

/**
 * Represents a single message in a chat conversation.
 */
export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  sourceChunks?: KnowledgeChunk[]; // Optional: Chunks used for this AI message
  webSources?: { uri: string; title: string }[]; // Optional: Web sources from Google Search
  thinkingLog?: string; // Optional: The model's reasoning process/tool code log.
}

/**
 * Represents a full chat conversation session.
 */
export interface ChatSession {
    id: string; // UUID for the session
    name: string; // User-editable name for the chat
    createdAt: number; // Timestamp
    messages: ChatMessage[];
    isTitleGenerated?: boolean; // To track if a title has been auto-generated
}


/**
 * Represents the settings stored in IndexedDB.
 */
export interface AppSettings {
  id: 1; // Primary key, always 1 for singleton settings
  geminiApiKey: string;
}

/**
 * Represents the stored file content for re-indexing.
 */
export interface KnowledgeFile {
  sourceId: string; // Foreign key to KnowledgeSource, also the primary key
  file: File; // The actual file blob
}