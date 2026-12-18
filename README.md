# Taleem — Past-Paper Analyzer

A full-stack Next.js (App Router, JavaScript/JSX, Tailwind CSS) web application designed for university students to organize subjects, analyze historical past papers with Gemini AI, visualize recurring syllabus topics, and generate original study practice sets with marking guides.

> **Disclaimer:** Taleem analyzes past papers strictly for structured study preparation and self-testing. It does not predict or leak exams.

## Tech Stack

- **Framework:** Next.js 14 (App Router, JSX) + Tailwind CSS
- **Database:** MongoDB + Mongoose (cached serverless connection via `global._mongoose`)
- **Authentication:** NextAuth v4 (Google OAuth + Credentials with `bcryptjs`, role-based JWT/session)
- **Validation:** Zod
- **AI:** `@google/genai` (`gemini-3.5-flash-lite` by default)
- **Charts & Icons:** Recharts, Lucide React

## Local Setup

1. Install Node.js (v20+ LTS recommended) and project dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in your credentials:

   ```bash
   cp .env.example .env.local
   ```

   Required environment variables:
   - `MONGODB_URI`: MongoDB Atlas connection string
   - `NEXTAUTH_SECRET`: Strong random secret (`openssl rand -base64 32`)
   - `NEXTAUTH_URL`: `http://localhost:3000` locally (or your Vercel production URL)
   - `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`: Google Cloud OAuth 2.0 Web Client credentials (add `<NEXTAUTH_URL>/api/auth/callback/google` as an Authorized Redirect URI)
   - `ADMIN_EMAIL`: Email address automatically assigned the `"admin"` role on Google login or Credentials registration
   - `AI_API_KEY`: Google AI Studio Gemini API key
   - `AI_MODEL`: `gemini-3.5-flash-lite`

3. Run the development server:

   ```bash
   npm run dev
   ```

4. Build for production:

   ```bash
   npm run build
   npm start
   ```

## Deploying to Vercel

1. Push the repository to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Add all environment variables from `.env.example` in Vercel Project Settings (setting `NEXTAUTH_URL` to your `https://<your-domain>.vercel.app` URL).
3. Add `https://<your-domain>.vercel.app/api/auth/callback/google` to your Google OAuth Authorized Redirect URIs.
4. Deploy!
