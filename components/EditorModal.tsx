
import React, { useState, useEffect, useCallback } from 'react';
import { KnowledgeSource } from '../types';
import { db } from '../services/dbService';
import { CloseIcon, SpinnerIcon } from './Icons';

interface EditorModalProps {
  source: KnowledgeSource;
  onClose: () => void;
  onSave: (source: KnowledgeSource, newText: string) => void;
}

const EditorModal: React.FC<EditorModalProps> = ({ source, onClose, onSave }) => {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const fetchContent = useCallback(async () => {
    setIsLoading(true);
    try {
      const chunks = await db.knowledgeChunks.where('sourceId').equals(source.id).toArray();
      // Chunks are stored in the order they were created.
      // We assume this order is correct for reconstruction.
      const fullText = chunks.map(c => c.text).join('');
      setText(fullText);
    } catch (error) {
      console.error("Failed to fetch source content:", error);
      setText("Error: Could not load content.");
    } finally {
      setIsLoading(false);
    }
  }, [source.id]);
  
  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const handleSave = async () => {
    setIsSaving(true);
    await onSave(source, text);
    // The parent component will close the modal upon completion.
    setIsSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex flex-col p-4 sm:p-8 md:p-12">
      <header className="flex-shrink-0 flex items-center justify-between pb-4 mb-4 border-b border-gray-700">
        <div>
          <h2 className="text-2xl font-bold text-white">Edit Source</h2>
          <p className="text-gray-400 truncate">{source.name}</p>
        </div>
        <button onClick={onClose} className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-full">
          <CloseIcon className="w-6 h-6" />
        </button>
      </header>
      <main className="flex-1 bg-[#1E1E1E] rounded-lg overflow-hidden flex flex-col">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <SpinnerIcon className="w-8 h-8 text-gray-400" />
          </div>
        ) : (
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-full bg-transparent text-gray-200 p-6 resize-none outline-none font-mono text-sm leading-relaxed"
            placeholder="Enter your text here..."
          />
        )}
      </main>
      <footer className="flex-shrink-0 flex justify-end pt-4 mt-4 border-t border-gray-700">
        <button onClick={onClose} className="px-6 py-2 rounded-md text-gray-300 hover:bg-gray-700 transition-colors">
          Cancel
        </button>
        <button 
          onClick={handleSave} 
          disabled={isSaving || isLoading}
          className="px-6 py-2 ml-4 rounded-md bg-[#00A79D] text-white font-bold hover:bg-teal-600 transition-colors disabled:bg-gray-600 disabled:cursor-wait"
        >
          {isSaving ? <SpinnerIcon className="w-5 h-5"/> : 'Save and Re-index'}
        </button>
      </footer>
    </div>
  );
};

export default EditorModal;
