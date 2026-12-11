# Project notes for AI assistants

- Next.js 14 App Router, Prisma + Postgres, Tailwind v3. Deploys to Railway from `master`.
- UI is shadcn/ui. Read `docs/design-system.md` before changing UI: use components from
  `components/ui/` and theme tokens (`bg-card`, `text-muted-foreground`, `bg-primary`, …),
  never raw `slate-*`/`indigo-*` colours or `dark:` classes for neutrals.
- Add new shadcn components with `npx shadcn@2.3.0 add <name>` (Tailwind v3 CLI line).
