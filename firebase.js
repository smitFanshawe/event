import { initializeApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyBMwkAtXgN3i5ZTG4de7Hl1d667VJlgSKc",
  authDomain: "event-a6fc4.firebaseapp.com",
  projectId: "event-a6fc4",
  storageBucket: "event-a6fc4.firebasestorage.app",
  messagingSenderId: "327547129325",
  appId: "1:327547129325:web:f1349dc684a3e5c44febe4",
  measurementId: "G-ZVR18LGMDZ"
};

const app = initializeApp(firebaseConfig);

// Initialize Auth with AsyncStorage persistence
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

export const db = getFirestore(app);