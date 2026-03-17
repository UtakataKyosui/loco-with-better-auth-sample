# Dark/Light Mode Toggle — Design Spec

**Date:** 2026-03-17
**Status:** Approved

---

## Overview

Add a visible UI toggle button that allows users to switch between Light, Dark, and System themes. The underlying infrastructure (`next-themes`, `ThemeProvider`, CSS variables) is already in place; only the UI component and its placement are missing.

---

## Architecture

### Approach

Use shadcn/ui's `DropdownMenu` component pattern (official recommendation). The toggle exposes three explicit choices — Light, Dark, System — consistent with shadcn's dark mode documentation.

### Component

**`frontend/components/theme-toggle.tsx`** (new file)

- Uses `useTheme` from `next-themes`
- Renders a `Button` (variant="ghost", size="icon") as the trigger
- Icon rotates between `Sun` (light) and `Moon` (dark) based on `resolvedTheme`
- `DropdownMenuContent` contains three `DropdownMenuItem` entries: Light, Dark, System
- Each item calls `setTheme("light" | "dark" | "system")`

Dependencies required:
- `shadcn add dropdown-menu` run from `frontend/` directory — adds `frontend/components/ui/dropdown-menu.tsx`
  - In Moonrepo context: `moon run frontend:shadcn -- add dropdown-menu`
- `lucide-react` — already installed (`Sun`, `Moon`, `Monitor` icons)

---

## Placement

| Page | Location |
|------|----------|
| `app/page.tsx` | Header right side, next to Sign Out button |
| `app/login/page.tsx` | Fixed top-right corner (`fixed top-4 right-4`) |
| `app/signup/page.tsx` | Fixed top-right corner |
| `app/forgot-password/page.tsx` | Fixed top-right corner |
| `app/reset-password/page.tsx` | Fixed top-right corner |

Auth pages use `fixed` positioning so the toggle is always accessible without modifying the centered card layout.

---

## Data Flow

```
User clicks ThemeToggle
  → DropdownMenu opens
  → User selects Light / Dark / System
  → setTheme(value) called
  → next-themes updates localStorage + <html class="dark">
  → CSS variables switch via Tailwind dark variant
  → UI re-renders with new theme
```

Theme preference persists in `localStorage` across sessions. On first visit, falls back to `system` (OS preference).

---

## Files Changed

| File | Action |
|------|--------|
| `frontend/components/ui/dropdown-menu.tsx` | Add via `shadcn add dropdown-menu` (run from `frontend/`) |
| `frontend/components/theme-toggle.tsx` | Create new |
| `frontend/app/page.tsx` | Add `<ThemeToggle />` to header |
| `frontend/app/login/page.tsx` | Add `<ThemeToggle />` fixed top-right |
| `frontend/app/signup/page.tsx` | Add `<ThemeToggle />` fixed top-right |
| `frontend/app/forgot-password/page.tsx` | Add `<ThemeToggle />` fixed top-right |
| `frontend/app/reset-password/page.tsx` | Add `<ThemeToggle />` fixed top-right |

---

## Out of Scope

- Custom theme colors beyond existing CSS variable definitions
- Per-user theme storage in the backend database
- Animated theme transitions (currently `disableTransitionOnChange` is set)
