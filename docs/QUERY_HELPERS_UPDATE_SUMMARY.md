# Query Helpers Update Summary

## ✅ Completed Query Helpers

### 1. **candidates.ts** - 11 functions updated
- `findCandidateById(id, organizationId)` - Now org-scoped
- `findCandidateByAdoId(adoWorkItemId, organizationId)` - Now org-scoped
- `createCandidate(data, organizationId)` - Injects org_id
- `updateCandidate(id, data, organizationId)` - Filters by org_id
- `upsertCandidateByAdoId(data, organizationId)` - Conflict resolution includes org_id
- `getNextPendingCandidate(organizationId)` - Filters by org_id
- `listCandidatesByStatus(status, organizationId, limit)` - Filters by org_id
- `listLowClarityCandidates(organizationId, threshold, limit)` - Filters by org_id
- `countCandidatesByStatus(status, organizationId)` - Counts per org
- `deleteCandidate(id, organizationId)` - Deletes only from org
- `bulkInsertCandidates(candidates, organizationId)` - Injects org_id for all

### 2. **votes.ts** - 8 functions updated
- `createVote(data, organizationId)` - Injects org_id
- `findVote(candidateId, reviewerId, organizationId)` - Filters by org_id
- `listVotesForCandidate(candidateId, organizationId)` - Filters by org_id
- `listVotesByReviewer(reviewerId, organizationId, limit)` - Filters by org_id
- `countVotesByResolution(candidateId, resolution, organizationId)` - Counts per org
- `getVoteStats(candidateId, organizationId)` - Stats per org
- `deleteVote(id, organizationId)` - Deletes only from org
- `countVotesByReviewer(reviewerId, organizationId)` - Counts per org

---

## 🔄 Remaining Query Helpers

### Priority Files (Need Update):
1. **point-events.ts** - Gamification points (leaderboard per org)
2. **review-actions.ts** - Audit trail (per org)
3. **sync-runs.ts** - ADO sync history (per org)
4. **agents.ts** - Background workers (per org)
5. **background-jobs.ts** - Job queue (per org)

### Special Case:
6. **settings.ts** - **Complete rewrite needed** (query organizations table instead)

### No Changes Needed:
7. **users.ts** - References `auth.users` (Supabase-managed, no org_id)
8. **index.ts** - Just exports

---

## Pattern Applied

All updated functions follow this pattern:

### **Read Operations** (SELECT):
```typescript
// BEFORE
export async function getFoo(id: string): Promise<Foo | null> {
  const { data } = await supabase
    .from('table')
    .select('*')
    .eq('id', id)
    .single()
  return data
}

// AFTER
export async function getFoo(
  id: string,
  organizationId: string
): Promise<Foo | null> {
  const { data } = await supabase
    .from('table')
    .select('*')
    .eq('id', id)
    .eq('organization_id', organizationId)  // NEW: Filter by org
    .single()
  return data
}
```

### **Write Operations** (INSERT):
```typescript
// BEFORE
export async function createFoo(data: FooInsert): Promise<Foo> {
  const { data: foo } = await supabase
    .from('table')
    .insert(data)
    .select()
    .single()
  return foo
}

// AFTER
export async function createFoo(
  data: Omit<FooInsert, 'organization_id'>,
  organizationId: string
): Promise<Foo> {
  const { data: foo } = await supabase
    .from('table')
    .insert({
      ...data,
      organization_id: organizationId,  // NEW: Inject org_id
    })
    .select()
    .single()
  return foo
}
```

### **Update Operations**:
```typescript
// BEFORE
export async function updateFoo(id: string, data: FooUpdate): Promise<Foo> {
  const { data: foo } = await supabase
    .from('table')
    .update(data)
    .eq('id', id)
    .select()
    .single()
  return foo
}

// AFTER
export async function updateFoo(
  id: string,
  data: FooUpdate,
  organizationId: string
): Promise<Foo> {
  const { data: foo } = await supabase
    .from('table')
    .update(data)
    .eq('id', id)
    .eq('organization_id', organizationId)  // NEW: Filter by org
    .select()
    .single()
  return foo
}
```

---

## Next Steps

1. **Update remaining 5 query helper files** with same pattern
2. **Rewrite settings.ts** to query `organizations` table
3. **Update all server actions** to pass `ctx.organizationId` to query helpers
4. **Test data isolation** via RLS policies

---

## Breaking Changes for Callers

All server actions that use these query helpers must now:

1. **Access organizationId from context**:
   ```typescript
   export const myAction = authAction
     .schema(MySchema)
     .action(async ({ parsedInput, ctx }) => {
       // ctx.organizationId is now available!
       const candidate = await findCandidateById(
         parsedInput.id,
         ctx.organizationId  // NEW: Pass org context
       )
     })
   ```

2. **Update function call signatures**:
   ```typescript
   // BEFORE
   const votes = await listVotesForCandidate(candidateId)

   // AFTER
   const votes = await listVotesForCandidate(candidateId, organizationId)
   ```

---

## Testing Checklist

After all updates complete:

- [ ] Apply database migrations
- [ ] Test candidate CRUD operations
- [ ] Test vote CRUD operations
- [ ] Test data isolation (User A can't see User B's data)
- [ ] Test multi-org user (switch between orgs)
- [ ] Test leaderboard (points per org)
- [ ] Test sync (ADO config per org)

---

**Status**: 2/10 query helper files complete (candidates, votes)
**Remaining**: 5 files to update + 1 file to rewrite (settings)
