# Design system (shadcn/ui)

The UI is built on [shadcn/ui](https://ui.shadcn.com): Radix UI primitives + Tailwind CSS,
with the component source copied into `components/ui/` so it can be edited freely.

## Where things live

| What | Where |
| --- | --- |
| Theme colours, radius, dark mode | `app/globals.css` (CSS variables) |
| Tailwind token mapping | `tailwind.config.ts` |
| shadcn CLI config | `components.json` |
| Generic UI components | `components/ui/*.tsx` (lowercase file names) |
| App-specific components | `components/<area>/*.tsx` |
| Icons | `lucide-react` |

## Rules

- **Use tokens, not palette colours.** `bg-background`, `bg-card`, `bg-muted`, `text-foreground`,
  `text-muted-foreground`, `border-border`, `bg-primary`, `text-primary`, `bg-destructive`,
  `text-success`, `text-warning`. Do not write `slate-*`, `indigo-*` or `dark:` classes for
  neutrals/brand: the variables already switch for dark mode.
- **Change the look in one place.** To re-brand, edit the HSL values in `app/globals.css`
  (`--primary`, `--radius`, …). Every component follows.
- **Prefer a `components/ui` component over raw HTML**: `Button`, `Input`, `Textarea`,
  `NativeSelect`, `Label`, `Card`, `Table`, `Badge`, `Alert`, `Dialog`, `ConfirmDialog`,
  `Sheet`, `DropdownMenu`, `Tooltip`, `Avatar`, `Separator`, `Skeleton`.
- **Variants:** `Button variant="default | destructive | outline | secondary | ghost | link"`,
  `size="default | sm | lg | icon"`. `Badge`/`Alert` also have `success` and `warning`.

## Adding a new shadcn component

```bash
npx shadcn@2.3.0 add tabs        # 2.3.0 = last CLI line for Tailwind v3
```

This writes `components/ui/tabs.tsx` and installs its Radix dependency. Browse the catalogue at
https://ui.shadcn.com/docs/components. If the CLI cannot reach the registry, copy the component
source from the docs page into `components/ui/` by hand.

## Example

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

<Card>
  <CardHeader>
    <CardTitle>Students</CardTitle>
  </CardHeader>
  <CardContent className="flex items-center justify-between">
    <Badge variant="success">On track</Badge>
    <Button size="sm" variant="outline">View</Button>
  </CardContent>
</Card>
```
