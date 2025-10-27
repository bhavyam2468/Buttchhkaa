# Minimalist AI Chat

Minimalist AI is a sophisticated yet streamlined chat application built with React, designed to provide an intuitive and efficient interface for interacting with advanced AI models. At its core, it leverages the Google GenAI API, specifically the `gemini-2.5-flash` model, to deliver powerful conversational capabilities. The application is crafted with a focus on a clean user experience, offering robust features for both offline chat sessions and authenticated synchronization with Google Drive for persistent data storage across devices.

This project aims to be a developer-friendly resource, providing a comprehensive understanding of its architecture, implementation details, and the reasoning behind key design decisions.

## Table of Contents

- [Project Overview](#project-overview)
  - [Key Features](#key-features)
  - [Architecture and Data Flow](#architecture-and-data-flow)
- [File Tree](#file-tree)
- [Core Concepts and Orchestration](#core-concepts-and-orchestration)
  - [Entry Points](#entry-points)
    - [`index.tsx`](/index.tsx): The Application's Foundation
    - [`App.tsx`](/App.tsx): The Central Orchestrator
  - [Authentication and State Management](#authentication-and-state-management)
    - [`contexts/AuthContext.tsx`](/contexts/AuthContext.tsx): Global Authentication State
    - [`components/GoogleAuth.tsx`](/components/GoogleAuth.tsx): Google Sign-In Integration
  - [UI Components](#ui-components)
    - [`components/Header.tsx`](/components/Header.tsx): Application Header
    - [`components/Sidebar.tsx`](/components/Sidebar.tsx): Navigation and Chat Management
    - [`components/ChatHistory.tsx`](/components/ChatHistory.tsx): Displaying Conversations
    - [`components/MessageInput.tsx`](/components/MessageInput.tsx): User Input and File Attachment
    - [`components/AnimatedMessage.tsx`](/components/AnimatedMessage.tsx): AI Response Animation
    - [`components/CodeBlock.tsx`](/components/CodeBlock.tsx): Syntax-Highlighted Code Snippets
    - [`components/Icons.tsx`](/components/Icons.tsx): Reusable SVG Icons
  - [Utilities](#utilities)
    - [`constants.ts`](/constants.ts): Application-Wide Constants
    - [`types.ts`](/types.ts): TypeScript Data Structures
  - [Google Drive Integration](#google-drive-integration)
    - [API Client Initialization](#api-client-initialization)
    - [File Management Helpers](#file-management-helpers)
    * [Data Synchronization Logic](#data-synchronization-logic)
- [Developer Information](#developer-information)
  - [File Locations Summary](#file-locations-summary)
  - [Key Functionalities Deep Dive](#key-functionalities-deep-dive)
    - [Starting a New Chat](#starting-a-new-chat)
    - [Sending a Message (with File Uploads)](#sending-a-message-with-file-uploads)
    - [Chat History and Persistence](#chat-history-and-persistence)
    - [Regenerating AI Response](#regenerating-ai-response)
    - [Authentication Flow](#authentication-flow)
    - [Dark Mode Implementation](#dark-mode-implementation)
- [Project Setup and Running](#project-setup-and-running)
- [Future Enhancements](#future-enhancements)

## Project Overview

Minimalist AI is a modern, single-page React application engineered for a seamless and efficient AI chat experience. It prioritizes a clean, uncluttered user interface, allowing users to focus on their conversations with the AI. The application is built with a robust architecture that integrates cutting-edge AI capabilities with practical data persistence solutions.

### Key Features

*   **Advanced AI Chat**: Powered by Google's Generative AI models (`gemini-2.5-flash`), offering intelligent and context-aware conversations. The AI is configured with specific instructions to be minimalist, helpful, and to format mathematical expressions using KaTeX syntax for clarity.
*   **User Authentication**: Provides flexibility with two modes of operation:
    *   **Guest Mode**: Allows immediate use of the chat functionality without requiring any sign-in.
    *   **Google Sign-In**: Enables users to authenticate via Google OAuth, granting access to enhanced features like data synchronization.
*   **Data Persistence via Google Drive**: For authenticated users, chat sessions and their entire message history are securely saved to the user's Google Drive `appDataFolder`. This ensures that conversations are preserved and accessible across different devices and sessions.
*   **File Uploads**: Users can enrich their conversations by attaching files (images, PDFs, text files, code files, etc.) directly to their messages. The application handles the conversion of these files into a format suitable for AI analysis.
*   **Theming**: Supports a user-friendly dark mode toggle, allowing users to switch between light and dark interfaces for comfortable viewing in various lighting conditions.
*   **Real-time Updates and Animations**: AI responses are streamed in real-time, with messages appearing character-by-character using a typing animation, enhancing the interactive feel of the chat.
*   **Code Snippet Handling**: Integrated support for rendering code blocks with syntax highlighting and a convenient copy-to-clipboard functionality.

### Architecture and Data Flow

The application follows a standard React-based architecture, emphasizing component-based development and state management.

1.  **Entry Points**:
    *   `index.tsx`: This file serves as the absolute starting point of the React application. It's responsible for initializing the React environment and rendering the main `App` component. Crucially, it wraps `App` within `AuthProvider`, establishing the global context for authentication state management from the very beginning.
    *   `App.tsx`: This is the heart of the application, acting as the central orchestrator. It manages the overall application state, including messages, user authentication status, sidebar visibility, active chat sessions, and the AI chat instance itself. It dynamically renders different UI states based on whether a user is authenticated or operating as a guest. `App.tsx` is responsible for all interactions with the Google GenAI API, handling message sending, receiving streamed responses, and managing conversation history. It also orchestrates the Google Drive API for data persistence, including saving and loading chat metadata and individual chat histories.

2.  **Authentication and State Management**:
    *   `contexts/AuthContext.tsx`: This file defines and provides the `AuthContext` using React's Context API. It manages the global state for `accessToken` and `userProfile`, along with functions to update and clear this authentication data. It also handles the persistence of this data to `localStorage`, ensuring that user sessions can be maintained across browser refreshes.
    *   `components/GoogleAuth.tsx`: This component is dedicated to handling the Google OAuth sign-in process. It utilizes the Google Identity Services library to render the sign-in button and manage the authentication flow. Upon successful authentication, it retrieves the user's profile information and access token, then updates the global authentication state via `AuthContext`. It also plays a role in initializing the Google GAPI client, which is necessary for subsequent Google Drive operations.

3.  **UI Components (`components/`)**: A collection of reusable React components that build the application's user interface.
    *   `components/Header.tsx`: Renders the top application bar, displaying the `APP_TITLE`, a toggle for dark mode (using `SunIcon` and `MoonIcon`), and a menu button (`MenuIcon`) that triggers the sidebar's visibility on smaller screens.
    *   `components/Sidebar.tsx`: Serves as the primary navigation hub. It displays a list of past chat sessions, allows users to search through them, and provides a prominent "New Chat" button (`PlusCircleIcon`). It also shows the user's profile information (if authenticated) and a sign-out option (`LogOutIcon`). The sidebar is designed to be responsive, appearing and disappearing on mobile devices via an overlay.
    *   `components/ChatHistory.tsx`: Responsible for rendering the entire conversation thread. It iterates through the `messages` array, displaying user messages (with potential file previews) and AI messages. AI messages are rendered using `AnimatedMessage` to create a typing effect. It includes interactive elements like copy-to-clipboard (`CopyIcon`, `CheckIcon`) for messages and a "Regenerate response" button (`RefreshIcon`) for the last AI message. It also manages scroll behavior to keep the latest messages in view and displays loading indicators.
    *   `components/MessageInput.tsx`: This component provides the user interface for sending messages and attaching files. It features a text input field, a submit button (`SendIcon`), and a file attachment mechanism (`PlusIcon`) that allows users to select files from their system. It displays a preview of attached files (images or generic file icons) and allows users to remove them.
    *   `components/AnimatedMessage.tsx`: Enhances the user experience by rendering AI messages with a dynamic typing animation. It uses `ReactMarkdown` with plugins for extended markdown support (like GitHub Flavored Markdown and MathJax/KaTeX) and integrates `CodeBlock.tsx` for beautifully formatted code snippets. The animation is controlled by the `isStreaming` prop and a character-by-character rendering interval.
    *   `components/CodeBlock.tsx`: Specifically designed to render code snippets within chat messages. It utilizes `react-syntax-highlighter` with Prism.js for syntax highlighting across various programming languages. It supports both dark (`oneDark`) and light (`oneLight`) themes based on the application's current mode and includes a convenient "Copy" button for easy code duplication.
    *   `components/Icons.tsx`: A utility file that exports a collection of reusable SVG icons. Each icon is a React functional component, designed to be easily integrated and styled throughout the application, providing consistent visual elements.

4.  **Utilities**:
    *   `constants.ts`: This file centralizes application-wide constants, ensuring consistency and simplifying maintenance. It exports the `APP_TITLE`, an `INITIAL_MESSAGES` array for default state, and a `STYLING` object containing reusable Tailwind CSS class strings for common UI elements like border-radius and transitions.
    *   `types.ts`: Defines the core TypeScript interfaces that structure the application's data. This includes `Message` (detailing message content, sender, and optional file data), `ChatSession` (representing a summary of a conversation), and `ChatMetadata` (for storing metadata about chat sessions, particularly for Google Drive persistence). These types enhance code safety and readability.

5.  **Google Drive Integration**: This functionality is primarily managed within `App.tsx`, utilizing helper functions to interact with the Google Drive API.
    *   **API Client Initialization**: The `initClient` function is critical for enabling Google Drive API access. It's called after a user successfully authenticates via Google.
        *   It initializes the `window.gapi.client` object, which is the primary interface for interacting with Google APIs.
        *   It then loads the Google Drive API v3 using `window.gapi.client.load('https://www.googleapis.com/discovery/v1/apis/drive/v3/rest')`. This makes the Drive API methods available.
        *   Crucially, it sets the authentication token using `window.gapi.client.setToken({ access_token: token })`, authorizing subsequent API calls.
        *   Finally, it sets the `isDriveApiReady` state to `true`, signaling that the application can now interact with Google Drive.

*   **File Management Helpers**: These functions encapsulate the logic for interacting with Google Drive files.
    *   **`updateFileContent(fileId: string, content: string): Promise<boolean>`**:
        *   **Purpose**: To update the content of an existing file in Google Drive.
        *   **Logic**: Makes a `PATCH` request to the Drive API's file upload endpoint (`/upload/drive/v3/files/${fileId}`). It specifies `uploadType: "media"` to replace the file's content with the provided `body` (which is the new `content` string, typically JSON). It logs the response or any errors. Returns `true` on success, `false` on failure.
    *   **`getOrCreateMetadataFile(): Promise<{ id: string, content: string }>`**:
        *   **Purpose**: To retrieve the application's main metadata file (`chat_metadata.json`) from Google Drive's `appDataFolder`, or create it if it doesn't exist.
        *   **Logic**:
            *   Searches for a file named `chat_metadata.json` within the `appDataFolder` using `window.gapi.client.drive.files.list`. The query `"'appDataFolder' in parents and name = 'chat_metadata.json'"` ensures it looks in the correct, private location.
            *   If the file is found, it fetches its content using `window.gapi.client.drive.files.get({ fileId: file.id!, alt: 'media' })` and returns the file ID and content.
            *   If the file is not found, it proceeds to create a new file. It defines the file's metadata (name, parent folder as `appDataFolder`) and media type (`application/json`), initializing its body with an empty JSON object (`{}`). It then uses `window.gapi.client.drive.files.create` to upload this new file and returns its ID and initial content.
            *   Includes error handling for file operations.
    *   **`createChatMessageFile(chatId: string, initialMessages: any[]): Promise<string>`**:
        *   **Purpose**: To create a new JSON file in Google Drive's `appDataFolder` to store the messages for a specific chat session.
        *   **Logic**: Constructs a filename like `chat_<chatId>.json`. It then uses `window.gapi.client.drive.files.create` to upload the `initialMessages` (stringified as JSON) into a new file within the `appDataFolder`. It returns the ID of the newly created file.
    *   **`updateChatMessageFile(fileId: string, updatedMessages: any[]): Promise<boolean>`**:
        *   **Purpose**: To update the content of an existing chat message file in Google Drive.
        *   **Logic**: Similar to `updateFileContent`, but specifically targets chat message files. It makes a `PATCH` request to update the file identified by `fileId` with the `updatedMessages` (stringified JSON).

*   **Data Synchronization Logic**:
    *   **`useEffect` in `App.tsx`**: This effect is triggered whenever `isDriveApiReady`, `chatMetadata`, `allChatsHistory`, `activeChatId`, or `activeChatFileId` changes.
    *   It contains an async function `saveToDrive` that checks if the Drive API is ready and if metadata exists.
    *   If conditions are met, it first calls `updateFileContent` to save the latest `chatMetadata`.
    *   Then, if an `activeChatId` exists and its history is available in `allChatsHistory`, and `activeChatFileId` is known, it calls `updateFileContent` again to save the messages for the active chat.
    *   This ensures that user data is consistently backed up to Google Drive as changes occur.

## Developer Information

This section provides a quick reference for developers looking to understand the project's structure and functionalities.

### File Locations Summary

*   **Main Application Logic & Orchestration**: `App.tsx`
*   **Application Entry Point & Root Rendering**: `index.tsx`
*   **Global Authentication State Management**: `contexts/AuthContext.tsx`
*   **Google Sign-In UI & Flow**: `components/GoogleAuth.tsx`
*   **Application Header (Title, Theme, Menu)**: `components/Header.tsx`
*   **Navigation Sidebar (Chat List, Search, Profile)**: `components/Sidebar.tsx`
*   **Conversation Message Display**: `components/ChatHistory.tsx`
*   **User Input Field & File Attachment**: `components/MessageInput.tsx`
*   **AI Message Typing Animation**: `components/AnimatedMessage.tsx`
*   **Code Snippet Rendering & Copying**: `components/CodeBlock.tsx`
*   **Reusable UI Icons**: `components/Icons.tsx`
*   **Application Constants**: `constants.ts`
*   **TypeScript Type Definitions**: `types.ts`
*   **Google Drive API Interaction Logic**: Primarily within `App.tsx` (helper functions like `initClient`, `updateFileContent`, etc.)

### Key Functionalities Deep Dive

This section elaborates on how core features are implemented and orchestrated across different files.

#### Starting a New Chat

1.  **Initiation**: The user clicks the "New Chat" button, typically found in `components/Sidebar.tsx`. This button's `onClick` handler calls the `onNewChat` prop passed down from `App.tsx`.
2.  **`App.tsx` Logic**:
    *   The `onNewChat` handler in `App.tsx` is an `async` function.
    *   It first generates a unique `newChatId` using `uuidv4()`.
    *   It then calls `handleCreateNewChat(newChatId, "New Chat")`.
    *   **`handleCreateNewChat`**:
        *   Creates a new `ChatSession` object with the generated ID, a default title ("New Chat"), an empty `lastMessage`, and the current `timestamp`.
        *   Updates the `chatSessions` state by adding this new session to the beginning of the array.
        *   Initializes an empty history for this new chat in the `allChatsHistory` state (`{ ...prev, [chatId]: [] }`).
        *   (Potentially) Saves the updated `chatSessions` array to `localStorage` (though the primary persistence is Google Drive).
    *   Finally, `App.tsx` updates the `activeChatId` state to the `newChatId`, which triggers the `useEffect` that re-initializes the AI chat and clears the displayed messages, preparing the UI for a new conversation.

#### Sending a Message (with File Uploads)

1.  **User Input**: The user types text into the input field in `components/MessageInput.tsx` and optionally selects a file using the attachment button.
2.  **File Handling (`MessageInput.tsx`)**:
    *   The `handleFileChange` function captures the selected file, storing it in the `file` state. It also generates a `filePreview` URL for images or a placeholder for other file types.
    *   The selected file and its preview are displayed above the input form.
3.  **Submission**:
    *   When the user clicks "Send" or presses Enter, the `handleSubmit` function in `MessageInput.tsx` is called.
    *   It prevents the default form submission and calls the `onSendMessage` prop, passing the current `text` and the `file` object.
    *   It then clears the input field and the selected file state.
4.  **`App.tsx` Processing**:
    *   The `handleSendMessage` function in `App.tsx` receives the `text` and `file`.
    *   It first validates that there's either text or a file, and that the application is not already loading.
    *   It creates a `userMessage` object, including `fileData` (converting the file to base64 using `fileToBase64`) and `filePreviewUrl` if a file was provided.
    *   It determines if this is a new chat (`isNewChat`) based on `activeChatId`. If so, it generates a new `currentChatId` and calls `handleCreateNewChat`.
    *   The `userMessage` is added to the `allChatsHistory` for the `currentChatId`, and the `messages` state is updated to display it immediately in `ChatHistory.tsx`.
    *   `isLoading` is set to `true`.
    *   **AI Interaction**:
        *   It prepares `messageParts` for the Google GenAI API, including the text and file data (as `inlineData`).
        *   It calls `chatRef.current.sendMessageStream({ message: messageParts })` to send the message to the AI.
    *   **AI Response Handling**:
        *   It iterates through the streamed response chunks (`for await (const chunk of stream)`).
        *   It accumulates the AI's response text (`aiResponseText`).
        *   It updates the `messages` state incrementally to display the AI's response as it arrives, creating a typing effect.
        *   Once the stream is complete, it creates a final `finalAiMessage` object.
        *   This final message is added to `allChatsHistory` for the current chat.
        *   The `chatSessions` state is updated with the new `lastMessage` and `timestamp`.
    *   **Error Handling**: A `try...catch` block handles potential errors during the AI communication, displaying an error message to the user.
    *   **Finally**: `isLoading` is set back to `false`.

#### Chat History and Persistence

*   **State Management**:
    *   `App.tsx` maintains two key pieces of state for chat history:
        *   `chatSessions`: An array of `ChatSession` objects, providing a summary (ID, title, last message, timestamp) for each conversation. This is used to populate the sidebar list.
        *   `allChatsHistory`: A record (object) where keys are `chatId`s and values are arrays of `Message` objects (`Record<string, Message[]>`). This holds the complete message history for all active chats.
*   **Loading Chats**:
    *   When a user selects a chat from the sidebar (`Sidebar.tsx` calls `onChatSelect` in `App.tsx`), the `activeChatId` state is updated.
    *   A `useEffect` hook in `App.tsx` listens for changes in `activeChatId` and `allChatsHistory`.
    *   It retrieves the relevant message history from `allChatsHistory` based on the `activeChatId` and sets the `messages` state, which causes `ChatHistory.tsx` to re-render with the selected conversation.
    *   It also re-initializes the Google GenAI chat instance (`chatRef.current`) with the loaded history to maintain conversational context.
*   **Saving Chats (Google Drive Integration)**:
    *   **Metadata**: The `chatMetadata` state in `App.tsx` holds an array of `ChatSession` summaries, each linked to its Google Drive file ID.
    *   **Individual Chat Files**: Each chat's full message history is stored in a separate JSON file in Google Drive's `appDataFolder`, named `chat_<chatId>.json`.
    *   **Synchronization**:
        *   The `useEffect` hook in `App.tsx` monitors changes to `chatMetadata`, `allChatsHistory`, `activeChatId`, and `activeChatFileId`.
        *   When these states change (and the Drive API is ready), it calls `updateFileContent` to save the latest `chatMetadata` and the current chat's messages to their respective Google Drive files. This ensures data is persisted automatically.
        *   The `getOrCreateMetadataFile` function handles the initial setup, either finding existing metadata or creating a new file.
        *   `createChatMessageFile` is used when a new chat is initiated and needs its own file in Drive.

#### Regenerating AI Response

1.  **User Action**: The user clicks the "Regenerate response" button, which appears on the last AI message in `ChatHistory.tsx` when the AI is not currently loading. This button's `onClick` handler calls the `onRegenerate` prop.
2.  **`App.tsx` Logic**:
    *   The `handleRegenerateResponse` function in `App.tsx` is triggered.
    *   It first checks if the application is loading or if there's no active chat.
    *   It retrieves the current messages for the `activeChatId` from `allChatsHistory`.
    *   It identifies the index of the *last user message* in the conversation history. This is crucial because the AI's context should be reset to just before that last user prompt.
    *   It slices the `currentMessages` array to get `historyUpToPrompt`, which includes all messages *before* the last user message.
    *   The `messages` state is updated to reflect this truncated history, effectively removing the previous AI response.
    *   `isLoading` is set to `true`.
    *   **Re-initializing AI Context**: A new Google GenAI chat instance is created (`chatRef.current = ai.chats.create(...)`) using the `historyUpToPrompt` formatted by `buildApiHistory`. This ensures the AI starts with the correct conversational context.
    *   **Resending the Last User Message**: The last user message (including any file data) is prepared as `messageParts` and sent to the AI using `chatRef.current.sendMessageStream`.
    *   **Response Handling**: The subsequent AI response is streamed and displayed similarly to a regular message send, updating the `messages` state and `allChatsHistory`.
    *   **Error Handling**: Catches and displays any errors during the regeneration process.
    *   **Finally**: `isLoading` is reset.

#### Authentication Flow

1.  **Initial State**: When the `App` component mounts, it checks the `accessToken` from `AuthContext`.
2.  **Guest vs. Authenticated**:
    *   If `accessToken` is `null` (or the user is not authenticated), `App.tsx` renders a welcome screen with options to "Continue as Guest" or "Sign in with Google".
    *   If `accessToken` is present, the main chat interface is rendered.
3.  **Guest Mode**: Clicking "Continue as Guest" calls `setAuthData("guest", { name: "Guest" })`. This sets a placeholder token and profile, allowing the main UI to render, but without Google Drive sync capabilities.
4.  **Google Sign-In**:
    *   The `GoogleAuth.tsx` component renders the Google Sign-In button.
    *   When the user clicks it, the Google Identity Services library initiates the OAuth flow.
    *   Upon successful authentication, the `handleAuthResponse` callback within `GoogleAuth.tsx` (which calls `setAuthData` via `useAuth`) is executed.
    *   `setAuthData` updates the global `accessToken` and `userProfile` in `AuthContext`.
    *   Crucially, `handleAuthSuccess` in `App.tsx` (called indirectly) also initializes the Google API client (`initClient`) with the obtained access token, preparing it for Drive operations.
5.  **State Update**: The change in `accessToken` in `AuthContext` causes `App.tsx` to re-render, displaying the main chat interface.

#### Dark Mode Implementation

1.  **State Management**: The `isDarkMode` state is managed within `App.tsx`.
2.  **Toggling**:
    *   The `Header.tsx` component contains a button that toggles this state using the `setIsDarkMode` function passed down as a prop.
    *   Clicking the button flips the boolean value of `isDarkMode`.
3.  **Global Application**:
    *   An `useEffect` hook in `App.tsx` watches for changes in `isDarkMode`.
    *   When `isDarkMode` changes, it adds or removes the `dark` class from the `document.documentElement` (the `<html>` tag).
4.  **CSS Styling**:
    *   Tailwind CSS is configured to apply different styles based on the presence of the `dark` class. For example, `dark:bg-zinc-900` will set the background to `zinc-900` only when the `dark` class is present on an ancestor element (in this case, `<html>`).
    *   Components like `AnimatedMessage.tsx` and `CodeBlock.tsx` also receive the `isDarkMode` prop to apply theme-specific styles internally.

## File Tree

```
.
├── .env                     # Environment variables (e.g., API keys)
├── .gitignore               # Specifies intentionally untracked files that Git should ignore
├── 🛡️ .kilocodemodes        # Configuration for Kilocode modes (internal tool)
├── App.tsx                  # Main application component orchestrating UI, state, and logic
├── constants.ts             # Application-wide constants (title, styling, initial data)
├── google_drive_storage_plan.md # Documentation related to Google Drive storage strategy
├── google_oauth_implementation_plan.md # Documentation related to Google OAuth implementation
├── index.html               # The main HTML file for the React app
├── index.tsx                # The entry point for the React application
├── info.json                # Potentially contains application metadata or configuration
├── info.md                  # General information or notes about the project
├── metadata.json            # Potentially project metadata
├── package-lock.json        # Records exact dependency versions
├── package.json             # Project metadata and dependencies
├── README.md                # This documentation file
├── tsconfig.json            # TypeScript compiler options
├── types.ts                 # TypeScript interfaces and type definitions
├── vite.config.ts           # Vite build tool configuration
├── .idx/                    # Likely an internal directory for indexing or caching
├── components/              # Reusable UI components
│   ├── AnimatedMessage.tsx  # Component for displaying AI messages with typing animation
│   ├── ChatHistory.tsx      # Component to display the list of chat messages
│   ├── CodeBlock.tsx        # Component for rendering syntax-highlighted code
│   ├── GoogleAuth.tsx       # Component for Google authentication
│   ├── Header.tsx           # Application header component
│   ├── Icons.tsx            # Collection of reusable SVG icons
│   ├── MessageInput.tsx     # Component for user message input and file attachment
│   ├── Screenshot_20251022_172413_Chrome.jpg # A screenshot file (likely for reference)
│   └── Sidebar.tsx          # Navigation sidebar for chat sessions and user profile
└── contexts/                # React Context providers
    └── AuthContext.tsx      # Context for managing authentication state
```

## Project Setup and Running

To get this project up and running locally, follow these steps:

1.  **Prerequisites**:
    *   Node.js and npm (or yarn) installed on your system.
    *   Google Cloud Project set up with the Google Generative AI API and Google Drive API enabled.
    *   OAuth 2.0 Client ID created for a Web application, configured with the correct redirect URIs (e.g., `http://localhost:5173/` if using Vite's default port).
    *   The `CLIENT_ID` from your Google Cloud project needs to be correctly placed in `components/GoogleAuth.tsx` (or preferably, managed via environment variables).

2.  **Clone the Repository**:
    ```bash
    git clone <repository-url>
    cd <project-directory>
    ```

3.  **Install Dependencies**:
    ```bash
    npm install
    # or
    yarn install
    ```

4.  **Environment Variables**:
    *   Create a `.env` file in the root directory.
    *   Add your Google API Key (if required by your GenAI setup, though the current code uses `process.env.API_KEY!` which might imply it's expected):
        ```env
        API_KEY=YOUR_GOOGLE_API_KEY
        ```
    *   Ensure your `CLIENT_ID` in `components/GoogleAuth.tsx` is correct.

5.  **Run the Development Server**:
    ```bash
    npm run dev
    # or
    yarn dev
    ```
    This command typically uses Vite to start a local development server. The application will usually be accessible at `http://localhost:5173` (or a similar port).

6.  **Build for Production**:
    ```bash
    npm run build
    # or
    yarn build
    ```
    This command creates an optimized build of the application in a `dist` or `build` folder, ready for deployment.

## Future Enhancements

This project provides a solid foundation for an AI chat application. Potential areas for future development include:

*   **Advanced File Type Support**: Expanding the range of supported file types for upload and AI analysis (e.g., audio, video, more document formats).
*   **Error Handling and User Feedback**: More granular error messages and user feedback mechanisms for API calls, file operations, and network issues.
*   **Search Functionality**: Implementing robust search within chat histories, not just for chat session titles.
*   **Markdown Enhancements**: Adding support for more complex markdown features or custom rendering for specific AI outputs.
*   **Configuration Management**: Moving more configuration (like model names, system instructions) to external files or environment variables for easier customization.
*   **Offline Mode Improvements**: Enhancing the guest experience with more robust local storage or alternative offline persistence methods.
*   **Testing**: Implementing unit and integration tests for components, utility functions, and API interactions.
*   **Internationalization (i18n)**: Adding support for multiple languages.
*   **Progressive Web App (PWA)**: Enabling offline capabilities and installability through PWA features.
*   **Alternative AI Models/APIs**: Abstracting the AI interaction layer to allow integration with other LLM providers.
*   **UI/UX Refinements**: Further polishing the user interface, animations, and overall user experience.
*   **Security Enhancements**: Ensuring secure handling of API keys and user data, potentially moving sensitive information out of client-side code entirely.