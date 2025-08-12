
import React, { useEffect } from 'react';
import { CloseIcon, SpinnerIcon } from './Icons';

interface ToastProps {
  message: string;
  type: 'info' | 'success' | 'error';
  onClose: () => void;
}

const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
  const baseClasses = "fixed bottom-5 right-5 max-w-sm w-full bg-[#1E1E1E] border shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5";
  const typeClasses = {
    info: 'border-blue-500',
    success: 'border-green-500',
    error: 'border-red-500',
  };

  return (
    <div className={`${baseClasses} ${typeClasses[type]}`}>
      <div className="w-0 flex-1 p-4">
        <div className="flex items-start">
          {type === 'info' && <SpinnerIcon className="h-5 w-5 text-blue-400 mr-3" />}
          <div className="ml-3 flex-1">
            <p className="text-sm font-medium text-gray-200">{message}</p>
          </div>
        </div>
      </div>
      <div className="flex border-l border-gray-700">
        <button
          onClick={onClose}
          className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-gray-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <CloseIcon className="w-5 h-5"/>
        </button>
      </div>
    </div>
  );
};

export default Toast;
