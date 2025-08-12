
import React from 'react';
import { KnowledgeSource } from '../types';
import { DocumentIcon } from './Icons';

interface MentionPopupProps {
  sources: KnowledgeSource[];
  onSelect: (source: KnowledgeSource) => void;
  activeIndex: number;
}

const MentionPopup: React.FC<MentionPopupProps> = ({ sources, onSelect, activeIndex }) => {
  if (sources.length === 0) {
    return null;
  }

  return (
    <div className="absolute bottom-full mb-2 w-full max-w-md bg-[#2a2a2a] border border-gray-700 rounded-lg shadow-xl z-10 max-h-60 overflow-y-auto">
      <ul className="divide-y divide-gray-700">
        {sources.map((source, index) => (
          <li
            key={source.id}
            onMouseDown={(e) => { // Use onMouseDown to prevent textarea blur before click registers
              e.preventDefault();
              onSelect(source);
            }}
            className={`px-4 py-3 cursor-pointer hover:bg-teal-900/50 ${index === activeIndex ? 'bg-teal-900/50' : ''}`}
          >
            <div className="flex items-center gap-3">
              <DocumentIcon className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <span className="text-sm text-gray-200 truncate">{source.name}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default MentionPopup;
