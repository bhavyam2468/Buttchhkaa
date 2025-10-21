import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { ChatHistory } from './components/ChatHistory';
import { MessageInput } from './components/MessageInput';
import { Sidebar } from './components/Sidebar';
import type { Message, ChatSession } from './types';
import { APP_TITLE } from './constants';
import { GoogleGenAI, Chat, Part, Content } from "@google/genai";

const LOCAL_STORAGE_SESSIONS_KEY = 'gemini-chat:sessions';
const LOCAL_STORAGE_HISTORY_KEY = 'gemini-chat:history';


// Helper function to convert a File to a base64 string
const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      // result is "data:mime/type;base64,the-real-base-64-string"
      // we just want "the-real-base-64-string"
      resolve((reader.result as string).split(',')[1]);
    };
    reader.onerror = (error) => reject(error);
  });
  
const buildApiHistory = (msgs: Message[]): Content[] => {
    return msgs.map(message => {
      const parts: Part[] = [];
      if (message.text) parts.push({ text: message.text });
      if (message.fileData) {
        parts.unshift({
          inlineData: {
            data: message.fileData.base64,
            mimeType: message.fileData.mimeType,
          }
        });
      }
      return {
        role: message.sender === 'user' ? 'user' : 'model',
        parts,
      };
    });
};

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [allChatsHistory, setAllChatsHistory] = useState<Record<string, Message[]>>({});
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  
  const chatRef = useRef<Chat | null>(null);
  
  const hasStarted = messages.length > 0;

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Load from localStorage on initial mount
  useEffect(() => {
    try {
      const savedSessions = localStorage.getItem(LOCAL_STORAGE_SESSIONS_KEY);
      const savedHistory = localStorage.getItem(LOCAL_STORAGE_HISTORY_KEY);

      if (savedSessions) {
        const sessions = JSON.parse(savedSessions).map((s: ChatSession) => ({
          ...s,
          timestamp: new Date(s.timestamp), // Re-hydrate Date objects
        }));
        setChatSessions(sessions);
      }
      if (savedHistory) {
        setAllChatsHistory(JSON.parse(savedHistory));
      }
    } catch (error) {
      console.error("Failed to load data from localStorage", error);
    }
  }, []);

  // Save to localStorage whenever sessions or history change
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_SESSIONS_KEY, JSON.stringify(chatSessions));
      localStorage.setItem(LOCAL_STORAGE_HISTORY_KEY, JSON.stringify(allChatsHistory));
    } catch (error) {
      console.error("Failed to save data to localStorage", error);
    }
  }, [chatSessions, allChatsHistory]);

  // Effect to handle active chat change
  useEffect(() => {
    const currentHistory = activeChatId ? allChatsHistory[activeChatId] : [];
    setMessages(currentHistory || []);
    
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
    chatRef.current = ai.chats.create({
      model: 'gemini-2.5-flash',
      history: buildApiHistory(currentHistory || []),
      config: {
        systemInstruction: 'You are a helpful and minimalist AI assistant. When providing mathematical formulas, use KaTeX syntax. For inline math, wrap the formula in single dollar signs (e.g., `$E=mc^2$`). For block-level math, wrap it in double dollar signs (e.g., `$$\\int x^2 dx$$`).',
      }
    });
  }, [activeChatId, allChatsHistory]);

  const handleSendMessage = async (text: string, file: File | null = null) => {
    if ((!text.trim() && !file) || isLoading) return;

    let userMessage: Message;
    const messageParts: Part[] = [{ text }];
    const messageId = crypto.randomUUID();

    if (file) {
      const base64Data = await fileToBase64(file);
      const filePreviewUrl = URL.createObjectURL(file);
      userMessage = {
        id: messageId,
        text,
        sender: 'user',
        filePreviewUrl,
        fileData: {
          base64: base64Data,
          mimeType: file.type,
          fileName: file.name,
        },
      };
      messageParts.unshift({
        inlineData: { data: base64Data, mimeType: file.type },
      });
    } else {
      userMessage = { id: messageId, text, sender: 'user' };
    }

    let currentChatId = activeChatId;
    const isNewChat = !currentChatId;

    if (isNewChat) {
        currentChatId = crypto.randomUUID();
        setActiveChatId(currentChatId);
    }

    const updatedMessages = [...(allChatsHistory[currentChatId!] || []), userMessage];
    setMessages(updatedMessages); // Update UI immediately
    setIsLoading(true);

    try {
      if (!chatRef.current) {
        throw new Error("Chat session not initialized.");
      }

      const stream = await chatRef.current.sendMessageStream({ message: messageParts });

      let aiResponseText = '';
      const aiMessageId = crypto.randomUUID();

      for await (const chunk of stream) {
        aiResponseText += chunk.text;
        setMessages(prevMsgs => {
            const existingAiMsgIndex = prevMsgs.findIndex(msg => msg.id === aiMessageId);
            if (existingAiMsgIndex !== -1) {
                const newMsgs = [...prevMsgs];
                newMsgs[existingAiMsgIndex] = { ...newMsgs[existingAiMsgIndex], text: aiResponseText };
                return newMsgs;
            } else {
                return [...prevMsgs, { id: aiMessageId, text: aiResponseText, sender: 'ai' }];
            }
        });
      }
      
      const finalAiMessage: Message = { id: aiMessageId, text: aiResponseText, sender: 'ai' };
      const finalMessagesForChat = [...updatedMessages, finalAiMessage];
      setAllChatsHistory(prev => ({ ...prev, [currentChatId!]: finalMessagesForChat }));

      setChatSessions(prevSessions => {
        const existingSession = prevSessions.find(s => s.id === currentChatId!);
        const newTitle = text.substring(0, 40) + (text.length > 40 ? '...' : '');

        const updatedSession: ChatSession = {
            id: currentChatId!,
            title: isNewChat ? newTitle : existingSession!.title,
            lastMessage: text,
            timestamp: new Date(),
        };
        const otherSessions = prevSessions.filter(s => s.id !== currentChatId!);
        return [updatedSession, ...otherSessions];
      });

    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        text: 'Sorry, an error occurred while fetching the response. Please try again.',
        sender: 'ai',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleRegenerateResponse = async () => {
    if (isLoading || !activeChatId) return;

    const currentMessages = allChatsHistory[activeChatId];
    if (!currentMessages || currentMessages.length === 0) return;
  
    let lastUserMessageIndex = -1;
    for (let i = currentMessages.length - 1; i >= 0; i--) {
      if (currentMessages[i].sender === 'user') {
        lastUserMessageIndex = i;
        break;
      }
    }
    
    if (lastUserMessageIndex === -1) return;
  
    const lastUserMessage = currentMessages[lastUserMessageIndex];
    const historyUpToPrompt = currentMessages.slice(0, lastUserMessageIndex);
  
    const newUiMessages = [...historyUpToPrompt, lastUserMessage];
    setMessages(newUiMessages);
    setIsLoading(true);
  
    try {
      const apiHistory = buildApiHistory(historyUpToPrompt);
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
      chatRef.current = ai.chats.create({
        model: 'gemini-2.5-flash',
        history: apiHistory,
        config: {
          systemInstruction: 'You are a helpful and minimalist AI assistant. When providing mathematical formulas, use KaTeX syntax. For inline math, wrap the formula in single dollar signs (e.g., `$E=mc^2$`). For block-level math, wrap it in double dollar signs (e.g., `$$\\int x^2 dx$$`).',
        }
      });
  
      const messageParts: Part[] = [{ text: lastUserMessage.text }];
      if (lastUserMessage.fileData) {
        messageParts.unshift({
          inlineData: {
            data: lastUserMessage.fileData.base64,
            mimeType: lastUserMessage.fileData.mimeType,
          }
        });
      }
  
      const stream = await chatRef.current.sendMessageStream({ message: messageParts });
  
      let aiResponseText = '';
      const aiMessageId = crypto.randomUUID();
  
      for await (const chunk of stream) {
        aiResponseText += chunk.text;
        setMessages(prevMsgs => {
            const existingAiMsgIndex = prevMsgs.findIndex(msg => msg.id === aiMessageId);
            if (existingAiMsgIndex !== -1) {
                const newMsgs = [...prevMsgs];
                newMsgs[existingAiMsgIndex].text = aiResponseText;
                return newMsgs;
            } else {
                return [...prevMsgs, { id: aiMessageId, text: aiResponseText, sender: 'ai' }];
            }
        });
      }

      const finalAiMessage: Message = { id: aiMessageId, text: aiResponseText, sender: 'ai' };
      const finalMessagesForChat = [...newUiMessages, finalAiMessage];

      setAllChatsHistory(prev => ({ ...prev, [activeChatId]: finalMessagesForChat }));
      setChatSessions(prevSessions => {
          const updatedSession = { 
              ...prevSessions.find(s => s.id === activeChatId)!,
              lastMessage: lastUserMessage.text,
              timestamp: new Date() 
          };
          const otherSessions = prevSessions.filter(s => s.id !== activeChatId);
          return [updatedSession, ...otherSessions];
      });

    } catch (error) {
      console.error('Error regenerating response:', error);
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        text: 'Sorry, an error occurred while regenerating the response.',
        sender: 'ai',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="bg-gray-100 dark:bg-zinc-900 min-h-screen font-sans text-gray-800 dark:text-zinc-200 transition-colors duration-300">
      <div className="flex h-screen w-full">
        <Sidebar 
          isOpen={isSidebarOpen} 
          setIsOpen={setIsSidebarOpen} 
          chatSessions={chatSessions}
          activeChatId={activeChatId}
          onChatSelect={setActiveChatId}
          onNewChat={() => {
            setActiveChatId(null);
          }}
        />
        <main className="flex-1 flex flex-col h-screen overflow-hidden">
            <div className="relative flex flex-col h-full max-w-3xl lg:max-w-4xl xl:max-w-5xl 2xl:max-w-6xl mx-auto px-4 sm:px-6 w-full">
                <Header 
                    isDarkMode={isDarkMode} 
                    setIsDarkMode={setIsDarkMode} 
                    onMenuClick={() => setIsSidebarOpen(true)}
                />
                
                <div className="flex-grow relative overflow-hidden">
                {/* Welcome Screen */}
                <div className={`absolute inset-0 flex flex-col items-center justify-center text-center transition-opacity duration-500 ease-in-out ${hasStarted || activeChatId ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                    <h1 className="text-4xl font-bold text-gray-900 dark:text-zinc-100 tracking-tight mb-2">{APP_TITLE}</h1>
                    <p className="text-zinc-500 dark:text-zinc-400">Start the conversation below.</p>
                </div>
                
                {/* Chat History */}
                <ChatHistory 
                    messages={messages} 
                    isLoading={isLoading} 
                    isVisible={hasStarted || !!activeChatId} 
                    isDarkMode={isDarkMode}
                    onRegenerate={handleRegenerateResponse} 
                />
                </div>

                <MessageInput onSendMessage={handleSendMessage} isLoading={isLoading} />
            </div>
        </main>
      </div>
    </div>
  );
};

export default App;