# Agent Version Management System

Complete implementation of version tracking, rollouts, and update notifications for adno workspace agents.

## ✅ What's Implemented

### Phase 1: GitHub Actions CI/CD
- **Automated Releases**: Tag `agent-v*.*.*` triggers Windows x64 binary build
- **Manual Trigger**: Workflow can be run manually from GitHub UI with version input
- **Binary Packaging**: Uses `pkg` with node18 runtime
- **Checksums**: SHA256 hashes generated for verification
- **Clean Workflow**: Single Windows build, focused and reliable

**Files:**
- `.github/workflows/release-agent.yml` - CI/CD pipeline
- `agent/package.json` - pkg configuration
- `agent/package-lock.json` - Dependency lock

### Phase 2: Database Version Tracking
- **Version Registry**: All published versions stored in `agent_versions` table
- **Rollout Control**: Phased rollouts via `agent_version_rollouts` (0-100%)
- **Agent Tracking**: Agents report version in heartbeats
- **Deterministic Cohorts**: Agents assigned to rollout % based on ID hash

**Files:**
- `supabase/migrations/20251121000000_agent_version_tracking.sql`
- `src/lib/db/queries/agent-versions.ts`
- `src/app/api/agent/config/route.ts` - Returns `version_info`
- `src/app/api/agent/signal/route.ts` - Updates `agents.current_version`

**Database Tables:**
```sql
agent_versions (
  id, version, release_tag, binary_url,
  checksum_sha256, release_notes, published_at,
  is_stable, min_compatible_version
)

agent_version_rollouts (
  version_id, rollout_percentage,
  is_recommended, is_required
)

agents (
  current_version, last_version_check_at
)
```

### Phase 3: Agent Version Checking
- **VersionChecker Class**: Monitors for updates every 30 seconds
- **Smart Logging**: Only logs when new version detected
- **Severity Levels**: INFO for recommended, WARN for required updates
- **Semantic Comparison**: Properly compares versions (1.0.1 > 1.0.0)
- **Heartbeat Reporting**: Agents send current version every minute

**Files:**
- `agent/src/version/VersionChecker.ts`
- `agent/src/runtime/AgentRuntime.ts` - Integration
- `agent/src/api/BackendApiClient.ts` - Types

**Agent Logs Example:**
```
[INFO] 📦 Update available: v1.0.1
  current: 1.0.0
  recommended: 1.0.1
  download_url: https://github.com/r-wa/adno/releases/download/agent-v1.0.1/adno-agent-windows-x64.exe
```

### Phase 4: Admin UI
- **Version Display**: Shows current version in dashboard status grid
- **Update Badge**: "v1.0.1 available" when agent is outdated
- **Clean Design**: GitHub-inspired but matches existing UI patterns
- **Existing Components**: Uses shadcn Badge, no new components

**Files:**
- `src/lib/services/agent-management.service.ts` - Fetches version data
- `src/app/(app)/settings/agents/AgentDashboard.tsx` - Displays version

**UI Features:**
- Monospace font for version numbers
- Badge with "secondary" variant for update indicator
- 5-column grid: Version | Heartbeat | API Key | Tasks | Errors

## 🎯 How It Works

### Creating a New Release

1. **Build & Tag:**
   ```bash
   git tag agent-v1.0.1
   git push origin agent-v1.0.1
   ```

2. **GitHub Actions:**
   - Builds Windows x64 binary
   - Generates SHA256 checksum
   - Creates GitHub Release with both files

3. **Database Update:**
   ```sql
   -- Insert new version (admin or script)
   INSERT INTO agent_versions (version, release_tag, binary_url, checksum_sha256, ...)
   VALUES ('1.0.1', 'agent-v1.0.1', 'https://...', 'abc123...', ...);

   -- Set as recommended with 100% rollout
   INSERT INTO agent_version_rollouts (version_id, rollout_percentage, is_recommended)
   SELECT id, 100, TRUE FROM agent_versions WHERE version = '1.0.1';
   ```

### Phased Rollouts (Advanced)

```sql
-- Start with 10% rollout
UPDATE agent_version_rollouts
SET rollout_percentage = 10
WHERE version_id = (SELECT id FROM agent_versions WHERE version = '1.0.1');

-- Increase to 50%
UPDATE agent_version_rollouts SET rollout_percentage = 50 WHERE ...;

-- Full rollout
UPDATE agent_version_rollouts SET rollout_percentage = 100 WHERE ...;
```

