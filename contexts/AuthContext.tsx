import { apiService } from '@/services/api';
import { auth } from '@/services/firebase';
import type { LoginCredentials, RegisterData, User } from '@/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_KEY = 'userData';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // First, try to load user from AsyncStorage for immediate UI
    const loadStoredUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem(USER_KEY);
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
        }
      } catch (error) {
        console.error('Error loading stored user:', error);
      }
    };

    loadStoredUser();

    // Listen to Firebase auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          // User is signed in, get user data from Firestore
          try {
            const userData = await apiService.getCurrentUser();
            setUser(userData);
            await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData));
          } catch (error) {
            console.error('Error loading user data:', error);
            // Try to load from AsyncStorage as fallback
            const storedUser = await AsyncStorage.getItem(USER_KEY);
            if (storedUser) {
              const parsedUser = JSON.parse(storedUser);
              setUser(parsedUser);
            } else {
              // If no stored user and Firestore fails, clear state
              setUser(null);
              await AsyncStorage.removeItem(USER_KEY);
            }
          }
        } else {
          // User is signed out
          setUser(null);
          await AsyncStorage.removeItem(USER_KEY);
        }
      } catch (error) {
        console.error('Error in auth state change:', error);
        // On error, clear state
        setUser(null);
        await AsyncStorage.removeItem(USER_KEY);
      } finally {
        setIsLoading(false);
        setIsInitialized(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async (credentials: LoginCredentials) => {
    try {
      const response = await apiService.login(credentials);
      setUser(response.user);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(response.user));
    } catch (error: any) {
      throw new Error(error.message || 'Login failed');
    }
  };

  const register = async (data: RegisterData) => {
    try {
      const response = await apiService.register(data);
      setUser(response.user);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(response.user));
    } catch (error: any) {
      throw new Error(error.message || 'Registration failed');
    }
  };

  const logout = async () => {
    try {
      await apiService.logout();
      setUser(null);
      await AsyncStorage.removeItem(USER_KEY);
    } catch (error: any) {
      throw new Error(error.message || 'Logout failed');
    }
  };

  const updateUser = async (updatedUser: User) => {
    setUser(updatedUser);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateUser,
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
