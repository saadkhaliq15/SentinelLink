'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { login, register, type AuthResponse, type LoginRequest, type RegisterRequest } from '@/lib/api/auth';
import { getUser, updatePublicKey, type User } from '@/lib/api/users';
import { deletePrivateKey, getPrivateKey, storePrivateKey, hasPrivateKey } from '@/lib/services/key-storage.service';
import { generateRSAKeyPair, exportPublicKeyPEM, exportPrivateKeyJWK, isWebCryptoAvailable } from '@/lib/services/crypto.service';
import { isIndexedDBAvailable } from '@/lib/services/key-storage.service';

interface AuthContextType {
  user: { userId: string; username: string; publicKey?: string } | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<{ userId: string; username: string; publicKey?: string } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load auth state from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const storedUser = localStorage.getItem(USER_KEY);

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        const userData = JSON.parse(storedUser);
        setUser(userData);
        
        // Optionally load public key from server
        if (userData.userId && storedToken) {
          loadUserPublicKey(userData.userId, storedToken).catch(() => {
            // Silently fail if we can't load public key
          });
        }
      } catch (error) {
        console.error('Error parsing stored user data:', error);
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const loadUserPublicKey = async (userId: string, token: string) => {
    try {
      const userData: User = await getUser(userId, token);
      setUser((prev) => {
        if (prev && prev.userId === userId) {
          return { ...prev, publicKey: userData.publicKey };
        }
        return prev;
      });
    } catch (error) {
      // Silently fail - public key is optional in context
    }
  };

  const handleLogin = async (data: LoginRequest) => {
    const response: AuthResponse = await login(data);
    setToken(response.token);
    
    // Load user data including public key
    try {
      const userData: User = await getUser(response.userId, response.token);
      setUser({ userId: userData.id, username: userData.username, publicKey: userData.publicKey });
      localStorage.setItem(TOKEN_KEY, response.token);
      localStorage.setItem(USER_KEY, JSON.stringify({ userId: userData.id, username: userData.username, publicKey: userData.publicKey }));
      
      // Check if private key exists, if not generate and store it
      // For test users created via script, generate new keys and update server
      if (isWebCryptoAvailable() && isIndexedDBAvailable()) {
        console.log('Checking for private key for user:', userData.id);
        const keyExists = await hasPrivateKey(userData.id);
        console.log('Private key exists:', keyExists);
        
        if (!keyExists) {
          try {
            console.log('Generating new RSA key pair for user:', userData.username);
            // Generate new key pair for this user
            const keyPair = await generateRSAKeyPair();
            console.log('Key pair generated successfully');
            
            const publicKeyPEM = await exportPublicKeyPEM(keyPair.publicKey);
            console.log('Public key exported, length:', publicKeyPEM.length);
            
            const privateKeyJWK = await exportPrivateKeyJWK(keyPair.privateKey);
            console.log('Private key exported, storing in IndexedDB...');
            
            // Store private key locally
            await storePrivateKey(userData.id, privateKeyJWK);
            console.log('Private key stored successfully in IndexedDB');
            
            // Verify the key was stored correctly
            const verifyKey = await getPrivateKey(userData.id);
            if (verifyKey) {
              console.log('✅ Verified: Private key can be retrieved from IndexedDB');
            } else {
              console.error('❌ Warning: Private key was stored but cannot be retrieved!');
            }
            
            // Update public key on server to match the new key pair
            try {
              await updatePublicKey(userData.id, publicKeyPEM, response.token);
              console.log('✅ Generated new key pair and updated server for user:', userData.username);
            } catch (updateError) {
              console.error('❌ Failed to update public key on server:', updateError);
              // Continue anyway - keys are generated locally
            }
          } catch (error) {
            console.error('❌ Failed to generate private key on login:', error);
            console.error('Error details:', error instanceof Error ? error.stack : error);
            // Continue anyway - user can still use the app but won't be able to do key exchange
          }
        } else {
          console.log('Private key already exists for user:', userData.username);
        }
      } else {
        console.warn('Web Crypto or IndexedDB not available. Cannot generate keys.');
        if (!isWebCryptoAvailable()) {
          console.warn('Web Crypto API is not available');
        }
        if (!isIndexedDBAvailable()) {
          console.warn('IndexedDB is not available');
        }
      }
    } catch {
      // Fallback to basic user data if public key fetch fails
      setUser({ userId: response.userId, username: response.username });
      localStorage.setItem(TOKEN_KEY, response.token);
      localStorage.setItem(USER_KEY, JSON.stringify({ userId: response.userId, username: response.username }));
    }
  };

  const handleRegister = async (data: RegisterRequest) => {
    const response: AuthResponse = await register(data);
    setToken(response.token);
    
    // Load user data including public key
    try {
      const userData: User = await getUser(response.userId, response.token);
      setUser({ userId: userData.id, username: userData.username, publicKey: userData.publicKey });
      localStorage.setItem(TOKEN_KEY, response.token);
      localStorage.setItem(USER_KEY, JSON.stringify({ userId: userData.id, username: userData.username, publicKey: userData.publicKey }));
    } catch {
      // Fallback to basic user data if public key fetch fails
      setUser({ userId: response.userId, username: response.username });
      localStorage.setItem(TOKEN_KEY, response.token);
      localStorage.setItem(USER_KEY, JSON.stringify({ userId: response.userId, username: response.username }));
    }
  };

  const handleLogout = async () => {
    // Delete private key from IndexedDB if user exists
    if (user?.userId) {
      try {
        await deletePrivateKey(user.userId);
      } catch (error) {
        console.error('Failed to delete private key from IndexedDB:', error);
      }
    }
    
    setToken(null);
    setUser(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user && !!token,
        login: handleLogin,
        register: handleRegister,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

