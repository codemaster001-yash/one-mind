import React from 'react';
import { KnowledgeChunk } from '../types';
import { DocumentIcon } from './Icons';

interface SourceCardProps {
  chunk: KnowledgeChunk;
}

const SourceCard: React.FC<SourceCardProps> = ({ chunk }) => {
  return (
    <div className="bg-[#121212] border border-gray-700 rounded-lg p-4">
      <div className="flex items-center gap-2 mb-2">
        <DocumentIcon className="w-4 h-4 text-gray-400 flex-shrink-0"/>
        <p className="text-sm font-medium text-[#00A79D] truncate">{chunk.sourceName}</p>
      </div>
      <p className="text-sm text-gray-400 line-clamp-4">
        {chunk.text}
      </p>
    </div>
  );
};

export default SourceCard;