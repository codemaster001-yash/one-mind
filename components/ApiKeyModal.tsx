import React, { useState, useEffect } from 'react';
import { LogoIcon, CloseIcon, EyeIcon, EyeOffIcon } from './Icons';

interface ApiKeyModalProps {
  isOpen: boolean;
  onSave: (apiKey: string) => void;
  onClose: () => void;
  currentApiKey: string | null;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onSave, onClose, currentApiKey }) => {
  const [key, setKey] = useState('');
  const [isKeyVisible, setIsKeyVisible] = useState(false);

  useEffect(() => {
    // Pre-fill the input with the current key when the modal opens for editing
    if (isOpen && currentApiKey) {
      setKey(currentApiKey);
    }
  }, [isOpen, currentApiKey]);


  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (key.trim()) {
      onSave(key.trim());
    }
  };
  
  const isUpdate = !!currentApiKey;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="bg-[#1E1E1E] rounded-lg shadow-xl p-8 max-w-lg w-full border border-gray-700 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {isUpdate && (
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-700"
            aria-label="Close"
          >
            <CloseIcon className="w-5 h-5"/>
          </button>
        )}
        <div className="flex flex-col items-center text-center">
          <LogoIcon className="w-12 h-12 text-[#00A79D] mb-4"/>
          <h2 className="text-2xl font-bold text-[#EAEAEA] mb-2">{isUpdate ? 'Update API Key' : 'Welcome to 1Mind'}</h2>
          <p className="text-gray-400 mb-6">
            {isUpdate ? 'You can update your Google Gemini API key here.' : 'To get started, please enter your Google Gemini API key. Your key is stored securely in your browser and never leaves your device.'}
          </p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <input
              type={isKeyVisible ? 'text' : 'password'}
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="Enter your Gemini API Key"
              className="w-full bg-[#121212] border border-gray-600 rounded-md px-4 py-3 text-[#EAEAEA] focus:outline-none focus:ring-2 focus:ring-[#00A79D] pr-10"
            />
            <button
              type="button"
              onClick={() => setIsKeyVisible(!isKeyVisible)}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-white"
              aria-label={isKeyVisible ? 'Hide API key' : 'Show API key'}
            >
              {isKeyVisible ? <EyeOffIcon className="w-5 h-5"/> : <EyeIcon className="w-5 h-5"/>}
            </button>
          </div>
          <button
            type="submit"
            disabled={!key.trim()}
            className="w-full mt-6 bg-[#00A79D] text-white font-bold py-3 px-4 rounded-md hover:bg-teal-600 transition duration-200 disabled:bg-gray-600 disabled:cursor-not-allowed"
          >
            {isUpdate ? 'Save Changes' : 'Save and Continue'}
          </button>
        </form>
         <p className="text-xs text-gray-500 mt-4 text-center">
            You can find your API key on the Google AI Studio website.
          </p>
      </div>
    </div>
  );
};

export default ApiKeyModal;