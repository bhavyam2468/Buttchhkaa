
import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { ChatHistory } from './components/ChatHistory';
import { MessageInput } from './components/MessageInput';
import type { Message } from './types';
import { APP_TITLE } from './constants';
import { GoogleGenAI, Chat, Part, Content } from "@google/genai";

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

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const chatRef = useRef<Chat | null>(null);
  
  const hasStarted = messages.length > 0;

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const initChat = () => {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
      chatRef.current = ai.chats.create({
        model: 'gemini-2.5-flash',
        history: [], // Start with an empty history
        config: {
          systemInstruction: 'You are a helpful and minimalist AI assistant. When providing mathematical formulas, use KaTeX syntax. For inline math, wrap the formula in single dollar signs (e.g., `$E=mc^2$`). For block-level math, wrap it in double dollar signs (e.g., `$$\\int x^2 dx$$`).',
        }
      });
    };
    initChat();
  }, []);

  const handleSendMessage = async (text: string, file: File | null = null) => {
    if ((!text.trim() && !file) || isLoading) return;

    let userMessage: Message;
    const messageParts: Part[] = [{ text }];

    if (file) {
      const base64Data = await fileToBase64(file);
      const filePreviewUrl = URL.createObjectURL(file);
      userMessage = {
        id: Date.now(),
        text,
        sender: 'user',
        filePreviewUrl,
        fileData: {
          base64: base64Data,
          mimeType: file.type,
        },
      };
      messageParts.unshift({
        inlineData: { data: base64Data, mimeType: file.type },
      });
    } else {
      userMessage = { id: Date.now(), text, sender: 'user' };
    }

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      if (!chatRef.current) {
        throw new Error("Chat session not initialized.");
      }

      const stream = await chatRef.current.sendMessageStream({ message: messageParts });

      let aiResponseText = '';
      let firstChunk = true;
      const aiMessageId = Date.now() + 1;

      for await (const chunk of stream) {
        aiResponseText += chunk.text;
        if (firstChunk) {
          const aiMessage: Message = {
            id: aiMessageId,
            text: aiResponseText,
            sender: 'ai',
          };
          setMessages(prev => [...prev, aiMessage]);
          firstChunk = false;
        } else {
          setMessages(prev =>
            prev.map(msg =>
              msg.id === aiMessageId ? { ...msg, text: aiResponseText } : msg
            )
          );
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: Date.now() + 1,
        text: 'Sorry, an error occurred while fetching the response. Please try again.',
        sender: 'ai',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleRegenerateResponse = async () => {
    if (isLoading) return;
  
    // Fix: Replace findLastIndex with a loop for wider compatibility.
    let lastUserMessageIndex = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].sender === 'user') {
        lastUserMessageIndex = i;
        break;
      }
    }
    
    if (lastUserMessageIndex === -1) return;
  
    const lastUserMessage = messages[lastUserMessageIndex];
    const historyUpToPrompt = messages.slice(0, lastUserMessageIndex);
  
    setMessages(historyUpToPrompt.concat(lastUserMessage));
    setIsLoading(true);
  
    try {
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
      let firstChunk = true;
      const aiMessageId = Date.now() + 1;
  
      for await (const chunk of stream) {
        aiResponseText += chunk.text;
        if (firstChunk) {
          const aiMessage: Message = { id: aiMessageId, text: aiResponseText, sender: 'ai' };
          setMessages(prev => [...prev, aiMessage]);
          firstChunk = false;
        } else {
          setMessages(prev => prev.map(msg => msg.id === aiMessageId ? { ...msg, text: aiResponseText } : msg));
        }
      }
    } catch (error) {
      console.error('Error regenerating response:', error);
      const errorMessage: Message = {
        id: Date.now() + 1,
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
      <div className="relative flex flex-col h-screen max-w-3xl lg:max-w-4xl xl:max-w-5xl 2xl:max-w-6xl mx-auto px-4 sm:px-6">
        <Header isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />
        
        <div className="flex-grow relative overflow-hidden">
          {/* Welcome Screen */}
          <div className={`absolute inset-0 flex flex-col items-center justify-center text-center transition-opacity duration-500 ease-in-out ${hasStarted ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-zinc-100 tracking-tight mb-2">{APP_TITLE}</h1>
            <p className="text-zinc-500 dark:text-zinc-400">Start the conversation below.</p>
          </div>
          
          {/* Chat History */}
          <ChatHistory 
            messages={messages} 
            isLoading={isLoading} 
            isVisible={hasStarted} 
            isDarkMode={isDarkMode}
            onRegenerate={handleRegenerateResponse} 
          />
        </div>

        <MessageInput onSendMessage={handleSendMessage} isLoading={isLoading} />
      </div>
    </div>
  );
};

export default App;