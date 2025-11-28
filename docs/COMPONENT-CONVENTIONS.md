# Component Conventions for Server-First Architecture

## Naming Conventions

### File Naming
- **Name components by their purpose**, not their rendering mode
- The `'use client'` directive indicates client components, not the filename
- Examples:
  - `top-bar.tsx`         - Main navigation (server component)
  - `sign-out-button.tsx` - Sign out action (happens to need client)
  - `nav-links.tsx`       - Navigation links (client if needs pathname)
  - `field-display.tsx`   - Shows field content (server component)
  - `vote-handler.tsx`    - Handles voting logic (client component)

### Component Organization

Keep components organized by feature/domain:

```txt
src/
├── components/
│   ├── top-bar.tsx           # Shared: layout/header
│   ├── sign-out-button.tsx   # Shared: client auth action
│   ├── nav-links.tsx         # Shared: client active state
│   └── field-display.tsx     # Shared: presentation-only
├── app/
│   └── (app)/
│       └── review/
│           ├── page.tsx           # Server: page route
│           ├── loading.tsx        # Route loading state
│           ├── error.tsx          # Route error boundary
│           ├── actions.ts         # Route-specific server actions
│           └── _components/       # Route-local building blocks
│               ├── review-container.tsx  # Server: layout/container
│               ├── review-interface.tsx  # Server: route UI shell
│               └── vote-handler.tsx      # Client: interactions
````

**_components usage**

* Use `app/**/_components` for **route-local** components:

  * Only used within that route tree (e.g. `/review`)
  * Can assume that route’s data shape, params, and actions
  * Safe to refactor without affecting other routes
* Use `src/components` for **shared components**:

  * Generic UI (buttons, inputs, cards, tables, dialogs, etc.)
  * Must not depend on route-specific data or actions

Rule of thumb for your app:

* `review-container.tsx`, `review-interface.tsx`, `vote-handler.tsx` → belong in `app/(app)/review/_components`
* `page.tsx`, `loading.tsx`, `error.tsx`, `actions.ts` → stay at route root
* Anything reused between `review`, `leaderboard`, `workspaces` → move to `src/components`

## Decision Framework

### When to Keep Components as Client

**Legitimate Client Component Use Cases:**

1. **User Interactions**: `onClick`, `onChange`, `onSubmit` handlers
2. **Browser APIs**: `localStorage`, `window`, `document` access
3. **React Hooks**: `useState`, `useEffect`, `useContext`, custom hooks
4. **Navigation Hooks**: `useRouter`, `usePathname`, `useSearchParams`
5. **Real-time Updates**: WebSockets, polling, subscriptions
6. **Third-party Client Libraries**: charts, maps, rich text editors
7. **Optimistic UI**: immediate feedback before server response
8. **Form Status**: `useFormStatus` for pending states
9. **Next.js Route Files**: `error.tsx` and `loading.tsx` MUST be client components (Next.js requirement)

### When to Convert to Server

**Convert to server when the component:**

1. Only fetches/displays data
2. Has no event handlers (or just uses `<Link>`)
3. Renders static content or markdown
4. Uses only server-side libraries
5. Accesses backend resources directly

Also: **server components must not import client components**. Extract interactive parts instead.

## Refactoring Patterns

### Pattern 1: Extract Interactive Elements

```tsx
// Before: entire component is client
'use client'
export function Card({ data }) {
  const handleClick = () => { /* ... */ }
  return (
    <div>
      <h2>{data.title}</h2>
      <p>{data.description}</p>
      <button onClick={handleClick}>Action</button>
    </div>
  )
}

// After: split into server + interactive

// card.tsx (server)
import { CardActions } from './card-actions'

export function Card({ data }) {
  return (
    <div>
      <h2>{data.title}</h2>
      <p>{data.description}</p>
      <CardActions />
    </div>
  )
}

// card-actions.tsx (client)
'use client'

export function CardActions() {
  const handleClick = () => { /* ... */ }
  return <button onClick={handleClick}>Action</button>
}
```

### Pattern 2: Server Forms with Interactive Feedback

```tsx
// form-container.tsx (server)
import { updateAction } from './actions'
import { SubmitButton } from './submit-button'

export function FormContainer({ data }) {
  return (
    <form action={updateAction}>
      <input name="title" defaultValue={data.title} />
      <SubmitButton />
    </form>
  )
}

// submit-button.tsx (client)
'use client'

import { useFormStatus } from 'react-dom'

export function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button disabled={pending}>
      {pending ? 'Saving...' : 'Save'}
    </button>
  )
}
```

### Pattern 3: Navigation Without Client Components

```tsx
// Before: client component for navigation
'use client'

import { useRouter } from 'next/navigation'

export function NavButton({ href, children }) {
  const router = useRouter()
  return <button onClick={() => router.push(href)}>{children}</button>
}

// After: server component with Link
import Link from 'next/link'
import { Button } from '@/components/button'

export function NavButton({ href, children }) {
  return (
    <Button asChild>
      <Link href={href}>{children}</Link>
    </Button>
  )
}
```

### Pattern 4: Server Action Invocation from Client Components

Use `useAction` from `next-safe-action/hooks` when client components need to invoke server actions with loading states:

```tsx
// health-check.tsx (client)
'use client'

import { useAction } from 'next-safe-action/hooks'
import { checkConnection } from './actions'

export function HealthCheck() {
  const { execute, status, result } = useAction(checkConnection, {
    onSuccess: () => {
      // Handle success
    },
  })

  const isChecking = status === 'executing'

  return (
    <div>
      <button onClick={() => execute()} disabled={isChecking}>
        {isChecking ? 'Checking...' : 'Check Connection'}
      </button>
      {result?.data?.success && <span>Connected!</span>}
      {result?.serverError && <span>Error: {result.serverError}</span>}
    </div>
  )
}
```

**Key points:**
- `status === 'executing'` indicates the action is in progress (use for spinners)
- `result.data` contains the action's return value on success
- `result.serverError` contains error message if the action threw
- Actions without input schemas are called with `execute()` (no arguments)

## Component Documentation

When creating client components, document **why** they’re client:

```tsx
/**
 * SignOutButton - Client Component
 *
 * Must be client because:
 * - Uses supabase.auth.signOut() browser method
 * - Uses router.push() for navigation after sign out
 */
'use client'
```

## TypeScript Types

Optional helper types to clarify intent:

```tsx
// types/components.ts
import type { ReactNode } from 'react'

// Server component that can be async
export type ServerComponent<P = {}> = (
  props: P
) => Promise<ReactNode> | ReactNode

// Client component (always sync)
export type ClientComponent<P = {}> = (props: P) => ReactNode
```

## Monitoring & Metrics

Track the health of your server-first architecture:

1. **Bundle Size**: monitor client JS bundle size
2. **Component Ratio**: keep most components server
3. **Hydration Time**: watch time to interactive
4. **Build Warnings**: watch for accidental client imports

## Common Pitfalls to Avoid

1. ❌ Don’t use generic `.client.tsx` suffix
2. ❌ Don’t separate components into `client/` and `server/` folders
3. ❌ Don’t make parent components client just to pass props down
4. ❌ Don’t use `'use client'` for styling-only components
5. ❌ Don’t forget that context providers must be client components

```
::contentReference[oaicite:0]{index=0}
``