import React, { useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';

declare global {
  interface Window {
    google: any;
  }
}

interface GoogleAuthProps {
  onAuthSuccess: (authResult: { credential: string; accessToken: string }) => void;
}

const GoogleAuth: React.FC<GoogleAuthProps> = () => {
  const CLIENT_ID = "970585056592-ki6pg731avb9nbtj059bad0ruf1acf3p.apps.googleusercontent.com"; // From info.json
  const SCOPES = "openid email profile https://www.googleapis.com/auth/drive.appdata";
  const googleButton = useRef(null);
  const { setAuthData } = useAuth(); // Use the useAuth hook
  const idTokenRef = useRef<string | null>(null);

  useEffect(() => {
    const initGoogle = () => {
      if (!window.google || !googleButton.current) return;

      const handleAuthResponse = (response: any) => {
        console.log("Received ID token:", response.credential);
        idTokenRef.current = response.credential;

        try {
          const parts = response.credential.split(".");
          const decodedPayload = JSON.parse(atob(parts[1]));
          const userProfile = {
            name: decodedPayload.name,
            email: decodedPayload.email,
            picture: decodedPayload.picture,
          };

          const tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: CLIENT_ID,
            scope: SCOPES,
            callback: (tokenResponse: any) => {
              if (tokenResponse.access_token) {
                console.log("Access token received:", tokenResponse.access_token);
                setAuthData(tokenResponse.access_token, userProfile);
              } else {
                console.error("Failed to acquire access token.");
              }
            },
          });

          tokenClient.requestAccessToken();
        } catch (error) {
          console.error("Error decoding ID token or fetching access token:", error);
        }
      };

      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: handleAuthResponse,
      });

      // Render the login button
      window.google.accounts.id.renderButton(
        googleButton.current,
        { theme: "outline", size: "large" }
      );

      // Optional: prompt the One Tap UI again if needed
      // window.google.accounts.id.prompt();
    };

    if (window.google && window.google.accounts) {
      initGoogle();
    } else {
      // Wait until the Google script finishes loading
      const script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
      if (script) {
        script.addEventListener("load", initGoogle);
        script.addEventListener("error", () => console.error("Failed to load Google Identity script."));
      } else {
        console.error("Google Identity script not found in DOM.");
      }
    }
  }, []);

  return (
    <div>
      <div ref={googleButton}></div>
    </div>
  );
};

export default GoogleAuth;