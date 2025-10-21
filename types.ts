export interface Message {
  id: number;
  text: string;
  sender: 'user' | 'ai';
  // Store file data for resubmission (e.g., for regeneration)
  fileData?: {
    base64: string;
    mimeType: string;
  };
  // For UI preview only
  filePreviewUrl?: string;
}
