# Storyloop Agent

Background processing agent for [Storyloop](https://github.com/storyloopdev/storyloop) workspace automation.

## Overview

The Storyloop agent is a Windows service that runs in the background to process tasks for your Storyloop workspace. It handles:

- **FETCHER**: Synchronizes work item metadata from Azure DevOps
- **SUGGESTION**: Generates AI-powered improvement suggestions for unclear work items
- **APPLY**: Evaluates voting consensus to apply approved suggestions
- **LOGGER**: Transfers agent logs to the server for centralized viewing
- **MAINTAIN**: Cleans up old log files based on retention policy

## Installation

### Prerequisites

- Windows 10/11 or Windows Server 2016+
- Administrator privileges
- Active Storyloop workspace account

### Quick Install (Recommended)

Download and run the installation script:

```powershell
# Download installer
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/storyloopdev/storyloop-agent/main/install.ps1" -OutFile "install.ps1"

# Run with your API key (will prompt for admin privileges)
.\install.ps1 -ApiKey "agnt_your-key-here"
```

**Optional parameters:**
- `-ApiUrl` - Storyloop server URL (required if not set in .env file)
- `-Version` - Specific version to install (default: `latest`)
- `-InstallDir` - Custom installation directory (default: `C:\Program Files\Storyloop Agent`)

The installer will:
- Download the agent binary with checksum verification
- Configure environment variables
- Install as a Windows service with auto-restart on failure
- Start the agent automatically

### Web UI Install

1. **Get your API key** from the Storyloop web app at `/settings/agents`
2. **Copy the installation command** provided in the UI
3. **Paste and run** in PowerShell (will prompt for admin privileges automatically)

### Manual Installation

1. **Download the binary**:
   ```powershell
   Invoke-WebRequest -Uri "https://github.com/storyloopdev/storyloop-agent/releases/latest/download/storyloop-agent-windows-x64.exe" -OutFile "storyloop-agent.exe"
   ```

2. **Verify checksum** (optional but recommended):
   ```powershell
   $hash = Get-FileHash -Path storyloop-agent.exe -Algorithm SHA256
   $expectedHash = (Invoke-WebRequest -Uri "https://github.com/storyloopdev/storyloop-agent/releases/latest/download/storyloop-agent-windows-x64.exe.sha256").Content
   if ($hash.Hash -eq $expectedHash) {
       Write-Host "Checksum verified!" -ForegroundColor Green
   } else {
       Write-Host "Checksum mismatch! Do not run this binary." -ForegroundColor Red
   }
   ```

3. **Configure environment variables**:
   ```powershell
   [Environment]::SetEnvironmentVariable('STORYLOOP_API_KEY', 'your-api-key-here', 'Machine')
   [Environment]::SetEnvironmentVariable('STORYLOOP_API_URL', 'https://app.storyloop.dev', 'Machine')
   ```

4. **Install as Windows service**:
   ```powershell
   sc.exe create StoryloopAgent binPath="`"$PWD\storyloop-agent.exe`"" DisplayName="Storyloop Agent" start=auto
   Start-Service StoryloopAgent
   ```

## Configuration

The agent is configured via environment variables:

### Required

- `STORYLOOP_API_KEY`: Your agent API key from the Storyloop web app
- `STORYLOOP_API_URL`: URL of your Storyloop instance (e.g., `https://app.storyloop.dev`)

### Optional

- `POLL_INTERVAL_MS`: How often to check for new tasks (default: 30000 = 30 seconds)
- `HEARTBEAT_INTERVAL_MS`: How often to send heartbeat signal (default: 60000 = 60 seconds)
- `MAX_CONCURRENT_TASKS`: Maximum tasks to process in parallel (default: 3)
- `LOG_LEVEL`: Logging level - `debug`, `info`, `warn`, `error` (default: `info`)

## Service Management

### View status
```powershell
Get-Service -Name StoryloopAgent
```

### Start service
```powershell
Start-Service -Name StoryloopAgent
```

### Stop service
```powershell
Stop-Service -Name StoryloopAgent
```

### Restart service
```powershell
Restart-Service -Name StoryloopAgent
```

### View logs
```powershell
Get-EventLog -LogName Application -Source StoryloopAgent -Newest 50
```

### Uninstall
```powershell
Stop-Service -Name StoryloopAgent
sc.exe delete StoryloopAgent
[Environment]::SetEnvironmentVariable('STORYLOOP_API_KEY', $null, 'Machine')
[Environment]::SetEnvironmentVariable('STORYLOOP_API_URL', $null, 'Machine')
```

## Development

### Prerequisites

- Node.js 20+
- npm or pnpm

### Setup

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build TypeScript
npm run build

# Run compiled version
npm start

# Type check
npm run type-check
```

### Building Binary

```bash
# Build TypeScript first
npm run build

# Package as Windows executable
npm run package

# Output: storyloop-agent-windows-x64.exe
```

### Project Structure

```
storyloop-agent/
├── src/
│   ├── index.ts                 # Entry point
│   ├── config.ts                # Configuration loader
│   ├── api/
│   │   └── BackendApiClient.ts  # API client for Storyloop backend
│   ├── runtime/
│   │   ├── AgentRuntime.ts      # Main agent runtime
│   │   └── TaskExecutor.ts      # Task execution engine
│   ├── services/
│   │   └── LogCollector.ts      # Collects logs for transfer
│   ├── tasks/
│   │   ├── FetcherHandler.ts    # FETCHER - Azure DevOps metadata sync
│   │   ├── SuggestionHandler.ts # SUGGESTION - AI-powered work item improvements
│   │   ├── ApplyHandler.ts      # APPLY - Consensus evaluation
│   │   ├── LoggerHandler.ts     # LOGGER - Log transfer to server
│   │   └── MaintainHandler.ts   # MAINTAIN - Log cleanup
│   ├── utils/
│   │   └── logger.ts            # Structured logging with Pino
│   └── version/
│       └── VersionChecker.ts    # Version checking
├── logs/
│   ├── app/                     # Application logs (Pino)
│   └── nssm/                    # Service logs (NSSM stdout/stderr)
├── .github/
│   └── workflows/
│       └── release.yml          # Automated releases
├── package.json
├── tsconfig.json
└── README.md
```

## Troubleshooting

### Agent won't start

1. **Check service status**: `Get-Service -Name StoryloopAgent`
2. **View error logs**: `Get-EventLog -LogName Application -Source StoryloopAgent -Newest 10`
3. **Verify environment variables**:
   ```powershell
   [Environment]::GetEnvironmentVariable('STORYLOOP_API_KEY', 'Machine')
   [Environment]::GetEnvironmentVariable('STORYLOOP_API_URL', 'Machine')
   ```

### Agent not processing tasks

1. **Check dashboard**: Visit `/settings/agents` in the Storyloop web app
2. **Verify API key**: Ensure it hasn't been rotated
3. **Check network**: Ensure agent can reach `STORYLOOP_API_URL`
4. **Restart service**: `Restart-Service -Name StoryloopAgent`

### High CPU/memory usage

1. **Reduce concurrency**: Lower `MAX_CONCURRENT_TASKS` environment variable
2. **Increase polling interval**: Raise `POLL_INTERVAL_MS` to reduce API calls
3. **Check task types**: Disable unnecessary task types in the web UI

## Security

- **API Key**: Never commit API keys to version control. They are stored in machine-level environment variables
- **HTTPS**: Always use HTTPS for `STORYLOOP_API_URL` in production
- **Permissions**: The service runs with the permissions of the installing user
- **Updates**: Keep the agent updated to receive security patches

## License

MIT

## Support

- **Issues**: https://github.com/storyloopdev/storyloop-agent/issues
- **Documentation**: https://github.com/storyloopdev/storyloop
- **Main Project**: https://github.com/storyloopdev/storyloop
