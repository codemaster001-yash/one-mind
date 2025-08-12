

import React, { useState, useRef, useEffect } from 'react';
import { ChatSession, KnowledgeSource } from '../types';
import Message from './Message';
import { SendIcon, MenuIcon, PencilIcon } from './Icons';
import MentionPopup from './MentionPopup';

interface ChatPanelProps {
  session: ChatSession;
  isResponding: boolean;
  onSendMessage: (message: string, mentionedSourceIds: string[], useWebSearch: boolean, isFastResponse: boolean) => void;
  onUpdateSessionName: (sessionId: string, newName: string) => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  knowledgeSources: KnowledgeSource[];
}

const ChatPanel: React.FC<ChatPanelProps> = ({ session, isResponding, onSendMessage, onUpdateSessionName, isSidebarOpen, onToggleSidebar, knowledgeSources }) => {
  const [input, setInput] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(session.name);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // State for @mentions
  const [mentionedSources, setMentionedSources] = useState<KnowledgeSource[]>([]);
  const [mentionPopup, setMentionPopup] = useState<{ open: boolean, query: string, filteredSources: KnowledgeSource[] }>({
    open: false,
    query: '',
    filteredSources: [],
  });
  const [activeMentionIndex, setActiveMentionIndex] = useState(0);

  // State for generation options
  const [isWebSearchEnabled, setIsWebSearchEnabled] = useState(false);
  const [isFastResponseEnabled, setIsFastResponseEnabled] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  };
  
  useEffect(() => {
    setTitleInput(session.name);
  }, [session.name]);

  useEffect(scrollToBottom, [session.messages]);
  
  useEffect(() => {
    if (isResponding) {
      scrollToBottom();
    }
  }, [session.messages.length > 0 ? session.messages[session.messages.length - 1].text : null, isResponding]);


  // Clear mentions when session changes
  useEffect(() => {
    setInput('');
    setMentionedSources([]);
    setMentionPopup({ open: false, query: '', filteredSources: [] });
  }, [session.id]);


  const handleSend = () => {
    if (input.trim() && !isResponding) {
      const mentionedIds = mentionedSources.map(s => s.id);
      onSendMessage(input.trim(), mentionedIds, isWebSearchEnabled, isFastResponseEnabled);
      setInput('');
      setMentionedSources([]);
    }
  };

  const handleMentionSelect = (source: KnowledgeSource) => {
    // Add to our tracked mentions if not already there
    setMentionedSources(prev => {
        if (!prev.find(s => s.id === source.id)) {
            return [...prev, source];
        }
        return prev;
    });
    
    const text = inputRef.current?.value || '';
    // Replace the query part (e.g., @some_query) with the full name
    const newText = text.replace(/@(\S*)$/, `@${source.name} `);
    setInput(newText);
    
    // Wait for state to update then focus
    setTimeout(() => inputRef.current?.focus(), 0);

    setMentionPopup({ open: false, query: '', filteredSources: [] });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setInput(value);

    // Prune mentionedSources if their @mention is removed from the input
    setMentionedSources(prev => prev.filter(s => value.includes(`@${s.name}`)));
    
    const atIndex = value.lastIndexOf('@');
    const charBeforeAt = atIndex > 0 ? value[atIndex - 1] : ' ';

    if (atIndex !== -1 && charBeforeAt === ' ') {
      const query = value.substring(atIndex + 1);
      if (!query.includes(' ')) { // only search if there are no spaces after the @query
        const availableSources = knowledgeSources.filter(s => !value.includes(`@${s.name} `));
        const filtered = availableSources.filter(s => s.name.toLowerCase().includes(query.toLowerCase()));

        if (filtered.length > 0) {
          setMentionPopup({
            open: true,
            query: query,
            filteredSources: filtered,
          });
          setActiveMentionIndex(0);
        } else {
          setMentionPopup(prev => ({ ...prev, open: false }));
        }
        return;
      }
    }
    
    setMentionPopup(prev => ({ ...prev, open: false }));
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionPopup.open) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveMentionIndex(prev => (prev + 1) % mentionPopup.filteredSources.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveMentionIndex(prev => (prev - 1 + mentionPopup.filteredSources.length) % mentionPopup.filteredSources.length);
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        if (mentionPopup.filteredSources[activeMentionIndex]) {
          handleMentionSelect(mentionPopup.filteredSources[activeMentionIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setMentionPopup(prev => ({ ...prev, open: false }));
      }
    } else {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    }
  };

  const handleTitleSave = () => {
    if (titleInput.trim() && titleInput.trim() !== session.name) {
        onUpdateSessionName(session.id, titleInput.trim());
    }
    setIsEditingTitle(false);
  };

  const isInputDisabled = isResponding;

  return (
    <div className="flex flex-col h-full bg-[#121212]">
        <header className="flex items-center p-4 border-b border-gray-800 h-16 flex-shrink-0">
            {!isSidebarOpen && (
                 <button onClick={onToggleSidebar} className="p-2 mr-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg">
                    <MenuIcon className="w-6 h-6"/>
                </button>
            )}
            <div className="flex-1 flex items-center gap-2 group min-w-0">
              {isEditingTitle ? (
                  <input
                      type="text"
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                      onBlur={handleTitleSave}
                      onKeyDown={(e) => {
                          if (e.key === 'Enter') handleTitleSave();
                          if (e.key === 'Escape') {
                              setIsEditingTitle(false);
                              setTitleInput(session.name); // revert
                          }
                      }}
                      className="text-xl font-semibold bg-transparent border-b-2 border-[#00A79D] outline-none w-full"
                      autoFocus
                  />
              ) : (
                <>
                  <h1 className="text-xl font-semibold truncate cursor-pointer" onClick={() => setIsEditingTitle(true)}>
                      {session.name}
                  </h1>
                  <button onClick={() => setIsEditingTitle(true)} className="text-gray-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <PencilIcon className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {session.messages.map(msg => <Message key={msg.id} message={msg} />)}
            <div ref={messagesEndRef} />
        </div>

        <footer className="p-4 flex-shrink-0 bg-[#121212] border-t border-gray-800">
          <div className="relative">
            {mentionPopup.open && (
              <MentionPopup
                sources={mentionPopup.filteredSources}
                onSelect={handleMentionSelect}
                activeIndex={activeMentionIndex}
              />
            )}
            <div className="flex items-end gap-2 bg-[#1E1E1E] border border-gray-700 rounded-lg p-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  handleInputChange(e);
                  // Auto-resize textarea
                  const target = e.target;
                  target.style.height = 'auto';
                  target.style.height = `${target.scrollHeight}px`;
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type a message, or use '@' to mention a source..."
                rows={1}
                className="flex-1 bg-transparent resize-none outline-none text-[#EAEAEA] placeholder-gray-500 max-h-40"
                disabled={isInputDisabled}
              />
              <button 
                onClick={handleSend} 
                disabled={isInputDisabled || !input.trim()}
                className="bg-[#00A79D] text-white rounded-md p-2 hover:bg-teal-600 disabled:bg-gray-600 disabled:cursor-not-allowed flex-shrink-0 self-end"
              >
                <SendIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center justify-end gap-2 mt-2">
              <ToggleButton
                label="Web Search"
                enabled={isWebSearchEnabled}
                onClick={() => setIsWebSearchEnabled(!isWebSearchEnabled)}
              />
              <ToggleButton
                label="Fast Response"
                enabled={isFastResponseEnabled}
                onClick={() => setIsFastResponseEnabled(!isFastResponseEnabled)}
              />
            </div>
          </div>
        </footer>
    </div>
  );
};

const ToggleButton: React.FC<{label: string, enabled: boolean, onClick: () => void}> = ({ label, enabled, onClick}) => (
    <button
        onClick={onClick}
        className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
            enabled 
            ? 'bg-teal-500 text-white' 
            : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
        }`}
    >
        {label}
    </button>
);

export default ChatPanel;