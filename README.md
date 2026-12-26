# mateuszwiewiora.pl

Bilingual (`PL` default / `EN`) multi-world interactive 3D engineering portfolio built with Next.js App Router, TypeScript, Tailwind CSS v4, Three.js WebGL/GLSL, Lenis, Motion, and Resend.

## Worlds & Routes

- **`/[locale]`** — Cockpit Hub with morphing 3D stage, 3 separated world portals with irregular hover pre-spills & WebGL flood transitions, CV experience & education timeline, credentials & languages, and contact form
- **`/[locale]/mechanical`** — Technical Editorial Brutalism (AGH B.Eng., interactive 3D Wind Tunnel preview, PLC automation, coursework pipeline)
- **`/[locale]/mechanical/naca-4412-airfoil-cfd`** — Inverted NACA 4412 2D CFD study (ANSYS Fluent 26.1.0, SST k-ω, live 3D Virtual Wind Tunnel with `V1–V4` presets and `Cp` shader, interactive SVG charts, convergence monitor curves, flow animation videos)
- **`/[locale]/it`** & **`/[locale]/it/[slug]`** — Interactive Retro Tech Brutalism (`MW-OS`) with 3D System Architecture Flow Graph (`SystemFlowGraph3D`), project dossiers, CV skills (`SYSTEM_INFO.SYS`), and verified IT credentials (`CERTYFIKATY_IT.SYS`)
- **`/[locale]/tutoring`** — Monochromatic tactile notebook dedicated to 100% online 1:1 math/CS tutoring with interactive 3D ink sketchpad (`TutorSketchpad3D`)
- **`/[locale]/privacy`** — Bilingual GDPR privacy policy (no analytics, no tracking cookies)

## Local Development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and set `RESEND_API_KEY` to enable the `/api/contact` mailer locally.

## Adding Content

All portfolio data lives in `src/content/`:

- **New IT project:** add an entry to `src/content/itProjects.ts` (static detail route is generated automatically).
- **New Mechanical / AGH project:** add an entry to `mechUpcoming` in `src/content/mechProjects.ts`.
- **New certificate:** add an entry to `src/content/certificates.ts`.
- **Timeline / skills:** edit `src/content/timeline.ts` and `src/content/skills.ts`.
- **Airfoil convergence data:** regenerated via `node scripts/extract-convergence.mjs` from ANSYS Fluent `.out` monitor files.

## Deployment (Vercel)

1. Push the repository to GitHub and import it in Vercel.
2. Add environment variables from `.env.example`:
   - `RESEND_API_KEY` (required for sending contact form emails)
   - `CONTACT_TO` (optional, defaults to `kontakt@mateuszwiewiora.pl`)
   - `CONTACT_FROM` (optional, must use a verified Resend domain)
3. Deploy. Redirects (`/` → `/pl`, `/polityka-prywatnosci` → `/pl/privacy`), `sitemap.xml`, `robots.txt`, and dynamic Open Graph images are generated automatically.
