import React, { useState } from 'react';
import type { ChatSession } from '../types';
import { PlusCircleIcon, SearchIcon, UserIcon, LogOutIcon, XIcon } from './Icons';
import { APP_TITLE } from '../constants';
import { useAuth } from '../contexts/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  chatSessions: ChatSession[];
  activeChatId: string | null;
  onChatSelect: (id: string) => void;
  onNewChat: () => void;
}

const ChatListItem: React.FC<{ session: ChatSession; isActive: boolean; onClick: () => void; }> = ({ session, isActive, onClick }) => {
    const formatDate = (date: Date) => {
        const now = new Date();
        const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
        if (diffInDays === 0) return 'Today';
        if (diffInDays === 1) return 'Yesterday';
        if (diffInDays < 7) return `${diffInDays} days ago`;
        return date.toLocaleDateString();
    }

    return (
        <button 
            onClick={onClick}
            className={`w-full text-left p-3 rounded-xl transition-colors duration-200 ${isActive ? 'bg-gray-200 dark:bg-zinc-700' : 'hover:bg-gray-200/70 dark:hover:bg-zinc-700/50'}`}
        >
            <div className="flex justify-between items-center mb-1">
                <p className="font-semibold text-sm text-gray-900 dark:text-zinc-100 truncate pr-2">{session.title}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 flex-shrink-0">{formatDate(session.timestamp)}</p>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 truncate">{session.lastMessage}</p>
        </button>
    )
};

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen, chatSessions, activeChatId, onChatSelect, onNewChat }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const { userProfile, accessToken, clearAuthData } = useAuth();

  const filteredSessions = chatSessions.filter(session => 
    session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    session.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
        {/* Overlay for mobile */}
        <div 
            className={`fixed inset-0 bg-black/50 z-30 md:hidden transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            onClick={() => setIsOpen(false)}
        />
        
        <aside className={`fixed top-0 left-0 h-full w-72 bg-gray-100 dark:bg-zinc-900 z-40 md:relative md:w-80 md:flex-shrink-0 flex flex-col p-4 border-r border-gray-200 dark:border-zinc-800 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
            {/* Sidebar Header */}
            <div className="flex-shrink-0 mb-4">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100">{APP_TITLE}</h2>
                    <button onClick={() => setIsOpen(false)} className="md:hidden p-1 rounded-full text-zinc-500 hover:bg-gray-200 dark:hover:bg-zinc-700">
                      <XIcon />
                    </button>
                </div>
                <button 
                    onClick={onNewChat}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-200 dark:bg-zinc-800 text-gray-900 dark:text-zinc-100 rounded-xl font-semibold hover:bg-gray-300 dark:hover:bg-zinc-700 transition-colors"
                >
                    <PlusCircleIcon />
                    New Chat
                </button>
                <div className="relative mt-4">
                    <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" />
                    <input 
                        type="text" 
                        placeholder="Search chats..." 
                        className="w-full bg-gray-200 dark:bg-zinc-800 pl-10 pr-4 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>
            {/* Chat List */}
            <nav className="flex-grow overflow-y-auto -mr-2 pr-2 space-y-1.5">
                {filteredSessions.map(session => (
                    <ChatListItem 
                        key={session.id} 
                        session={session} 
                        isActive={activeChatId === session.id} 
                        onClick={() => {
                            onChatSelect(session.id);
                            setIsOpen(false);
                        }}
                    />
                ))}
            </nav>

            {/* Sidebar Footer (Profile) */}
            <div className="flex-shrink-0 pt-4 border-t border-gray-200 dark:border-zinc-700/50">
                {accessToken ? (
                    <button onClick={clearAuthData} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-200 dark:hover:bg-zinc-700/50 transition-colors duration-200">
                        {userProfile?.picture ? (
                            <img src={userProfile.picture} alt="Profile" className="w-10 h-10 rounded-full" />
                        ) : (
                            <div className="w-10 h-10 rounded-full bg-gray-300 dark:bg-zinc-700 flex items-center justify-center">
                                <UserIcon />
                            </div>
                        )}
                        <div className="text-left">
                            <p className="font-semibold text-sm text-gray-900 dark:text-zinc-100">{userProfile?.name || 'Signed In'}</p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">Sign out</p>
                        </div>
                    </button>
                ) : (
                    <button className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-200 dark:hover:bg-zinc-700/50 transition-colors duration-200">
                        <div className="w-10 h-10 rounded-full bg-gray-300 dark:bg-zinc-700 flex items-center justify-center">
                            <UserIcon />
                        </div>
                        <div className="text-left">
                            <p className="font-semibold text-sm text-gray-900 dark:text-zinc-100">Sign In</p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">Sync your chat history</p>
                        </div>
                    </button>
                )}
            </div>
        </aside>
    </>
  );
};