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

### Pattern 4: Imperative Actions with useAction

Use `useAction` from `next-safe-action/hooks` for **button clicks** that trigger server actions (not form submissions):

```tsx
// health-check.tsx (client)
'use client'

/**
 * HealthCheck - Client Component
 *
 * Must be client: uses useAction hook for imperative button click handling.
 */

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

**When to use `useAction`:**
- "Test connection" buttons
- Toggle/refresh actions
- Any button click that isn't a form submission

**Key points:**
- `status === 'executing'` indicates the action is in progress (use for spinners)
- `result.data` contains the action's return value on success
- `result.serverError` contains error message if the action threw
- Actions without input schemas are called with `execute()` (no arguments)

### Pattern 5: Form Submissions with useActionState

Use `useActionState` (React 19) for **form submissions** with progressive enhancement:

```tsx
// workspace-settings.tsx (client)
'use client'

/**
 * WorkspaceSettings - Client Component
 *
 * Must be client: uses useActionState hook for form state management
 * and useRouter for page refresh after successful update.
 *
 * Uses Next.js recommended pattern: useActionState + form action
 */

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { updateWorkspaceAction, type UpdateWorkspaceState } from './actions'

const initialState: UpdateWorkspaceState = {
  success: false,
  message: undefined,
}

export function WorkspaceSettings({ initialName }: { initialName: string }) {
  const router = useRouter()
  const [currentName, setCurrentName] = useState(initialName)

  const [state, formAction, isPending] = useActionState(
    updateWorkspaceAction,
    initialState
  )

  // Refresh page after successful update
  useEffect(() => {
    if (state.success) {
      router.refresh()
    }
  }, [state.success, router])

  const hasChanges = currentName.trim() !== initialName

  return (
    <form action={formAction} noValidate>
      <input
        name="name"
        defaultValue={initialName}
        onChange={(e) => setCurrentName(e.target.value)}
        disabled={isPending}
      />
      {state.message && (
        <div className={state.success ? 'success' : 'error'}>
          {state.message}
        </div>
      )}
      <button type="submit" disabled={isPending || !hasChanges}>
        {isPending ? 'Saving...' : 'Save'}
      </button>
    </form>
  )
}
```

**Server action wrapper pattern** (required for next-safe-action + useActionState):

```tsx
// actions.ts
'use server'

import { authAction } from '@/lib/actions'

export type UpdateWorkspaceState = {
  success: boolean
  message?: string
  name?: string
}

// Base action with middleware (ctx.userId, ctx.workspaceId)
const updateWorkspaceActionBase = authAction
  .schema(z.object({ name: z.string().min(1) }))
  .action(async ({ parsedInput: data, ctx }) => {
    // Business logic with ctx.workspaceId
    return { success: true, message: 'Updated', name: data.name }
  })

// Form wrapper for useActionState (extracts FormData, normalizes response)
export async function updateWorkspaceAction(
  _prevState: UpdateWorkspaceState,
  formData: FormData
): Promise<UpdateWorkspaceState> {
  const name = formData.get('name')
  if (typeof name !== 'string' || !name.trim()) {
    return { success: false, message: 'Name is required' }
  }

  const result = await updateWorkspaceActionBase({ name: name.trim() })

  if (result?.serverError) {
    return { success: false, message: result.serverError }
  }
  if (result?.data) {
    return result.data
  }
  return { success: false, message: 'An unexpected error occurred' }
}
```

**When to use `useActionState`:**
- Save/Create/Update forms
- Any form submission that persists data

**Key points:**
- `isPending` from useActionState provides pending state (no `status` check needed)
- Form uses `action={formAction}` for progressive enhancement
- Inputs use `name` attributes for FormData extraction
- Use `defaultValue` + `onChange` to track changes for hasChanges calculation

### Pattern 6: Hybrid Pattern (useActionState + useAction)

When a form has **both** a Save button and a Test button, combine the patterns:

```tsx
// openai-settings.tsx (client)
'use client'

/**
 * OpenAISettings - Client Component
 *
 * Must be client: uses useActionState for form state management (Save)
 * and useAction for imperative test connection (Test button).
 *
 * Uses Next.js recommended hybrid pattern:
 * - useActionState + form action for Save (progressive enhancement)
 * - useAction for Test connection (imperative button click)
 */

import { useActionState, useEffect, useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import {
  updateOpenAIConnection,
  testOpenAIConnection,
  type UpdateOpenAIConnectionState,
} from './actions'

const initialState: UpdateOpenAIConnectionState = {
  success: false,
  message: undefined,
}

export function OpenAISettings({ config }) {
  // Track input values for hasChanges and test action
  const [endpoint, setEndpoint] = useState(config?.endpoint || '')
  const [apiKey, setApiKey] = useState('')

  // useActionState for Save (form submission)
  const [state, formAction, isPending] = useActionState(
    updateOpenAIConnection,
    initialState
  )

  // useAction for Test (button click)
  const { execute: executeTest, status: testStatus } = useAction(
    testOpenAIConnection,
    {
      onSuccess: ({ data }) => { /* handle success */ },
      onError: ({ error }) => { /* handle error */ },
    }
  )

  const handleTest = () => {
    executeTest({ endpoint, apiKey })
  }

  const isTesting = testStatus === 'executing'
  const hasChanges = endpoint !== config?.endpoint || apiKey.length > 0

  return (
    <form action={formAction} noValidate>
      <input
        name="endpoint"
        value={endpoint}
        onChange={(e) => setEndpoint(e.target.value)}
        disabled={isPending}
      />
      <input
        name="apiKey"
        value={apiKey}
        onChange={(e) => setApiKey(e.target.value)}
        disabled={isPending}
      />

      {state.message && <div>{state.message}</div>}

      <button
        type="button"
        onClick={handleTest}
        disabled={isTesting || isPending || !endpoint}
      >
        {isTesting ? 'Testing...' : 'Test connection'}
      </button>
      <button type="submit" disabled={!hasChanges || isPending}>
        {isPending ? 'Saving...' : 'Save'}
      </button>
    </form>
  )
}
```

**When to use the hybrid pattern:**
- Forms with both Save and Test/Validate buttons
- Settings pages with connection testing

**Key points:**
- Use controlled inputs (`value` + `onChange`) when you need values for both actions
- Test button is `type="button"` with `onClick` (uses `useAction`)
- Save button is `type="submit"` (uses form's `action` via `useActionState`)

## Pattern Decision Guide

| Scenario | Pattern | Hook |
|----------|---------|------|
| Form with Save button only | Pattern 5 | `useActionState` |
| Button click (Test, Refresh, Toggle) | Pattern 4 | `useAction` |
| Form with Save + Test buttons | Pattern 6 | Both hooks |
| Server form with pending indicator | Pattern 2 | `useFormStatus` |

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