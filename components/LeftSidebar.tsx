
import React from 'react';
import { ChatSession } from '../types';
import { LogoIcon, PlusIcon, DoubleArrowLeftIcon, DoubleArrowRightIcon, ChatIcon, KnowledgeIcon, LinkIcon, TrashIcon, SpinnerIcon, SettingsIcon } from './Icons';

type View = 'chat' | 'knowledge';

interface LeftSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  view: View;
  onSetView: (view: View) => void;
  sessions: ChatSession[];
  activeSessionId: string | null;
  isNamingSessionId: string | null;
  onNewChat: () => void;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onIngestFileClick: () => void;
  onIngestUrlClick: () => void;
  isIngesting: boolean;
  onOpenSettings: () => void;
}

const LeftSidebar: React.FC<LeftSidebarProps> = ({
  isOpen, onToggle, view, onSetView, sessions, activeSessionId, isNamingSessionId, onNewChat, onSelectSession, onDeleteSession, onIngestFileClick, onIngestUrlClick, isIngesting, onOpenSettings
}) => {
  return (
    <aside className={`flex flex-col bg-[#1E1E1E] border-r border-gray-800 transition-all duration-300 ease-in-out ${isOpen ? 'w-64' : 'w-20'}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 h-16 border-b border-gray-800 flex-shrink-0">
         <div className={`flex items-center gap-2 overflow-hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 w-0'}`}>
            <LogoIcon className="w-8 h-8 text-[#00A79D] flex-shrink-0" />
            <span className="font-bold text-xl whitespace-nowrap">1Mind</span>
        </div>
        <button onClick={onToggle} className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg">
          {isOpen ? <DoubleArrowLeftIcon className="w-5 h-5"/> : <DoubleArrowRightIcon className="w-5 h-5"/>}
        </button>
      </div>

      {/* Main Actions */}
      <div className="p-4 space-y-2 flex-shrink-0">
         <NavItem icon={<ChatIcon className="w-5 h-5"/>} label="Chat" isActive={view === 'chat'} isSidebarOpen={isOpen} onClick={() => onSetView('chat')} />
         <NavItem icon={<KnowledgeIcon className="w-5 h-5"/>} label="Knowledge" isActive={view === 'knowledge'} isSidebarOpen={isOpen} onClick={() => onSetView('knowledge')} />
      </div>
      
      <div className="px-4 pb-4 border-b border-gray-800 flex-shrink-0 space-y-2">
        <button onClick={onIngestFileClick} disabled={isIngesting} className="w-full flex items-center justify-center gap-2 bg-[#00A79D] text-white font-semibold py-2.5 px-4 rounded-lg hover:bg-teal-600 transition-colors duration-200 disabled:bg-gray-600 disabled:cursor-not-allowed">
          {isIngesting ? <SpinnerIcon className="w-5 h-5"/> : <PlusIcon className="w-5 h-5"/>}
          {isOpen && <span className="whitespace-nowrap">Ingest File</span>}
        </button>
         <button onClick={onIngestUrlClick} disabled={isIngesting} className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white font-semibold py-2.5 px-4 rounded-lg hover:bg-indigo-500 transition-colors duration-200 disabled:bg-gray-600 disabled:cursor-not-allowed">
          {isIngesting ? <SpinnerIcon className="w-5 h-5"/> : <LinkIcon className="w-5 h-5"/>}
          {isOpen && <span className="whitespace-nowrap">Ingest from URL</span>}
        </button>
      </div>

      {/* Chat Sessions */}
      <div className="flex-1 p-4 space-y-2 overflow-y-auto">
        <div className="flex items-center justify-between mb-2">
            <h3 className={`text-sm font-semibold text-gray-400 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0'}`}>Sessions</h3>
             <button onClick={onNewChat} className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded-md">
                <PlusIcon className="w-5 h-5"/>
            </button>
        </div>
        <div className="space-y-1">
            {sessions.map(session => (
                 <SessionItem 
                    key={session.id}
                    session={session}
                    isActive={session.id === activeSessionId}
                    isNaming={session.id === isNamingSessionId}
                    isSidebarOpen={isOpen}
                    onClick={() => onSelectSession(session.id)}
                    onDelete={(e) => {
                        e.stopPropagation();
                        onDeleteSession(session.id);
                    }}
                 />
            ))}
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-800 flex-shrink-0">
        <NavItem 
          icon={<SettingsIcon className="w-5 h-5"/>} 
          label="Settings" 
          isActive={false} 
          isSidebarOpen={isOpen} 
          onClick={onOpenSettings} 
        />
      </div>
    </aside>
  );
};

const NavItem: React.FC<{icon: React.ReactNode, label: string, isActive: boolean, isSidebarOpen: boolean, onClick: ()=>void}> = 
({ icon, label, isActive, isSidebarOpen, onClick }) => (
    <button onClick={onClick} className={`w-full flex items-center gap-3 py-2 px-3 rounded-md text-sm font-medium transition-colors ${isActive ? 'bg-gray-700 text-white' : 'text-gray-400 hover:bg-gray-700 hover:text-white'}`}>
        {icon}
        {isSidebarOpen && <span className="whitespace-nowrap">{label}</span>}
    </button>
);

const SessionItem: React.FC<{session: ChatSession, isActive: boolean, isNaming: boolean, isSidebarOpen: boolean, onClick: ()=>void, onDelete: (e: React.MouseEvent) => void}> =
({ session, isActive, isNaming, isSidebarOpen, onClick, onDelete }) => (
     <div className="group relative rounded-md">
        <button onClick={onClick} className={`w-full text-left flex items-center gap-3 py-2 px-3 rounded-md text-sm transition-colors truncate ${isActive ? 'bg-teal-900/50 text-teal-300' : 'text-gray-400 hover:bg-gray-700/50 hover:text-gray-200'}`}>
            <ChatIcon className="w-4 h-4 flex-shrink-0" />
            {isSidebarOpen && <span className="truncate flex-1">{session.name}</span>}
            {isSidebarOpen && isNaming && <SpinnerIcon className="w-4 h-4 ml-auto flex-shrink-0" />}
        </button>
        {isSidebarOpen && (
            <button 
                onClick={onDelete} 
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                aria-label={`Delete chat ${session.name}`}
            >
                <TrashIcon className="w-4 h-4" />
            </button>
        )}
    </div>
)

export default LeftSidebar;
