declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}
import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { ChatHistory } from './components/ChatHistory';
import { MessageInput } from './components/MessageInput';
import { Sidebar } from './components/Sidebar';
import GoogleAuth from './components/GoogleAuth';
import type { Message, ChatSession, ChatMetadata } from './types';
import { APP_TITLE } from './constants';
import { GoogleGenAI, Chat, Part, Content } from "@google/genai";
import { v4 as uuidv4 } from 'uuid';
import { useAuth } from './contexts/AuthContext';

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
  console.log("[DEBUG] App component mounted");

  // Predeclare helper functions to satisfy TypeScript hoisting
  // Removed duplicate definition of updateFileContent to prevent redeclaration

  // Removed duplicate definition of handleCreateNewChat to prevent redeclaration
  const { accessToken, userProfile, setAuthData } = useAuth(); // Use the auth hook
  const [messages, setMessages] = useState<Message[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [allChatsHistory, setAllChatsHistory] = useState<Record<string, Message[]>>({});
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isDriveApiReady, setIsDriveApiReady] = useState(false);
  const [chatMetadata, setChatMetadata] = useState<ChatMetadata | null>(null);
  const [chatMetadataFileId, setChatMetadataFileId] = useState<string | null>(null);
  const [activeChatFileId, setActiveChatFileId] = useState<string | null>(null);
  
  const chatRef = useRef<Chat | null>(null);

  const hasStarted = messages.length > 0;

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Clear localStorage and rely on Drive API storage
  useEffect(() => {
    localStorage.removeItem(LOCAL_STORAGE_SESSIONS_KEY);
    localStorage.removeItem(LOCAL_STORAGE_HISTORY_KEY);
  }, []);

  // Save chat metadata and messages to Drive when changes occur
  useEffect(() => {
    const saveToDrive = async () => {
      if (!isDriveApiReady || !chatMetadata || !chatMetadataFileId) return;
      try {
        await updateFileContent(chatMetadataFileId, JSON.stringify(chatMetadata));
        if (activeChatId && allChatsHistory[activeChatId] && activeChatFileId) {
          await updateFileContent(activeChatFileId, JSON.stringify(allChatsHistory[activeChatId]));
        }
      } catch (error) {
        console.error("Failed to save data to Drive", error);
      }
    };
    saveToDrive();
  }, [chatMetadata, allChatsHistory, activeChatId, isDriveApiReady, chatMetadataFileId, activeChatFileId]);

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
        currentChatId = uuidv4();
        setActiveChatId(currentChatId);
        await handleCreateNewChat(currentChatId, text);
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


  // Local state for accessToken and userProfile are now managed by AuthContext

  const initClient = (token: string) => {
    window.gapi.client.init({
      // No API key needed for drive.appdata scope with access token
    }).then(() => {
      console.log("gapi.client initialized.");
      window.gapi.client.load('https://www.googleapis.com/discovery/v1/apis/drive/v3/rest').then(() => {
        console.log("Google Drive API loaded.");
        window.gapi.client.setToken({ access_token: token });
        setIsDriveApiReady(true); // Set Drive API ready state
      });
    });
  };

  const handleAuthSuccess = (tokenResponse: any) => {
    console.log("[DEBUG] Authentication successful:", tokenResponse);
    try {
      const parts = tokenResponse.credential.split('.');
      const decodedPayload = JSON.parse(atob(parts[1]));
      console.log("[DEBUG] Decoded ID Token payload:", decodedPayload);
      setAuthData(tokenResponse.access_token, decodedPayload);
      window.gapi.load('client', () => initClient(tokenResponse.access_token));
    } catch (error) {
      console.error("[ERROR] Failed to decode ID token:", error);
    }
  };

  // New helper: updateFileContent for Google Drive API
  const updateFileContent = async (fileId: string, content: string): Promise<boolean> => {
    try {
      const response = await window.gapi.client.request({
        path: `/upload/drive/v3/files/${fileId}`,
        method: "PATCH",
        params: { uploadType: "media" },
        headers: { "Content-Type": "application/json" },
        body: content,
      });
      console.log("[DEBUG] Updated Drive file:", response);
      return true;
    } catch (error) {
      console.error("[ERROR] Failed to update file:", error);
      return false;
    }
  };

  // Function to create new chat session and initialize local storage
  const handleCreateNewChat = async (chatId: string, title: string) => {
    try {
      console.log("[DEBUG] Creating new chat session:", chatId);
      const newSession: ChatSession = {
        id: chatId,
        title,
        lastMessage: "",
        timestamp: new Date(),
      };
      setChatSessions(prev => [newSession, ...prev]);
      setAllChatsHistory(prev => ({ ...prev, [chatId]: [] }));
      localStorage.setItem(LOCAL_STORAGE_SESSIONS_KEY, JSON.stringify([...chatSessions, newSession]));
    } catch (error) {
      console.error("[ERROR] Failed to create chat:", error);
    }
  };

  const getOrCreateMetadataFile = async (): Promise<{ id: string, content: string }> => {
    const FILE_NAME = 'chat_metadata.json';
    const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';

    try {
      // Search for the file in AppDataFolder
      const response = await window.gapi.client.drive.files.list({
        q: `'appDataFolder' in parents and name = '${FILE_NAME}'`,
        spaces: 'appDataFolder',
        fields: 'files(id, name, mimeType)',
      });

      if (response.result.files && response.result.files.length > 0) {
        const file = response.result.files;
        console.log(`Found existing file: ${file.name} (ID: ${file.id})`);

        // Fetch file content
        const fileResponse = await window.gapi.client.drive.files.get({
          fileId: file.id!,
          alt: 'media',
        });
        return { id: file.id!, content: fileResponse.body };
      } else {
        console.log(`File ${FILE_NAME} not found. Creating new file.`);
        // Create a new file
        const fileMetadata = {
          name: FILE_NAME,
          parents: ['appDataFolder'],
        };
        const media = {
          mimeType: 'application/json',
          body: '{}', // Initial empty JSON object
        };
        const createResponse = await window.gapi.client.drive.files.create({
          resource: fileMetadata,
          media: media,
          fields: 'id, name',
        });
        console.log(`Created new file: ${createResponse.result.name} (ID: ${createResponse.result.id})`);
        return { id: createResponse.result.id!, content: '{}' };
      }
    } catch (error) {
      console.error('Error getting or creating metadata file:', error);
      throw error; // Re-throw to be handled by caller
    }
  };

  const createChatMessageFile = async (chatId: string, initialMessages: any[]): Promise<string> => {
    const FILE_NAME = `chat_${chatId}.json`;
    try {
      const fileMetadata = {
        name: FILE_NAME,
        parents: ['appDataFolder'],
      };
      const media = {
        mimeType: 'application/json',
        body: JSON.stringify(initialMessages),
      };
      const createResponse = await window.gapi.client.drive.files.create({
        resource: fileMetadata,
        media: media,
        fields: 'id, name',
      });
      console.log(`Created new chat message file: ${createResponse.result.name} (ID: ${createResponse.result.id})`);
      return createResponse.result.id!;
    } catch (error) {
      console.error('Error creating chat message file:', error);
      throw error;
    }
  };

  const updateChatMessageFile = async (fileId: string, updatedMessages: any[]): Promise<boolean> => {
    try {
      const response = await window.gapi.client.request({
        path: `/upload/drive/v3/files/${fileId}`,
        method: 'PATCH',
        params: {
          uploadType: 'media',
        },
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedMessages),
      });
      console.log(`Updated chat message file (ID: ${fileId}):`, response);
      return true;
    } catch (error) {
      console.error(`Error updating chat message file (ID: ${fileId}):`, error);
      return false;
    }
  };

  // Effect to get or create metadata file when Drive API is ready
  useEffect(() => {
    if (isDriveApiReady) {
      getOrCreateMetadataFile()
        .then(({ id, content }) => {
          console.log(`Metadata file ready: ID=${id}, Content=${content}`);
          // Further actions with metadata can be performed here
        })
        .catch(error => {
          console.error("Failed to initialize metadata file:", error);
        });
    }
  }, [isDriveApiReady]);

  return (
    <div className="bg-gray-100 dark:bg-zinc-900 font-sans text-gray-800 dark:text-zinc-200 transition-colors duration-300" style={{ minHeight: '100dvh', height: '100dvh' }}>
      {!accessToken ? (
        <div className="flex flex-col items-center justify-center" style={{ height: '100dvh' }}>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-zinc-100 tracking-tight mb-4">{APP_TITLE}</h1>
          <p className="text-zinc-500 dark:text-zinc-400 mb-8">You can start chatting offline or sign in to sync with Drive.</p>
          <button
            onClick={() => {
              setAuthData("guest", { name: "Guest" });
              console.log("[DEBUG] Proceeding as Guest");
            }}
            className="px-6 py-2 mb-4 bg-zinc-800 text-white rounded hover:bg-zinc-700"
          >
            Continue as Guest
          </button>
          <GoogleAuth onAuthSuccess={handleAuthSuccess} />
        </div>
      ) : (
        <div className="flex w-full" style={{ height: '100dvh' }}>
          <Sidebar
            isOpen={isSidebarOpen}
            setIsOpen={setIsSidebarOpen}
            chatSessions={chatSessions}
            activeChatId={activeChatId}
            onChatSelect={setActiveChatId}
            onNewChat={async () => {
              const newChatId = uuidv4();
              await handleCreateNewChat(newChatId, "New Chat");
            }}
          />
          <main className="flex-1 flex flex-col overflow-hidden">
              <div className="relative flex flex-col h-full max-w-3xl lg:max-w-4xl xl:max-w-5xl 2xl:max-w-6xl mx-auto px-4 sm:px-6 w-full">
                  <Header
                      isDarkMode={isDarkMode}
                      setIsDarkMode={setIsDarkMode}
                      onMenuClick={() => setIsSidebarOpen(true)}
                  />
                  
                  <div className="flex-grow relative overflow-hidden">
                  <div className={`absolute inset-0 flex flex-col items-center justify-center text-center transition-opacity duration-500 ease-in-out ${activeChatId ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                      <h1 className="text-4xl font-bold text-gray-900 dark:text-zinc-100 tracking-tight mb-2">{APP_TITLE}</h1>
                      <p className="text-zinc-500 dark:text-zinc-400">Select a chat or start a new one.</p>
                  </div>
                  
                  <ChatHistory
                      messages={messages}
                      isLoading={isLoading}
                      isVisible={!!activeChatId}
                      isDarkMode={isDarkMode}
                      onRegenerate={handleRegenerateResponse}
                  />
                  </div>

                  <MessageInput onSendMessage={handleSendMessage} isLoading={isLoading} />
              </div>
          </main>
        </div>
      )}
    </div>
  );
};

export default App;