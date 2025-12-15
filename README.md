# To-Do List Web App

React application powered by Firebase Authentication and Firestore. Users sign in with a Google account and manage a personal task list persisted in the Firestore collection **"To-Do List"**.

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root with your Firebase configuration:

   ```
   VITE_FIREBASE_API_KEY=your-api-key
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
   VITE_FIREBASE_APP_ID=your-app-id
   ```

   These values are available in your Firebase console under **Project settings → General**.

3. Run the development server:

   ```bash
   npm run dev
   ```

   The app is served at the URL printed in the terminal (typically `http://localhost:5173`).

## Firebase Setup

Ensure Firestore is enabled in your Firebase project and create the collection `To-Do List`. Documents created by the app look like:

```json
{
  "uid": "<firebase-auth-user-id>",
  "text": "Pick up dry cleaning",
  "completed": false,
  "createdAt": "<Firestore server timestamp>"
}
```

Security rules should only allow users to read and write documents where `uid` matches their authenticated user ID.
