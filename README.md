# PingSpace

PingSpace is a real-time social messaging app built with React and Firebase. Users can create an account, find and connect with people, manage friendships, and chat through live private conversations.

## Features

- Email and password signup, login, password reset, and sign-out
- Protected dashboard routes and persistent Firebase authentication
- User profiles with name, unique username, avatar initials, and 180-character bio
- People discovery by name, username, or email
- Send, accept, reject, cancel, and remove friend connections
- Private real-time conversations with accepted friends
- Live message updates, chat history, and ordered conversation previews
- Send, edit, and delete messages
- Read receipts and unread-message badges
- Typing indicators and online/last-seen presence
- Desktop and mobile-responsive layouts
- Dark and light themes
- Loading skeletons, empty states, toast notifications, confirmation dialogs, and connection error feedback
- Automatic username reservation and collision prevention
- Firestore Security Rules that restrict chats to authenticated mutual friends

The app has no custom API server. The React frontend communicates directly with Firebase Authentication and Cloud Firestore.

## Tech Stack

- React 19
- React Router
- Vite
- JavaScript
- Tailwind CSS 4
- Custom CSS
- Firebase Authentication
- Cloud Firestore
- Radix UI
- Lucide React
- Sonner
- date-fns
- ESLint
- Vercel

## How It Works

1. A user signs up or logs in through Firebase Authentication.
2. A profile and unique username are created atomically in Firestore.
3. Users search for other members and send friend requests.
4. A request becomes a mutual friendship after it is accepted.
5. Accepted friends can open a private, deterministic conversation.
6. Firestore listeners deliver new messages, typing status, presence, unread counts, and friend updates in real time.
7. Firestore transactions keep usernames, friend records, conversations, and unread counters consistent.

### Firestore Data

- `users` — profiles and presence
- `usernames` — reserved unique usernames
- `friendRequests` — pending and completed connection requests
- `users/{uid}/friends` — mutual friendship records
- `conversations` — participants and latest-message metadata
- `conversations/{id}/messages` — message text and read/edit/delete status
- `conversations/{id}/typing` — temporary typing indicators

## Security

Firestore Rules require authentication and apply checks for profile ownership, request status, mutual friendship, conversation participants, sender ownership, and read receipts. Users cannot edit another person's profile or messages, and only accepted friends can create or access private conversation messages.

## Project Structure

```text
src/
├── components/
│   ├── chat/       # Messages and typing interface
│   ├── common/     # Shared avatars
│   ├── friends/    # Discovery, requests, friends, and profile settings
│   ├── layout/     # Sidebar and navigation
│   └── ui/         # Confirmation dialogs
├── context/        # Authentication provider and hooks
├── pages/          # Login, signup, and dashboard
└── services/       # Firebase authentication and data operations
```

## Setup

### 1. Install dependencies

```sh
npm install
```

### 2. Configure Firebase

Create `.env.local` and add the Firebase web configuration:

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
```

A `.env.example` file can be used as a template.

### 3. Run locally

```sh
npm run dev
```

### Available commands

```sh
npm run dev      # Start the development server
npm run build    # Create a production build
npm run lint     # Run ESLint
npm run preview  # Preview the production build
```

## Firebase Deployment

Deploy the Firestore rules and indexes from the project directory:

```sh
firebase deploy --only firestore
```

Chat, authentication, and database traffic goes directly from the browser to Firebase. Firebase independently manages scaling and quotas for those services.

## Hosting

The project is linked to Vercel. Vercel serves the static Vite build through its edge network and routes application URLs back to the React entry point. Its cache configuration keeps fingerprinted assets cached for one year, improving repeat-load speed.

A deployment can be made with:

```sh
npx vercel --prod
```

The project can also be deployed through Vercel's Git integration.

## Using PingSpace

1. Create an account with a name, email, and password.
2. Open **Discover people** and search for a member.
3. Send a friend request.
4. Open **Friend requests** to accept or decline incoming connections.
5. Open **Friends**, choose **Message**, and send a live chat message.
6. Edit or delete your own messages from the message controls.
7. Open **Profile & settings** to update your name, username, or bio.

An empty chat list means no conversations have started. If a friendship is removed, the existing conversation is paused until the users reconnect as friends.

## Current Limitations

- Profile photos use initials; photo uploads are not configured
- File attachments are not enabled
- Conversations are private two-user chats
- The project does not currently implement push notifications or end-to-end encryption

## Planned Improvements

- Image and file sharing
- Browser notifications
- Emoji and media support
- Group conversations
- Message search and pagination
- Push notification backend
- Voice and video calls
- Automated tests and account-management tools

## Portfolio Summary

PingSpace is a real-time social messaging platform built with React, Vite, Firebase Authentication, and Cloud Firestore. It demonstrates responsive frontend development, authentication, real-time database listeners, transactional updates, friendship management, unread-message tracking, presence, and data authorization through Firestore Security Rules.
