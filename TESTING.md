# Testing Guide

This document explains the testing strategy and how to write tests for the adno application.

## Testing Stack

- **Vitest** - Fast unit test framework (Vite-powered)
- **React Testing Library** - Component testing utilities
- **@testing-library/user-event** - User interaction simulation
- **jsdom** - DOM implementation for Node.js

## Running Tests

```bash
# Run tests once
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with UI
npm run test:ui

# Run tests with coverage
npm run test:coverage
```

## Test File Structure

```
src/
├── lib/
│   ├── utils.ts
│   └── utils.test.ts          # Unit tests for utilities
├── components/
│   ├── Button.tsx
│   └── Button.test.tsx        # Component tests
├── shared/
│   ├── services/
│   │   ├── setup.service.ts
│   │   └── setup.service.test.ts  # Service tests
└── test/
    ├── setup.ts               # Test environment setup
    └── utils.tsx              # Shared test utilities
```

## Writing Tests

### Unit Tests

Test pure functions and utilities:

```typescript
// src/lib/utils.test.ts
import { describe, it, expect } from 'vitest'
import { myUtility } from './utils'

describe('myUtility', () => {
  it('should return correct value', () => {
    const result = myUtility('input')
    expect(result).toBe('expected output')
  })

  it('should handle edge cases', () => {
    expect(myUtility('')).toBe('')
    expect(myUtility(null)).toBeNull()
  })
})
```

### Component Tests

Test React components:

```typescript
// src/components/Button.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, userEvent } from '@/test/utils'
import { Button } from './Button'

describe('Button', () => {
  it('should render with text', () => {
    render(<Button>Click me</Button>)
    expect(screen.getByText('Click me')).toBeInTheDocument()
  })

  it('should call onClick when clicked', async () => {
    const handleClick = vi.fn()
    const user = userEvent.setup()

    render(<Button onClick={handleClick}>Click me</Button>)

    await user.click(screen.getByText('Click me'))
    expect(handleClick).toHaveBeenCalledOnce()
  })

  it('should be disabled when disabled prop is true', () => {
    render(<Button disabled>Click me</Button>)
    expect(screen.getByText('Click me')).toBeDisabled()
  })
})
```

### Service Tests

Test business logic:

```typescript
// src/shared/services/setup.service.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { SetupService } from './setup.service'
import * as settingsQueries from '@/lib/db/queries/settings'

vi.mock('@/lib/db/queries/settings')

describe('SetupService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should test ADO connection successfully', async () => {
    vi.mocked(settingsQueries.getAdoConfiguration).mockResolvedValue({
      organization: 'test-org',
      project: 'test-project',
      patToken: 'test-token',
    })

    const result = await SetupService.testADOConnection(config)
    expect(result.success).toBe(true)
  })
})
```

## Test Utilities

The `/src/test/utils.tsx` file provides helpful utilities:

### Mock Factories

```typescript
import { createMockAuthSession, createMockCandidate } from '@/test/utils'

const session = createMockAuthSession({ role: 'ADMIN' })
const candidate = createMockCandidate({ status: 'PENDING' })
```

### Custom Render

```typescript
import { renderWithProviders } from '@/test/utils'

renderWithProviders(<MyComponent />)
```

### Mock Supabase Client

```typescript
import { createMockSupabaseClient } from '@/test/utils'

const mockClient = createMockSupabaseClient()
vi.mocked(createSupabaseServerClient).mockReturnValue(mockClient)
```

## Mocking

### Mocking Modules

```typescript
import { vi } from 'vitest'

// Mock entire module
vi.mock('@/lib/db/supabase', () => ({
  createSupabaseServerClient: vi.fn(),
  createSupabaseAdminClient: vi.fn(),
}))

// Mock specific function
vi.mocked(createSupabaseServerClient).mockReturnValue(mockClient)
```

### Mocking Next.js

Next.js router and navigation are automatically mocked in `test/setup.ts`:

```typescript
// Already mocked - just use
import { useRouter } from 'next/navigation'

const router = useRouter()
router.push('/path') // Mocked automatically
```

## Coverage

### Coverage Thresholds

The project aims for:
- **80% statement coverage**
- **80% branch coverage**
- **80% function coverage**
- **80% line coverage**

### Viewing Coverage

```bash
npm run test:coverage
```

Coverage reports are generated in:
- `coverage/index.html` - HTML report (open in browser)
- `coverage/coverage-final.json` - JSON report (for CI)

### Excluding Files from Coverage

Files excluded from coverage (configured in `vitest.config.ts`):
- `node_modules/`
- `src/test/`
- `**/*.test.{ts,tsx}`
- `**/*.config.{ts,js}`
- `**/types.ts`
- `**/database.types.ts`

## CI/CD Integration

### GitHub Actions

Tests run automatically on every push and pull request via `.github/workflows/ci.yml`:

- ✅ Linting
- ✅ Type checking
- ✅ Unit tests
- ✅ Build verification
- ✅ Coverage reporting

### Required Checks

Before merging a PR, ensure:
1. All tests pass
2. Linting passes
3. Type checking passes
4. Coverage doesn't decrease
5. Build succeeds

