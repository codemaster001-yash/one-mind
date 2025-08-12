
import { Dexie, type Table } from 'dexie';
import type { AppSettings, KnowledgeSource, KnowledgeChunk, ChatSession, KnowledgeFile } from '../types';

/**
 * @class 1MindDatabase
 * @description A Dexie wrapper for the application's IndexedDB.
 * Manages all client-side data persistence.
 */
class MindDatabase extends Dexie {
  settings!: Table<AppSettings, number>;
  knowledgeSources!: Table<KnowledgeSource, string>;
  knowledgeChunks!: Table<KnowledgeChunk, string>;
  chatSessions!: Table<ChatSession, string>;
  knowledgeFiles!: Table<KnowledgeFile, string>;

  constructor() {
    super('1MindDatabase');

    // Schema version 1 (original)
    this.version(1).stores({
      settings: 'id',
      knowledgeSources: 'id, name',
      knowledgeChunks: 'id, sourceId',
      chatHistory: 'id, role', // Deprecated in v2
    });

    // Schema version 2
    // Replaced chatHistory with chatSessions to store entire conversations.
    this.version(2).stores({
      settings: 'id',
      knowledgeSources: 'id, name',
      knowledgeChunks: 'id, sourceId',
      chatSessions: 'id, createdAt' 
    }).upgrade(tx => {
       console.log("Upgrading database to version 2.");
       // This will automatically drop the chatHistory table.
    });
    
    // Schema version 3
    // Adds `isTitleGenerated` property to ChatSession. 
    this.version(3).stores({
      settings: 'id',
      knowledgeSources: 'id, name',
      knowledgeChunks: 'id, sourceId',
      chatSessions: 'id, createdAt'
    }).upgrade(tx => {
      console.log("Upgrading database to version 3 for chat session titling. No data migration needed for this change.");
    });

    // Schema version 4
    // Adds `knowledgeFiles` table to store raw files for re-indexing.
    this.version(4).stores({
      settings: 'id',
      knowledgeSources: 'id, name',
      knowledgeChunks: 'id, sourceId',
      chatSessions: 'id, createdAt',
      knowledgeFiles: 'sourceId' // New table for storing File blobs
    }).upgrade(tx => {
      console.log("Upgrading database to version 4 to store raw files for re-indexing.");
    });
    
    // Schema version 5
    // Adds `createdAt` index to knowledgeSources to allow sorting, fixing a critical startup bug.
    this.version(5).stores({
      settings: 'id',
      knowledgeSources: 'id, name, createdAt', // FIX: Added createdAt index
      knowledgeChunks: 'id, sourceId',
      chatSessions: 'id, createdAt',
      knowledgeFiles: 'sourceId'
    }).upgrade(tx => {
      console.log("Upgrading database to version 5 to add createdAt index to knowledgeSources.");
    });

    // Make sure to define the properties for the latest version.
    this.settings = this.table("settings");
    this.knowledgeSources = this.table("knowledgeSources");
    this.knowledgeChunks = this.table("knowledgeChunks");
    this.chatSessions = this.table("chatSessions");
    this.knowledgeFiles = this.table("knowledgeFiles");
  }
}

export const db = new MindDatabase();