# AI Remote Work Companion — Frontend

Next.js (App Router) + TypeScript + Tailwind CSS + Lucide Icons frontend for **AI Remote Work Companion**.

## Structure

- `src/app/page.tsx` — Public SaaS landing page (hero, product intro, 12 features, workflow, benefits, CTA, footer)
- `src/app/(auth)/` — Authentication UI (`/login`, `/signup`, `/forgot-password`)
- `src/app/dashboard/` — Collapsible sidebar workspace layout and all 12 navigation module pages
- `src/components/ui/` — Reusable UI primitives (`Button`, `Card`, `Badge`, `Input`, `Label`)
- `src/components/shared/` — Shared components (`BrandLogo`, `EmptyState`, `StatCard`, `BackendStatusPill`)
- `src/lib/api.ts` — Typed REST client communicating with the FastAPI backend
- `src/types/api.ts` — TypeScript interfaces matching FastAPI Pydantic schemas

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Scripts

```bash
npm install
npm run dev        # Start local development server on http://localhost:3000
npm run typecheck  # Run TypeScript type checking
npm run lint       # Run ESLint
npm run build      # Create production build
```
