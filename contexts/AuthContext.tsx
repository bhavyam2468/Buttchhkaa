import React, { createContext, useState, useContext, ReactNode } from 'react';

interface UserProfile {
  name?: string;
  email?: string;
  picture?: string;
}

interface AuthContextType {
  accessToken: string | null;
  userProfile: UserProfile | null;
  setAuthData: (token: string, profile: UserProfile) => void;
  clearAuthData: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Load stored auth data from localStorage on mount
  React.useEffect(() => {
    const storedAuth = localStorage.getItem("authData");
    if (storedAuth) {
      try {
        const { token, profile } = JSON.parse(storedAuth);
        setAccessToken(token);
        setUserProfile(profile);
      } catch (err) {
        console.error("Failed to parse stored auth data:", err);
      }
    }
  }, []);

  const setAuthData = (token: string, profile: UserProfile) => {
    setAccessToken(token);
    setUserProfile(profile);
    localStorage.setItem("authData", JSON.stringify({ token, profile }));
  };

  const clearAuthData = () => {
    setAccessToken(null);
    setUserProfile(null);
    localStorage.removeItem("authData");
  };

  return (
    <AuthContext.Provider value={{ accessToken, userProfile, setAuthData, clearAuthData }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};