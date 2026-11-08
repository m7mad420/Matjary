import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';

export const firebaseConfig = {
  apiKey: 'AIzaSyDKbGURh-eDGub2URPDfSlQ4KMbxZ0vE8M',
  authDomain: 'matjary-platform-420.firebaseapp.com',
  projectId: 'matjary-platform-420',
  storageBucket: 'matjary-platform-420.firebasestorage.app',
  messagingSenderId: '491166779087',
  appId: '1:491166779087:web:c76e2e4cd298ee88e5d9ba',
};

export const firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
};

