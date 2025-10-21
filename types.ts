export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  // Store file data for resubmission (e.g., for regeneration)
  fileData?: {
    base64: string;
    mimeType: string;
    fileName: string;
  };
  // For UI preview only
  filePreviewUrl?: string;
}

export interface ChatSession {
    id: string;
    title: string;
    lastMessage: string;
    timestamp: Date;
}