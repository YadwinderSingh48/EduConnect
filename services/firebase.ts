import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { FirebaseStorage, getStorage } from 'firebase/storage';

// Your web app's Firebase configuration
// These values should be set in your .env file or Firebase console
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
};

// Initialize Firebase
let app: FirebaseApp;
let auth: Auth;
let firestore: Firestore;
let storage: FirebaseStorage;

if (!getApps().length) {
  app = initializeApp(firebaseConfig);
  
  // Initialize auth with platform-specific persistence
  // Web uses default persistence (localStorage), React Native uses AsyncStorage
  if (Platform.OS === 'web') {
    // For web, use default getAuth (uses localStorage automatically)
    auth = getAuth(app);
  } else {
    // For React Native (iOS/Android), use AsyncStorage persistence
    try {
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    } catch (error: any) {
      // If already initialized, get the existing instance
      if (error.code === 'auth/already-initialized') {
        auth = getAuth(app);
      } else {
        throw error;
      }
    }
  }
  
  firestore = getFirestore(app);
  storage = getStorage(app);
  
  // Connect to emulators in development if needed
  // Note: Enable this if using Firebase Emulator Suite
  // if (process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATOR === 'true') {
  //   connectFirestoreEmulator(firestore, 'localhost', 8080);
  //   connectStorageEmulator(storage, 'localhost', 9199);
  // }
} else {
  app = getApps()[0];
  auth = getAuth(app);
  firestore = getFirestore(app);
  storage = getStorage(app);
}

export { app, auth, firestore, storage };
export default app;

