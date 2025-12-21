# Setup Guide 🛠️

This guide will help you set up the Super Memo application on your local machine.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher recommended)
- **npm** (comes with Node.js)
- **Git**

## Environment Variables

The application requires a connection to a Supabase backend. You need to configure the following environment variables.

1.  Create a file named `.env` in the root directory.
2.  Copy the contents of `.env.example` into `.env`.
3.  Fill in the values with your Supabase project credentials.

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

> [!IMPORTANT]
> Do not commit your `.env` file to version control. It is already included in `.gitignore`.

## Installation

1.  **Clone the repository**:
    ```bash
    git clone <repository-url>
    cd super-memo
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

## Running the Application

### Development Server

To start the local development server with Hot Module Replacement (HMR):

```bash
npm run dev
```

The application will be available at `http://localhost:5173`.

### Production Build

To build the application for production:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## Troubleshooting

- **Supabase Connection Error**: Double-check your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`. Ensure your Supabase project is active.
- **Port In Use**: If port 5173 is busy, Vite will automatically try the next available port (e.g., 5174). Check your terminal output for the correct URL.
