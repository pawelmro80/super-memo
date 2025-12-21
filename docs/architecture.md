# Architecture Overview 🏗️

This document provides a high-level overview of the Super Memo technical architecture.

## Tech Stack Overview

- **Frontend Framework**: [React 19](https://react.dev/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Routing**: [React Router v7](https://reactrouter.com/)
- **Backend Service**: [Supabase](https://supabase.com/) (Auth, Database, Realtime)

## Project Structure

```
d:/Own Apps/Antigravity/Super Memo/
├── src/
│   ├── components/      # Reusable UI components
│   │   ├── CreateCardModal.tsx
│   │   └── CreateDeckModal.tsx
│   ├── lib/             # Utilities and external service configurations
│   │   ├── supabase.ts  # Supabase client client configuration
│   │   ├── database.types.ts # TypeScript definitions for Database
│   │   └── sm2.ts       # SuperMemo-2 Algorithm implementation
│   ├── pages/           # Page components (Routes)
│   │   ├── Dashboard.tsx
│   │   ├── DeckDetail.tsx
│   │   ├── Login.tsx
│   │   └── StudySession.tsx
│   ├── App.tsx          # Main App component & Routing setup
│   └── main.tsx         # Entry point
├── dist/                # Production build output
├── public/              # Static assets
└── ...config files      # (vite.config.ts, tailwind.config.js, etc.)
```

## State Management (Zustand)

We use **Zustand** for global state management due to its simplicity and minimal boilerplate.

Key stores typically used in the application (conceptual):
- **Auth Store**: Manages user session and authentication status.
- **Study Store**: Manages the current study session state (current card, queue, navigation).

## Database (Supabase)

The application relies on Supabase for data persistence. It uses a relational Postgres schema.

### Key Tables
- **profiles**: User data linked to auth.users.
- **decks**: Collections of cards belonging to a user.
- **cards**: Individual flashcards with front/back content.
- **reviews**: Logs of study activity (optional/future) or spaced repetition metadata stored directly on cards (current interval, ease factor).

## Routing

Routing is handled by **React Router v7**.
- `/login`: Authentication page.
- `/dashboard`: Main user hub showing decks.
- `/deck/:id`: Detailed view of a specific deck (add/edit cards).
- `/study/:id`: Active study session for a deck.

## Design System

Styling is utility-first using **Tailwind CSS**. We prioritize a clean, modern aesthetic with consistent spacing and color palettes defined in `tailwind.config.js` (default config used currently).
