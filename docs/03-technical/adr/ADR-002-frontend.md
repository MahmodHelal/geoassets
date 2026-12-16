# ADR-002 — Frontend: React + TypeScript + Vite, own components on the Phase 02 design tokens

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

## Context
Screens D-01–D-12 and the design system in [DESIGN_SPEC_v1](../../02-design/DESIGN_SPEC_v1.md): RTL Arabic by default and LTR English, phone and desktop, map + list, forms with field errors, states for every component. Implementation is AI-led, so a mainstream, well-documented stack lowers the risk of invented APIs.

## Options
| Option | For | Against |
|---|---|---|
| **A. React 19 + TypeScript + Vite** | Largest ecosystem and AI familiarity; mature Leaflet binding (react-leaflet); TanStack Query/Virtual; Playwright and Vitest support | Needs a few libraries chosen deliberately (router, data fetching, forms) |
| B. Vue 3 + TypeScript + Vite | Simple templates; good RTL | Smaller map/form ecosystem; less AI training data for the exact libraries |
| C. Angular | Batteries included, strong typing | Heavier; more boilerplate for 12 screens |
| D. Server-rendered pages with htmx | Very little JavaScript | Map, nearby warning and language switching still need custom JavaScript; weaker component reuse |

Component library: **own small component set** (Button, Field, Select, Dialog on native `<dialog>`, Toast, Badge, StatusIcon, Skeleton) built on the Phase 02 tokens, versus Ant Design / MUI (large, their own visual language, RTL needs extra setup, harder to match the approved design) or a headless kit (Radix; adds a dependency for about two components that native elements already cover).

## Decision
**A**, with: React Router (routes), TanStack Query (server state, retries), React Hook Form + the shared Zod schemas (forms), TanStack Virtual (long list), react-i18next (strings), react-leaflet + Leaflet.markercluster (map, ADR-007). Styling: CSS Modules + CSS custom properties from the design tokens, logical properties only (`margin-inline-start`, never `left`) so one stylesheet serves RTL and LTR.

## Consequences
- The prototype `docs/02-design/prototype/index.html` is the visual reference; its code is not reused.
- Dates and digits are formatted only through `shared/format` (`Intl`, time zone `Asia/Riyadh`, Latin digits), never ad hoc (DEC-23, DEC-57).
