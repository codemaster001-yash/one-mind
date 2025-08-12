
import React from 'react';
import { KnowledgeSource } from '../types';
import { DocumentIcon, RefreshIcon, PencilIcon, TrashIcon } from './Icons';

interface KnowledgePanelProps {
  sources: KnowledgeSource[];
  onDelete: (sourceId: string) => void;
  onReIndex: (sourceId: string) => void;
  onEdit: (source: KnowledgeSource) => void;
}

const KnowledgePanel: React.FC<KnowledgePanelProps> = ({ sources, onDelete, onReIndex, onEdit }) => {
    
  const getStatusIndicator = (status: KnowledgeSource['status']) => {
    switch (status) {
      case 'indexed':
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">Indexed</span>;
      case 'pending':
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">Pending</span>;
      case 'error':
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">Error</span>;
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#121212]">
      <header className="flex items-center p-4 border-b border-gray-800 h-16 flex-shrink-0">
        <h1 className="text-xl font-semibold">Knowledge Base</h1>
      </header>
      <div className="flex-1 overflow-y-auto p-6">
        {sources.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
            <h2 className="text-2xl font-semibold text-gray-300">Your Knowledge Base is Empty</h2>
            <p className="mt-2">Click "Ingest File" in the sidebar to add your first document.</p>
          </div>
        ) : (
          <div className="bg-[#1E1E1E] border border-gray-800 rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-800">
              <thead className="bg-gray-900/50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Name</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Type</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Date Added</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Status</th>
                  <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {sources.map((source) => {
                  const canReIndex = !source.type.startsWith('website/');
                  return (
                    <tr key={source.id} className="hover:bg-gray-800/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                              <DocumentIcon className="w-5 h-5 mr-3 text-gray-400 flex-shrink-0"/>
                              <div className="text-sm font-medium text-gray-200 truncate" title={source.name}>{source.name}</div>
                          </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{source.type}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{new Date(source.createdAt).toLocaleDateString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{getStatusIndicator(source.status)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2">
                          {source.type === 'text/plain' && (
                            <button onClick={() => onEdit(source)} className="text-blue-400 hover:text-blue-300 p-1 rounded-md hover:bg-blue-500/10" title="Edit Content">
                              <PencilIcon className="w-5 h-5"/>
                            </button>
                          )}
                          <button 
                            onClick={() => onReIndex(source.id)} 
                            className="text-yellow-400 hover:text-yellow-300 p-1 rounded-md hover:bg-yellow-500/10 disabled:text-gray-600 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                            title={canReIndex ? "Re-index from original source" : "Re-indexing only available for file-based sources"}
                            disabled={!canReIndex}
                          >
                            <RefreshIcon className="w-5 h-5"/>
                          </button>
                          <button onClick={() => onDelete(source.id)} className="text-red-500 hover:text-red-400 p-1 rounded-md hover:bg-red-500/10" title="Delete Source">
                            <TrashIcon className="w-5 h-5"/>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default KnowledgePanel;