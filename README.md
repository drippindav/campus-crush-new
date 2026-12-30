# Campus Crush

Campus Crush is a React and Vite dating app for Lagos State University students. It includes profile setup, discovery, matches and chat.

## Run locally

Install Node.js, then open a terminal in the project folder.

```bash
npm install
npm run dev
```

Open the local address printed by Vite.

## Project structure

- `src/` — React pages, components and app logic
- `public/` — static assets
- `supabase/` — database additions for the community features
- `tests/` — automated unit tests

## Supabase

The app uses Supabase for profiles, matches and messages. The community features also require the additions in `supabase/feature-tables.sql`. Review compatibility with your existing database before applying them.

LASU affiliation requires a separate campus review. Match notifications and live chat features depend on Supabase Realtime.

## Checks

```bash
npm test
npm run lint
npm run build
```