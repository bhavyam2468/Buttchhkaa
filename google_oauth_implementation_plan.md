# Google OAuth Implementation Plan (Client-Side)

This document outlines the step-by-step process for implementing client-side Google OAuth authentication using the Google Identity Services library in a React application.

## Step 1: Modify `index.html`

Add the Google Identity Services library script to the `<head>` section of your `index.html` file. This script will load the necessary Google API client libraries.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Vite + React + TS</title>
    <!-- Google Identity Services library -->
    <script src="https://accounts.google.com/gsi/client" async defer></script>
</head>
<body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
</body>
</html>
```

## Step 2: Create `components/GoogleAuth.tsx`

Create a new React component file named `GoogleAuth.tsx` inside the `components/` directory. This component will encapsulate the Google Sign-In button and handle the authentication callback logic.

```typescript
// components/GoogleAuth.tsx
import React, { useEffect } from 'react';

declare global {
  namespace google {
    namespace accounts {
      namespace id {
        function initialize(options: { client_id: string; callback: (response: any) => void }): void;
        function renderButton(
          parentElement: HTMLElement,
          options: { theme: string; size: string; text: string; shape: string }
        ): void;
      }
    }
  }
}

const GoogleAuth: React.FC = () => {
  const handleCredentialResponse = (response: any) => {
    console.log('Encoded JWT ID token: ' + response.credential);
    // For now, log the credential. In a real application, you would send this to your backend.

    // Decode the JWT to get user information (example, you might use a library for this)
    try {
      const base64Url = response.credential.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(function (c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
          })
          .join('')
      );
      const profile = JSON.parse(jsonPayload);
      console.log('User Profile:', profile);
      console.log('User Email:', profile.email);
      // Note: The Google Identity Services library provides an ID token, not an access token directly for client-side.
      // An access token would typically be obtained on the server-side after verifying the ID token.
      // If you need an access token for client-side API calls, you would need to configure additional scopes and potentially
      // use the `gapi.client` library or exchange the ID token for an access token on your backend.
    } catch (error) {
      console.error('Error decoding JWT:', error);
    }
  };

  useEffect(() => {
    if (window.google) {
      window.google.accounts.id.initialize({
        client_id: '970585056592-ki6pg731avb9nbtj059bad0ruf1acf3p.apps.googleusercontent.com',
        callback: handleCredentialResponse,
      });

      window.google.accounts.id.renderButton(
        document.getElementById('google-sign-in-button') as HTMLElement,
        { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular' } // customization options
      );
    }
  }, []);

  return (
    <div>
      <div id="google-sign-in-button"></div>
    </div>
  );
};

export default GoogleAuth;
```

## Step 3: Implement Authentication Logic in `GoogleAuth.tsx`

As detailed in the `components/GoogleAuth.tsx` content above:
- The `useEffect` hook initializes the Google Identity Services library using `google.accounts.id.initialize`.
- The `client_id` is set to `970585056592-ki6pg731avb9nbtj059bad0ruf1acf3p.apps.googleusercontent.com`.
- The `handleCredentialResponse` function is registered as the callback.
- `google.accounts.id.renderButton` is used to display the Google Sign-In button within the `div` with `id="google-sign-in-button"`.
- The `handleCredentialResponse` function logs the encoded JWT ID token and attempts to decode it to extract user information like `email` and `profile`. It also notes that an `access_token` is not directly provided client-side by this library for API calls, but rather an ID token.

## Step 4: Integrate into `App.tsx`

Import the `GoogleAuth` component into your `App.tsx` file and render it where you want the Google Sign-In button to appear.

```typescript
// App.tsx
import React from 'react';
import GoogleAuth from './components/GoogleAuth'; // Import the GoogleAuth component
import './App.css';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>My React App</h1>
        <GoogleAuth /> {/* Render the GoogleAuth component */}
      </header>
    </div>
  );
}

export default App;
```

## Client ID and Scopes

- **Client ID**: The `client_id` to be used is `970585056592-ki6pg731avb9nbtj059bad0ruf1acf3p.apps.googleusercontent.com`, which is obtained from `info.json`.
- **Scopes**: The requested scopes for authentication are `openid`, `email`, and `profile`. These scopes are implicitly handled by the Google Identity Services library when using the `initialize` method for sign-in, as it's designed for identity verification. If additional API scopes were needed for accessing Google services, they would typically be configured differently or handled server-side.