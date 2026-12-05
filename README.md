# Kuriftu AI Copilot

A Next.js resort-operations prototype. The guest chat route classifies requests and attempts to store them in Supabase. It includes handling for maintenance, housekeeping, and food orders, plus a dashboard for reviewing operational signals. There is also an experimental Expo companion app in this repo.

## Run locally

```sh
git clone https://github.com/surazy/kuriftu-ai-copilot.git
cd kuriftu-ai-copilot
npm install
npm run dev
```

Set `NEXT_PUBLIC_SUPABASE_URL` and either `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` in `.env.local` for a test Supabase project. Check the [AI integration](src/lib/experience-ai.ts) for relevant provider keys. Keep model API keys server-side and use fictional guest and room data during testing.

- [Guest chat API](src/app/api/chat/route.ts)
- [AI request handling](src/lib/experience-ai.ts)
- [Operations dashboard](src/app/page.tsx)
- [Expo companion prototype](KuriftuCompanion-main)
- [Hosted demo URL](https://kuriftu-ai-copilot.vercel.app/) (availability and backend access may vary)

Before presenting this as a working integration, test a guest request from submission through its appearance in the staff dashboard. The repository does not establish any live deployment at a resort.
