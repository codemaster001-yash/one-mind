

import React, { useState } from 'react';
import { ChatMessage } from '../types';
import { UserIcon, LogoIcon, SpinnerIcon, GlobeIcon, ChevronDownIcon } from './Icons';

interface MessageProps {
  message: ChatMessage;
}

const formatText = (text: string): string => {
    if (!text) return '';
    const lines = text.split('\n').map(line => {
        let processedLine = line;

        // Simple handling for markdown lists. Replace leading * or - with a bullet.
        if (processedLine.trim().startsWith('* ')) {
            const indent = processedLine.match(/^\s*/)?.[0] || '';
            processedLine = indent + '• ' + processedLine.trim().substring(2);
        } else if (processedLine.trim().startsWith('- ')) {
            const indent = processedLine.match(/^\s*/)?.[0] || '';
            processedLine = indent + '• ' + processedLine.trim().substring(2);
        }

        // Remove markdown bold/italic markers to clean up the text
        processedLine = processedLine.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1');

        return processedLine;
    });
    return lines.join('\n');
};


const Message: React.FC<MessageProps> = ({ message }) => {
  const [isThinkingVisible, setIsThinkingVisible] = useState(false);
  const isUser = message.role === 'user';

  // Handling the thinking state
  if (message.role === 'ai' && message.text === '' && !message.thinkingLog) {
    return (
      <div className="flex items-start gap-4">
        <div className="w-8 h-8 flex-shrink-0 bg-[#1E1E1E] rounded-full flex items-center justify-center">
          <LogoIcon className="w-5 h-5 text-[#00A79D]" />
        </div>
        <div className="bg-[#1E1E1E] rounded-lg p-4 flex items-center">
            <SpinnerIcon className="w-5 h-5 text-gray-400" />
            <span className="ml-2 text-gray-400">Thinking...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-start gap-4 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center ${isUser ? 'bg-indigo-500' : 'bg-[#1E1E1E]'}`}>
        {isUser ? <UserIcon className="w-5 h-5 text-white" /> : <LogoIcon className="w-5 h-5 text-[#00A79D]" />}
      </div>
      <div className={`max-w-2xl rounded-lg p-4 ${isUser ? 'bg-indigo-500 text-white' : 'bg-[#1E1E1E] text-[#EAEAEA]'}`}>
        
        {message.thinkingLog && (
            <div className="mb-3 border-b border-gray-700/50 pb-3">
                <button onClick={() => setIsThinkingVisible(!isThinkingVisible)} className="flex items-center text-xs text-gray-400 hover:text-white w-full">
                    Show Thinking Process
                    <ChevronDownIcon className={`w-4 h-4 ml-auto transform transition-transform ${isThinkingVisible ? 'rotate-180' : ''}`} />
                </button>
                {isThinkingVisible && (
                    <div className="mt-2 p-3 bg-black/30 rounded-md max-h-60 overflow-y-auto">
                        <pre className="text-xs text-gray-300 whitespace-pre-wrap font-mono">
                            <code>{message.thinkingLog}</code>
                        </pre>
                    </div>
                )}
            </div>
        )}

        <div className="whitespace-pre-wrap">{formatText(message.text)}</div>
        
        {message.webSources && message.webSources.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-600/50">
            <h4 className="flex items-center text-sm font-semibold text-gray-400 mb-2">
              <GlobeIcon className="w-4 h-4 mr-2" />
              Web Sources
            </h4>
            <ul className="space-y-1">
              {message.webSources.map((source, index) => (
                <li key={index}>
                  <a 
                    href={source.uri} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm text-teal-400 hover:text-teal-300 hover:underline flex items-start gap-2 group"
                    title={source.uri}
                  >
                    <span className="truncate w-full">{source.title || new URL(source.uri).hostname}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default Message;