Agents are deterministically assigned to cohorts based on their ID hash, ensuring:
- Same agents always in same cohort
- Even distribution across percentage ranges
- No coordination needed between agents

### Agent Update Flow

1. **Agent polls config** (every 30s)
   - GET `/api/agent/config`
   - Response includes `version_info` if update available

2. **VersionChecker logs update:**
   ```
   📦 Update available: v1.0.1
   download_url: https://github.com/.../adno-agent-windows-x64.exe
   ```

3. **Manual Update Process:**
   - Admin sees update in dashboard
   - Downloads new binary from GitHub release
   - Stops agent
   - Replaces `adno-agent-windows-x64.exe`
   - Starts agent
   - Agent reports new version in next heartbeat

4. **Dashboard updates:**
   - Shows "v1.0.1" in Version column
   - Update badge disappears

## 📋 Manual Update Instructions

For end users:

```powershell
# 1. Download new version
Invoke-WebRequest -Uri "https://github.com/r-wa/adno/releases/download/agent-v1.0.1/adno-agent-windows-x64.exe" -OutFile "adno-agent-new.exe"

# 2. Verify checksum
$hash = (Get-FileHash adno-agent-new.exe -Algorithm SHA256).Hash
Write-Host "Checksum: $hash"

# 3. Stop current agent (Ctrl+C or kill process)

# 4. Replace binary
Move-Item -Force adno-agent-new.exe adno-agent-windows-x64.exe

# 5. Restart agent
.\adno-agent-windows-x64.exe
```

## 🔧 Configuration

**Changing Recommended Version:**
```sql
-- Unmark old version
UPDATE agent_version_rollouts SET is_recommended = FALSE;

-- Mark new version as recommended
UPDATE agent_version_rollouts
SET is_recommended = TRUE, rollout_percentage = 100
WHERE version_id = (SELECT id FROM agent_versions WHERE version = '1.0.1');
```

**Marking as Required:**
```sql
UPDATE agent_version_rollouts
SET is_required = TRUE
WHERE version_id = (SELECT id FROM agent_versions WHERE version = '1.0.1');
```

Agents log required updates with WARN severity.

## 🚀 Future Enhancements

If needed later:
- **Linux/macOS builds**: Add to GitHub Actions matrix
- **Docker images**: Build and push to container registry
- **Package managers**: Chocolatey, Homebrew, Scoop
- **Auto-update**: Implement self-replace mechanism (complex on Windows)
- **Admin UI**: Rollout percentage sliders, version history table
- **Notifications**: Email admins when agents fall behind

## 📁 Key Files

### Backend
- `src/lib/db/queries/agent-versions.ts` - Version queries
- `src/app/api/agent/config/route.ts` - Returns version to agent
- `src/app/api/agent/signal/route.ts` - Tracks agent version
- `src/lib/services/agent-management.service.ts` - Dashboard data

### Agent
- `agent/src/version/VersionChecker.ts` - Update checking
- `agent/src/runtime/AgentRuntime.ts` - Integration
- `agent/src/api/BackendApiClient.ts` - API types

### UI
- `src/app/(app)/settings/agents/AgentDashboard.tsx` - Version display
- `src/app/(app)/settings/agents/AddAgentDialog.tsx` - Installation links

### Infrastructure
- `.github/workflows/release-agent.yml` - CI/CD
- `supabase/migrations/20251121000000_agent_version_tracking.sql` - Schema

## ✨ Benefits

1. **Visibility**: Admins see agent versions at a glance
2. **Control**: Phased rollouts reduce risk
3. **Automation**: Agents check for updates automatically
4. **Transparency**: Clear logs when updates available
5. **Safety**: Checksum verification prevents corruption
6. **Flexibility**: Supports required vs optional updates
7. **Simplicity**: Manual updates avoid complex self-replace logic

## 🎓 Design Decisions

**Why manual updates?**
- Simpler and more reliable
- Avoids Windows file locking issues
- Gives admins full control
- Standard practice (GitHub runners, Kubernetes nodes)

**Why deterministic cohorts?**
- No database writes needed
- Same agent always in same cohort
- Even distribution guaranteed by hashing

**Why version in heartbeat?**
- Passive reporting, no extra API calls
- Eventual consistency (60s max delay)
- Works with existing signal infrastructure

**Why GitHub releases?**
- Free CDN
- Built-in checksums
- Version history
- Standard developer workflow
