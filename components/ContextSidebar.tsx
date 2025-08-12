import React from 'react';
import { KnowledgeChunk } from '../types';
import SourceCard from './SourceCard';
import { CloseIcon } from './Icons';

interface ContextSidebarProps {
  isOpen: boolean;
  chunks: KnowledgeChunk[] | null;
  onClose: () => void;
}

const ContextSidebar: React.FC<ContextSidebarProps> = ({ isOpen, chunks, onClose }) => {
  return (
    <aside className={`flex flex-col bg-[#1E1E1E] border-l border-gray-800 transition-all duration-300 ease-in-out ${isOpen ? 'w-80' : 'w-0'} overflow-hidden`}>
      <div className="flex items-center justify-between p-4 h-16 border-b border-gray-800 flex-shrink-0">
        <h3 className="font-semibold text-lg whitespace-nowrap">Context Sources</h3>
        <button onClick={onClose} className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg">
          <CloseIcon className="w-5 h-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chunks && chunks.length > 0 ? (
          chunks.map((chunk) => <SourceCard key={chunk.id} chunk={chunk} />)
        ) : (
          <div className="text-center text-gray-500 mt-8">
            <p>No sources were used for this response.</p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default ContextSidebar;