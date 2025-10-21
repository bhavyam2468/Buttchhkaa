import React, { useEffect, useRef, useState } from 'react';
import type { Message } from '../types';
import { STYLING } from '../constants';
import { AnimatedMessage } from './AnimatedMessage';
import { CheckIcon, CopyIcon, RefreshIcon, FileIcon } from './Icons';

interface ChatHistoryProps {
  messages: Message[];
  isLoading: boolean;
  isVisible: boolean;
  isDarkMode: boolean;
  onRegenerate: () => void;
}

export const ChatHistory: React.FC<ChatHistoryProps> = ({ messages, isLoading, isVisible, isDarkMode, onRegenerate }) => {
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(id);
    setTimeout(() => {
      setCopiedMessageId(null);
    }, 2000);
  };

  const scrollToBottom = () => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  return (
    <div className={`h-full overflow-y-auto py-8 pr-2 -mr-2 space-y-8 pb-40 transition-opacity duration-500 ease-in-out ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
      {messages.map((message, index) => {
        const isLastMessage = index === messages.length - 1;
        const isLastAiMessage = isLastMessage && message.sender === 'ai';
        const isStreaming = isLastAiMessage && isLoading;

        return (
          <div key={message.id} className={`group flex flex-col ${message.sender === 'user' ? 'items-end' : 'items-start'}`}>
            {/* Message bubble container */}
            <div className={`max-w-md lg:max-w-lg ${message.sender === 'ai' ? 'w-full' : ''}`}>
              {message.sender === 'user' ? (
                <div className={`p-4 bg-gray-200 dark:bg-zinc-800 text-gray-900 dark:text-zinc-100 ${STYLING.borderRadiusLarge} shadow-md`}>
                  {message.fileData && (
                    <div className="mb-2">
                      {message.fileData.mimeType.startsWith('image/') ? (
                        <img src={message.filePreviewUrl} alt="Attachment" className="rounded-lg max-h-72 w-auto" />
                      ) : (
                        <div className="p-3 bg-gray-100 dark:bg-zinc-700 rounded-xl flex items-center gap-3">
                          <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center bg-gray-200 dark:bg-zinc-600 rounded-lg">
                            <FileIcon />
                          </div>
                          <span className="text-sm font-medium text-gray-700 dark:text-zinc-200 truncate">{message.fileData.fileName}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {message.text && <p className="text-base leading-relaxed">{message.text}</p>}
                </div>
              ) : (
                <AnimatedMessage
                  text={message.text}
                  isStreaming={isStreaming}
                  isDarkMode={isDarkMode}
                />
              )}
            </div>
            
            {/* Actions container */}
            <div className="flex-shrink-0 mt-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <button
                    onClick={() => handleCopy(message.text, message.id)}
                    className="p-1.5 rounded-full text-zinc-500 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-700 focus:outline-none"
                    aria-label="Copy message"
                >
                    {copiedMessageId === message.id ? <CheckIcon /> : <CopyIcon />}
                </button>
                {isLastAiMessage && !isLoading && (
                   <button
                    onClick={onRegenerate}
                    className="p-1.5 rounded-full text-zinc-500 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-700 focus:outline-none"
                    aria-label="Regenerate response"
                   >
                     <RefreshIcon />
                   </button>
                )}
            </div>
          </div>
        );
      })}
      {/* Show loading dots only after user message, before AI response starts streaming */}
      {isLoading && messages.length > 0 && messages[messages.length - 1].sender === 'user' && <LoadingIndicator />}
      <div ref={endOfMessagesRef} />
    </div>
  );
};

const LoadingIndicator: React.FC = () => (
  <div className="flex items-start">
    <div className="flex items-center space-x-2">
       <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
       <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
       <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce"></div>
    </div>
  </div>
);