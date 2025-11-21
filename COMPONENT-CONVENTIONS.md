# Component Conventions for Server-First Architecture

## Naming Conventions

### File Naming
- **Name components by their purpose**, not their rendering mode
- The `'use client'` directive indicates client components, not the filename
- Examples:
  - `top-bar.tsx` - Main navigation (server component)
  - `sign-out-button.tsx` - Sign out action (happens to need client)
  - `nav-links.tsx` - Navigation links (client if needs pathname)
  - `field-display.tsx` - Shows field content (server component)
  - `vote-handler.tsx` - Handles voting logic (client component)

### Component Organization
Keep components organized by feature/domain:
```
src/
├── components/
│   ├── top-bar.tsx                 # Server: data fetching
│   ├── sign-out-button.tsx         # Client: auth action
│   ├── nav-links.tsx               # Client: active state
│   └── field-display.tsx           # Server: presentation
├── app/
│   └── (app)/
│       └── review/
│           ├── page.tsx             # Server: page route
│           ├── review-container.tsx # Server: layout
│           └── vote-handler.tsx     # Client: interactions
```

## Decision Framework

### When to Keep Components as Client

**Legitimate Client Component Use Cases:**
1. **User Interactions**: onClick, onChange, onSubmit handlers
2. **Browser APIs**: localStorage, window, document access
3. **React Hooks**: useState, useEffect, useContext, custom hooks
4. **Navigation Hooks**: useRouter, usePathname, useSearchParams
5. **Real-time Updates**: WebSockets, polling, subscriptions
6. **Third-party Client Libraries**: Charts, maps, rich text editors
7. **Optimistic UI**: Immediate feedback before server response
8. **Form Status**: useFormStatus for pending states

### When to Convert to Server

**Convert to Server When:**
1. Only fetching/displaying data
2. No event handlers or just Link components
3. Static content or markdown rendering
4. Using only server-side libraries
5. Accessing backend resources directly

## Refactoring Patterns

### Pattern 1: Extract Interactive Elements
```tsx
// Before: Entire component is client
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

// After: Split into server + interactive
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
// Before: Client component for navigation
'use client'
import { useRouter } from 'next/navigation'
export function NavButton({ href, children }) {
  const router = useRouter()
  return <button onClick={() => router.push(href)}>{children}</button>
}

// After: Server component with Link
import Link from 'next/link'
export function NavButton({ href, children }) {
  return (
    <Button asChild>
      <Link href={href}>{children}</Link>
    </Button>
  )
}
```

## Component Documentation

When creating components, document why they're client components:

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

Use types to clarify component boundaries:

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

1. **Bundle Size**: Monitor client JS bundle size
2. **Component Ratio**: Track server vs client components
3. **Hydration Time**: Measure time to interactive
4. **Build Warnings**: Watch for accidental client imports

## Common Pitfalls to Avoid

1. ❌ Don't use generic `.client.tsx` suffix
2. ❌ Don't separate components into client/server folders
3. ❌ Don't make parent components client just to pass props
4. ❌ Don't use 'use client' for components that only use CSS-in-JS
5. ❌ Don't forget that context providers must be client components

## Migration Checklist

For each component being reviewed:
- [ ] Can event handlers be moved to a child component?
- [ ] Can data fetching be moved to a parent server component?
- [ ] Can router.push() be replaced with Link?
- [ ] Can the component be split into static + interactive parts?
- [ ] Is 'use client' truly necessary?

## Gradual Migration Strategy

1. **Phase 1**: Refactor leaf components (no dependencies)
2. **Phase 2**: Split container components
3. **Phase 3**: Optimize page components
4. **Phase 4**: Review and consolidate patterns

Remember: The goal is to maximize server components while keeping the codebase maintainable and intuitive.