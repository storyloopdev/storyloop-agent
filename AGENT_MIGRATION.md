# Agent Migration Plan: adno → adno-agent

## Overview

Move the agent codebase from the private `r-wa/adno` repository to a new public `r-wa/adno-agent` repository to enable public binary downloads while keeping the main application private.

## Why?

- **Problem**: GitHub Releases for private repositories require authentication to download binaries
- **Solution**: Publish agent to separate public repository
- **Security**: Agent binary contains no secrets (API key from environment variables)

## Migration Steps

### 1. Create New Public Repository

```bash
# On GitHub: Create new public repository
Repository name: adno-agent
Description: Background processing agent for adno workspace automation
Public: ✓ Yes
Initialize: No (we'll push existing code)
```

### 2. Move Agent Code

**From `adno` (private):**
```
adno/
├── agent/
│   ├── src/
│   ├── package.json
│   ├── tsconfig.json
│   └── tsconfig.worker.json
```

**To `adno-agent` (public):**
```
adno-agent/
├── src/              # From adno/agent/src/
├── package.json      # From adno/agent/package.json
├── tsconfig.json     # From adno/agent/tsconfig.json
├── .github/
│   └── workflows/
│       └── release.yml    # NEW: Build and publish releases
├── README.md         # NEW: Installation and usage docs
└── LICENSE           # NEW: Choose appropriate license (MIT recommended)
```

### 3. Set Up GitHub Actions Release Workflow

Create `.github/workflows/release.yml` in `adno-agent`:

```yaml
name: Release

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    name: Build and Release
    runs-on: windows-latest

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install dependencies
        run: npm ci

      - name: Build agent
        run: npm run build

      - name: Package binary
        run: |
          npm install -g pkg
          pkg dist/index.js --targets node20-win-x64 --output adno-agent-windows-x64.exe

      - name: Generate checksums
        run: |
          $hash = Get-FileHash -Path adno-agent-windows-x64.exe -Algorithm SHA256
          $hash.Hash | Out-File -FilePath adno-agent-windows-x64.exe.sha256 -NoNewline

      - name: Create Release
        uses: softprops/action-gh-release@v1
        with:
          files: |
            adno-agent-windows-x64.exe
            adno-agent-windows-x64.exe.sha256
          body: |
            ## Installation

            Download and install using PowerShell:

            ```powershell
            # See installation instructions at https://github.com/r-wa/adno
            ```
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

### 4. Update Package.json

Ensure `adno-agent/package.json` has build scripts:

```json
{
  "name": "adno-agent",
  "version": "1.0.0",
  "description": "Background processing agent for adno",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc && tsc-alias",
    "dev": "tsx watch src/index.ts",
    "start": "node dist/index.js"
  },
  "repository": {
    "type": "git",
    "url": "https://github.com/r-wa/adno-agent"
  },
  "keywords": ["adno", "agent", "automation"],
  "author": "Your Name",
  "license": "MIT"
}
```

### 5. Create First Release

```bash
# In adno-agent directory
git init
git add .
git commit -m "Initial commit: Agent codebase from r-wa/adno"
git remote add origin https://github.com/r-wa/adno-agent.git
git push -u origin main

# Create and push first tag
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0
```

This will trigger the GitHub Actions workflow to build and publish the first release.

### 6. Update Main Application

**In `r-wa/adno` (private):**

1. ✅ **Already updated**: `src/app/(app)/settings/agents/install/page.tsx` now points to:
   ```typescript
   `https://github.com/r-wa/adno-agent/releases/download/v${version}/adno-agent-windows-x64.exe`
   ```

2. **Update database**: If you have version tracking in `agent_versions` table, update `binary_url` to point to new repo

3. **Delete agent directory**: Once migration is complete and tested:
   ```bash
   cd adno
   git rm -r agent/
   git commit -m "chore: move agent to separate public repository (r-wa/adno-agent)"
   git push
   ```

### 7. Update Documentation

**In `adno-agent/README.md`**:
- Installation instructions
- Configuration (environment variables)
- Development setup
- How to contribute

**In `adno/README.md`**:
- Update agent installation section to reference `adno-agent` repository
- Link to agent docs

## Verification Checklist

- [ ] Created `adno-agent` public repository
- [ ] Moved agent code to new repository
- [ ] Set up GitHub Actions release workflow
- [ ] Created first release (v1.0.0)
- [ ] Tested binary download (should work without authentication)
- [ ] Updated main app download URL
- [ ] Tested installation from web UI
- [ ] Updated documentation
- [ ] Deleted agent code from private repo

## Release URL Format

After migration, binary downloads will use this pattern:

```
https://github.com/r-wa/adno-agent/releases/download/v{version}/adno-agent-windows-x64.exe
```

This URL is **publicly accessible** even though the main `adno` repository remains private.

## Notes

- The agent contains no proprietary business logic - it's just a job processor
- API authentication happens via environment variable (`ADNO_API_KEY`)
- No secrets are compiled into the binary
- Public repository enables community contributions and transparency
