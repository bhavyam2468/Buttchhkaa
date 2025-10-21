import React, { useState, useRef } from 'react';
import { SendIcon, PlusIcon, XIcon, FileIcon } from './Icons';
import { STYLING } from '../constants';

interface MessageInputProps {
  onSendMessage: (text: string, file: File | null) => void;
  isLoading: boolean;
}

const ACCEPTED_FILE_TYPES = "image/*,application/pdf,.txt,.js,.py,.html,.css,.json,.xml,.csv,.md";

export const MessageInput: React.FC<MessageInputProps> = ({ onSendMessage, isLoading }) => {
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      if (selectedFile.type.startsWith('image/')) {
        setFilePreview(URL.createObjectURL(selectedFile));
      } else {
        setFilePreview('file'); // Use a generic indicator for non-image files
      }
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    setFilePreview(null);
    if(fileInputRef.current) {
        fileInputRef.current.value = ""; // Reset the file input
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || (!text.trim() && !file)) return;
    onSendMessage(text, file);
    setText('');
    handleRemoveFile(); // Clear file from input after sending
  };

  return (
    <div className="absolute bottom-6 left-4 right-4 sm:left-6 sm:right-6">
      {file && (
        <div className="mb-3 p-3 bg-gray-100 dark:bg-zinc-800 rounded-xl flex items-center justify-between animate-in fade-in slide-in-from-bottom-4 duration-300">
           <div className="flex items-center gap-3 min-w-0">
              {filePreview && file.type.startsWith('image/') ? (
                <img src={filePreview} alt="Preview" className="w-12 h-12 rounded-lg object-cover" />
              ) : (
                <div className="w-12 h-12 flex-shrink-0 flex items-center justify-center bg-gray-200 dark:bg-zinc-700 rounded-lg">
                    <FileIcon />
                </div>
              )}
              <span className="text-sm font-medium text-gray-700 dark:text-zinc-300 truncate">{file.name}</span>
           </div>
           <button
             onClick={handleRemoveFile}
             className="p-1.5 rounded-full text-zinc-500 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-700 focus:outline-none flex-shrink-0 ml-2"
             aria-label="Remove file"
           >
             <XIcon />
           </button>
        </div>
      )}
      <form
        onSubmit={handleSubmit}
        className="relative bg-gray-50/80 dark:bg-zinc-800/80 backdrop-blur-xl rounded-3xl shadow-2xl dark:shadow-[0_10px_40px_rgba(0,0,0,0.4)] border border-gray-200/90 dark:border-zinc-700/60"
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept={ACCEPTED_FILE_TYPES}
          disabled={isLoading}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading}
          className={`absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full ${STYLING.transition} ${isLoading ? 'cursor-not-allowed text-gray-400 dark:text-zinc-500' : 'text-zinc-500 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-700'}`}
          aria-label="Attach file"
        >
          <PlusIcon />
        </button>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask me anything..."
          className={`w-full py-4 pl-14 pr-16 bg-transparent text-gray-900 dark:text-zinc-100 placeholder-gray-500 dark:placeholder-zinc-400 focus:outline-none ${STYLING.transition}`}
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || (!text.trim() && !file)}
          className={`absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full ${STYLING.transition} ${isLoading || (!text.trim() && !file) ? 'bg-gray-200 dark:bg-zinc-700 text-gray-400 dark:text-zinc-500 cursor-not-allowed' : 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700 dark:bg-zinc-200 dark:text-zinc-800 dark:hover:bg-zinc-300'}`}
          aria-label="Send message"
        >
          <SendIcon />
        </button>
      </form>
    </div>
  );
};