## Best Practices

### 1. Arrange-Act-Assert Pattern

```typescript
it('should do something', () => {
  // Arrange - Set up test data
  const input = 'test'

  // Act - Execute the code under test
  const result = myFunction(input)

  // Assert - Verify the result
  expect(result).toBe('expected')
})
```

### 2. Test User Behavior, Not Implementation

```typescript
// ❌ Bad - Testing implementation details
expect(component.state.count).toBe(1)

// ✅ Good - Testing user-visible behavior
expect(screen.getByText('Count: 1')).toBeInTheDocument()
```

### 3. Use Descriptive Test Names

```typescript
// ❌ Bad
it('works', () => {})

// ✅ Good
it('should display error message when form submission fails', () => {})
```

### 4. Keep Tests Focused

```typescript
// ❌ Bad - Testing multiple things
it('should handle form', async () => {
  // Tests validation, submission, success, error all in one
})

// ✅ Good - One concept per test
it('should show validation error for invalid email', () => {})
it('should submit form with valid data', () => {})
it('should display success message after submission', () => {})
```

### 5. Clean Up After Tests

```typescript
afterEach(() => {
  vi.clearAllMocks()
  cleanup()
})
```

### 6. Use `data-testid` for Complex Queries

```typescript
// In component
<button data-testid="submit-button">Submit</button>

// In test
const button = screen.getByTestId('submit-button')
```

## Debugging Tests

### 1. Use `screen.debug()`

```typescript
import { screen } from '@/test/utils'

it('should render', () => {
  render(<MyComponent />)
  screen.debug() // Prints DOM to console
})
```

### 2. Use `screen.logTestingPlaygroundURL()`

```typescript
screen.logTestingPlaygroundURL()
// Opens Testing Playground in browser
```

### 3. Run Single Test

```bash
# Run specific file
npm test src/components/Button.test.tsx

# Run specific test by name
npm test -- -t "should render with text"
```

### 4. Use Vitest UI

```bash
npm run test:ui
```

Opens a browser-based UI for debugging tests interactively.

## Common Issues

### Issue: "Cannot find module"

**Solution**: Check path aliases in `vitest.config.ts`

### Issue: "ReferenceError: window is not defined"

**Solution**: Ensure `environment: 'jsdom'` in vitest config

### Issue: "act(...) warning"

**Solution**: Wrap state updates in `await waitFor()`

```typescript
await waitFor(() => {
  expect(screen.getByText('Updated')).toBeInTheDocument()
})
```

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/react)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)

## Manual Testing Guides

### Invitation System Testing

The invitation system is a critical part of the multi-tenant architecture. Here's how to manually test the complete invitation flow:

#### Test Scenario 1: New User Invitation (OAuth)

**Setup:**
1. Sign in as an admin user
2. Navigate to `/settings/invitations`
3. Create a new invitation with a fresh email address

**Test Steps:**
1. Open the invitation link in an incognito browser window
2. Verify the invitation preview displays:
   - Organization name and role
   - Trust indicators (security badges)
   - OAuth sign-in buttons
3. Click "Continue with GitHub" or "Continue with Microsoft"
4. Complete OAuth authentication
5. Complete profile if prompted

**Expected Result:**
- User automatically joins the organization
- Invitation status changes to ACCEPTED
- User redirected to `/review` or `/onboarding`

#### Test Scenario 2: Existing User Invitation

**Setup:**
1. Have an existing user account ready
2. Create invitation for that user's email

**Test Steps:**
1. Sign in with the existing account
2. Navigate to the invitation link
3. Review invitation details
4. Click "Accept invitation"

**Expected Result:**
- User joins organization with specified role
- Redirects to application

#### Test Scenario 3: Email Mismatch Handling

**Test Steps:**
1. Sign in with an account that doesn't match invitation email
2. Navigate to invitation link
3. Observe email mismatch warning
4. Click "Sign Out & Continue"
5. Sign in with correct email

**Expected Result:**
- Clear error message about email mismatch
- Sign out keeps user on invitation page
- After correct sign in, invitation auto-accepts

#### Test Scenario 4: Expired/Used Invitations

**Test Steps:**
1. Try accessing an already-accepted invitation
2. Try accessing an expired invitation (modify expires_at in DB if needed)

**Expected Result:**
- Specific error messages for each case
- No ability to accept invalid invitations

#### Database Verification Queries

```sql
-- Check invitation status
SELECT id, email, status, expires_at, accepted_at
FROM invitations
WHERE organization_id = '[org-id]'
ORDER BY created_at DESC;

-- Verify organization membership after acceptance
SELECT om.*, u.email
FROM organization_members om
JOIN auth.users u ON u.id = om.user_id
WHERE om.organization_id = '[org-id]';

-- Check for invitations that should be expired
SELECT * FROM invitations
WHERE status = 'PENDING'
AND expires_at < NOW();
```

#### Key Points to Verify

✅ Cookie persistence through OAuth flow (`adno_pending_invitation`)
✅ Email matching is case-insensitive
✅ Single-use protection (can't accept twice)
✅ Automatic expiry handling
✅ Proper role assignment
✅ Organization context setting
