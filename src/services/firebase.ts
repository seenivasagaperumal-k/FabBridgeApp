import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  Auth,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: 'AIzaSyDrbUFuwyTBlYwvRaAw8fQZdBoIuBxKIcQ',
  authDomain: 'fabbridge-26216.firebaseapp.com',
  projectId: 'fabbridge-26216',
  storageBucket: 'fabbridge-26216.firebasestorage.app',
  messagingSenderId: '581944175420',
  appId: '1:581944175420:web:41a62e8ea0da4f9933cc39',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createAuth(): Auth {
  if (Platform.OS === 'web') {
    return getAuth(app);
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const firebaseAuth = require('firebase/auth');
    const persistence =
      typeof firebaseAuth.getReactNativePersistence === 'function'
        ? firebaseAuth.getReactNativePersistence(AsyncStorage)
        : undefined;
    if (persistence) {
      return initializeAuth(app, { persistence });
    }
    return getAuth(app);
  } catch {
    return getAuth(app);
  }
}

export const auth = createAuth();
export const db = getFirestore(app);
export default app;
