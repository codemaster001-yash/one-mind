

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { db } from './services/dbService';
import { KnowledgeChunk, ChatMessage, ChatSession, KnowledgeSource } from './types';
import ApiKeyModal from './components/ApiKeyModal';
import LeftSidebar from './components/LeftSidebar';
import ChatPanel from './components/ChatPanel';
import ContextSidebar from './components/ContextSidebar';
import KnowledgePanel from './components/KnowledgePanel';
import { LogoIcon } from './components/Icons';
import { ragService } from './services/ragService';
import { geminiService } from './services/geminiService';
import Toast from './components/Toast';
import EditorModal from './components/EditorModal';

type View = 'chat' | 'knowledge';

export default function App() {
  // Global State
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [view, setView] = useState<View>('chat');

  // Chat State
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isResponding, setIsResponding] = useState(false);
  const [isNamingSessionId, setIsNamingSessionId] = useState<string | null>(null);
  const [contextChunks, setContextChunks] = useState<KnowledgeChunk[] | null>(null);
  
  // Knowledge State
  const [knowledgeSources, setKnowledgeSources] = useState<KnowledgeSource[]>([]);
  const [editingSource, setEditingSource] = useState<KnowledgeSource | null>(null);
  
  // UI State
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(true);
  const [isContextSidebarOpen, setIsContextSidebarOpen] = useState(false);
  const [isIngesting, setIsIngesting] = useState(false);
  const [globalToast, setGlobalToast] = useState<{ id: string; message: string; type: 'info' | 'success' | 'error' } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Effects ---

  useEffect(() => {
    const initializeApp = async () => {
      setIsLoading(true);
      try {
        const storedKey = await db.settings.get(1);
        if (storedKey?.geminiApiKey) {
          geminiService.initialize(storedKey.geminiApiKey);
          setApiKey(storedKey.geminiApiKey);
          await loadData();
        } else {
          setIsApiKeyModalOpen(true);
        }
      } catch (error) {
        console.error("Failed to initialize the app, database might be corrupt or blocked:", error);
        setIsApiKeyModalOpen(true);
      } finally {
        setIsLoading(false);
      }
    };
    initializeApp();
  }, []);

  useEffect(() => {
    if (!activeSessionId && sessions.length > 0) {
      setActiveSessionId(sessions[sessions.length - 1].id);
    }
  }, [sessions, activeSessionId]);

  // --- Data Loading ---

  const loadData = async () => {
    const [loadedSessions, loadedSources] = await Promise.all([
      db.chatSessions.orderBy('createdAt').toArray(),
      db.knowledgeSources.orderBy('createdAt').toArray()
    ]);
    
    setSessions(loadedSessions);
    setKnowledgeSources(loadedSources.reverse());

    if (loadedSessions.length === 0) {
      await handleNewChat();
    } else if (!activeSessionId) {
      setActiveSessionId(loadedSessions[loadedSessions.length - 1].id);
    }
  };

  const showToast = (message: string, type: 'info' | 'success' | 'error' = 'info', duration = 4000) => {
    const id = uuidv4();
    setGlobalToast({ id, message, type });
    setTimeout(() => {
      setGlobalToast(currentToast => currentToast?.id === id ? null : currentToast);
    }, duration);
  };
  
  // --- Handlers ---

  const handleApiKeySave = async (key: string) => {
    try {
      await db.settings.put({ id: 1, geminiApiKey: key });
      setApiKey(key);
      geminiService.initialize(key);
      setIsApiKeyModalOpen(false);
      if (!sessions.length) {
          await loadData();
      }
      showToast("API Key saved successfully.", 'success');
    } catch (error) {
      console.error("Failed to save API key or load data:", error);
      showToast("Could not save the API Key. Please check browser settings.", 'error');
    }
  };
  
  const handleOpenSettings = () => {
    setIsApiKeyModalOpen(true);
  };

  const handleCloseApiKeyModal = () => {
    // Prevent closing the modal during initial setup when no key is present.
    if (apiKey) {
      setIsApiKeyModalOpen(false);
    }
  };

  const handleNewChat = useCallback(async () => {
    const newSession: ChatSession = {
      id: uuidv4(),
      name: `Chat ${sessions.length + 1}`,
      createdAt: Date.now(),
      messages: [],
      isTitleGenerated: false,
    };
    await db.chatSessions.add(newSession);
    setSessions(prev => [...prev, newSession]);
    setActiveSessionId(newSession.id);
    setContextChunks(null);
    setIsContextSidebarOpen(false);
    setView('chat');
  }, [sessions]);
  
  const handleSelectSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
    setView('chat');
  };

  const updateMessages = (sessionId: string, newMessages: ChatMessage[]) => {
      setSessions(prevSessions =>
          prevSessions.map(s => s.id === sessionId ? { ...s, messages: newMessages } : s)
      );
      db.chatSessions.update(sessionId, { messages: newMessages });
  };
  
  const updateSessionName = (sessionId: string, newName: string) => {
    setSessions(prev => 
        prev.map(s => s.id === sessionId ? { ...s, name: newName, isTitleGenerated: true } : s)
    );
    db.chatSessions.update(sessionId, { name: newName, isTitleGenerated: true });
  };

  const handleSendMessage = async (
    messageText: string,
    mentionedSourceIds: string[] = [],
    useWebSearch: boolean = false,
    isFastResponse: boolean = false
  ) => {
    if (!apiKey || isResponding || !activeSessionId) return;

    const activeSession = sessions.find(s => s.id === activeSessionId);
    if (!activeSession) return;

    const shouldGenerateTitle = activeSession.messages.length === 0 && !activeSession.isTitleGenerated;

    const userMessage: ChatMessage = { id: uuidv4(), role: 'user', text: messageText };
    const initialMessages = [...activeSession.messages, userMessage];

    const aiResponsePlaceholder: ChatMessage = {
      id: uuidv4(),
      role: 'ai',
      text: '',
      thinkingLog: '',
      webSources: [],
      sourceChunks: [],
    };
    
    updateMessages(activeSessionId, [...initialMessages, aiResponsePlaceholder]);

    setIsResponding(true);
    setContextChunks(null);
    setIsContextSidebarOpen(false);

    if (shouldGenerateTitle) {
      setIsNamingSessionId(activeSession.id);
      geminiService.generateTitle(messageText)
        .then(newName => { if (newName) updateSessionName(activeSession.id, newName); })
        .catch(err => console.error("Failed to generate title:", err))
        .finally(() => setIsNamingSessionId(null));
    }

    try {
      const stream = ragService.query(messageText, mentionedSourceIds, useWebSearch, isFastResponse);
      
      let finalAiMessage = { ...aiResponsePlaceholder };

      for await (const update of stream) {
        let needsStateUpdate = false;
        
        switch (update.type) {
          case 'text':
            finalAiMessage.text += update.payload;
            needsStateUpdate = true;
            break;
          case 'thinking':
            finalAiMessage.thinkingLog += update.payload;
            needsStateUpdate = true;
            break;
          case 'websources':
            finalAiMessage.webSources = update.payload;
            needsStateUpdate = true;
            break;
          case 'sources':
            finalAiMessage.sourceChunks = update.payload;
            setContextChunks(update.payload);
            if (update.payload.length > 0) {
              setIsContextSidebarOpen(true);
            }
            needsStateUpdate = true;
            break;
          case 'final': // Handles cases like empty RAG response
            finalAiMessage = { ...finalAiMessage, ...update.payload.chatMessage };
            setContextChunks(update.payload.sourceChunks);
            needsStateUpdate = true;
            break;
        }

        if (needsStateUpdate) {
          updateMessages(activeSessionId, [...initialMessages, { ...finalAiMessage }]);
        }
      }

    } catch (error) {
      console.error('Error during RAG query stream:', error);
      const errorMessage: ChatMessage = {
        id: aiResponsePlaceholder.id,
        role: 'ai',
        text: 'Sorry, I encountered an error. Please check the console for details or ensure your API key is valid.',
      };
      updateMessages(activeSessionId, [...initialMessages, errorMessage]);
    } finally {
      setIsResponding(false);
    }
  };
  
  const runIngestion = async (ingestionFn: () => Promise<{ source: KnowledgeSource; chunks: KnowledgeChunk[] }>, sourceIdentifier: string) => {
    setIsIngesting(true);
    showToast(`Processing "${sourceIdentifier}"...`, 'info', 10000);

    try {
      const { chunks, source } = await ingestionFn();
      setKnowledgeSources(prev => [source, ...prev.filter(s => s.id !== source.id)]);
      showToast(`Successfully indexed "${source.name}" with ${chunks.length} chunks.`, 'success');
    } catch (error: any) {
        console.error('Error during ingestion:', error);
        showToast(error.message || `Failed to index "${sourceIdentifier}".`, 'error');
    } finally {
        setIsIngesting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };
  
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    await runIngestion(
      () => ragService.ingestFile(file, (progress) => showToast(progress)),
      file.name
    );
  };

  const handleReIndexSource = async (sourceId: string) => {
    await runIngestion(
      () => ragService.reIndexSource(sourceId, (progress) => showToast(progress)),
      "Re-indexing source..."
    );
  };

  const handleEditSource = async (source: KnowledgeSource) => {
    setEditingSource(source);
  };
  
  const handleSaveEditedSource = async (source: KnowledgeSource, newText: string) => {
    setEditingSource(null);
    await runIngestion(
      () => ragService.updateSourceContent(source.id, newText, (progress) => showToast(progress)),
      source.name
    );
  };

  const handleIngestUrl = async () => {
    const url = prompt("Please enter the URL of the website you want to ingest:");
    if (!url) return;
    try { new URL(url); } catch (_) { alert("Invalid URL provided."); return; }
    
    await runIngestion(
      () => ragService.ingestUrl(url, (progress) => showToast(progress)),
      url
    );
  };

  const handleDeleteSource = async (sourceId: string) => {
    if (!window.confirm("Are you sure you want to delete this source? This will remove it from your knowledge base permanently.")) return;
    await ragService.deleteSource(sourceId);
    setKnowledgeSources(prev => prev.filter(s => s.id !== sourceId));
    showToast("Source deleted successfully.", 'success');
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!window.confirm("Are you sure you want to delete this chat? This action cannot be undone.")) return;

    const remainingSessions = sessions.filter(s => s.id !== sessionId);
    setSessions(remainingSessions);
    await db.chatSessions.delete(sessionId);
    
    if (activeSessionId === sessionId) {
        if (remainingSessions.length > 0) {
            setActiveSessionId(remainingSessions[remainingSessions.length - 1].id);
        } else {
            await handleNewChat();
        }
    }
  };
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#121212] text-[#EAEAEA]">
        <LogoIcon className="w-12 h-12 animate-pulse" />
      </div>
    );
  }
  
  const activeSession = sessions.find(s => s.id === activeSessionId);

  return (
    <div className="flex h-screen w-screen bg-[#121212] text-[#EAEAEA] font-sans overflow-hidden">
      <ApiKeyModal 
        isOpen={isApiKeyModalOpen} 
        onSave={handleApiKeySave}
        onClose={handleCloseApiKeyModal}
        currentApiKey={apiKey}
      />
      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".txt,.pdf,image/*"/>
      {editingSource && (
        <EditorModal 
          source={editingSource}
          onClose={() => setEditingSource(null)}
          onSave={handleSaveEditedSource}
        />
      )}
      
      <LeftSidebar 
        isOpen={isLeftSidebarOpen}
        view={view}
        onSetView={setView}
        sessions={sessions}
        activeSessionId={activeSessionId}
        isNamingSessionId={isNamingSessionId}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        onIngestFileClick={() => fileInputRef.current?.click()}
        onIngestUrlClick={handleIngestUrl}
        isIngesting={isIngesting}
        onToggle={() => setIsLeftSidebarOpen(!isLeftSidebarOpen)}
        onOpenSettings={handleOpenSettings}
      />

      <main className="flex-1 flex flex-col transition-all duration-300 min-w-0">
        {view === 'chat' && activeSession ? (
          <ChatPanel 
            session={activeSession}
            isResponding={isResponding} 
            onSendMessage={handleSendMessage}
            onUpdateSessionName={updateSessionName}
            isSidebarOpen={isLeftSidebarOpen}
            onToggleSidebar={() => setIsLeftSidebarOpen(!isLeftSidebarOpen)}
            knowledgeSources={knowledgeSources}
          />
        ) : view === 'knowledge' ? (
           <KnowledgePanel 
            sources={knowledgeSources} 
            onDelete={handleDeleteSource}
            onReIndex={handleReIndexSource}
            onEdit={handleEditSource}
           />
        ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
                <p>Create or select a chat session to get started.</p>
            </div>
        )}
      </main>
      
      <ContextSidebar 
        isOpen={isContextSidebarOpen} 
        chunks={contextChunks} 
        onClose={() => setIsContextSidebarOpen(false)} 
      />

      {globalToast && (
        <Toast
          message={globalToast.message}
          type={globalToast.type}
          onClose={() => setGlobalToast(null)}
        />
      )}
    </div>
  );
}