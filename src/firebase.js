import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyACj1z05u4ITdpD7e0t1YY2eWzuf08fuXU',
  authDomain: 'todo-app-d0aa3.firebaseapp.com',
  projectId: 'todo-app-d0aa3',
  storageBucket: 'todo-app-d0aa3.firebasestorage.app',
  messagingSenderId: '720960114974',
  appId: '1:720960114974:web:c5dd04f3ed34e64a44790f',
  measurementId: 'G-ECJ9H8NCC1',
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? DEFAULT_FIREBASE_CONFIG.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? DEFAULT_FIREBASE_CONFIG.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? DEFAULT_FIREBASE_CONFIG.projectId,
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? DEFAULT_FIREBASE_CONFIG.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ??
    DEFAULT_FIREBASE_CONFIG.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? DEFAULT_FIREBASE_CONFIG.appId,
}

const ENV_VAR_MAP = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  storageBucket: 'VITE_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'VITE_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'VITE_FIREBASE_APP_ID',
}

const missingEnvKeys = Object.entries(ENV_VAR_MAP)
  .filter(([, envName]) => {
    const value = import.meta.env?.[envName]
    return typeof value !== 'string' || value.length === 0
  })
  .map(([configKey]) => configKey)

export const missingFirebaseKeys = []

export const isFirebaseConfigured = true

let app
let authInstance
let firestoreInstance
let providerInstance

if (missingEnvKeys.length > 0) {
  console.warn(
    `Using embedded Firebase configuration for missing environment values: ${missingEnvKeys.join(', ')}`,
  )
}

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig)
  authInstance = getAuth(app)
  firestoreInstance = getFirestore(app)
  providerInstance = new GoogleAuthProvider()
} else {
  console.warn(
    `Firebase is not fully configured. Missing keys: ${missingFirebaseKeys.join(', ')}`,
  )
}

export const auth = authInstance
export const googleProvider = providerInstance
export const db = firestoreInstance

