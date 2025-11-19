# adno Agent Deployment Guide

This guide covers deploying the adno background agent to enable workspace-specific task processing for Azure DevOps synchronization and AI-powered suggestions.

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Installation Methods](#installation-methods)
  - [Docker (Recommended)](#docker-recommended)
  - [Linux/Mac (Shell Script)](#linuxmac-shell-script)
  - [Windows (PowerShell)](#windows-powershell)
  - [Manual Installation](#manual-installation)
- [Configuration](#configuration)
- [Verification](#verification)
- [Troubleshooting](#troubleshooting)
- [Updating](#updating)
- [Uninstallation](#uninstallation)

## Overview

The adno agent is a background process that runs in your infrastructure and performs tasks for your workspace:

- **ADO Sync**: Synchronizes work items from Azure DevOps
- **Clarity Suggestions**: Generates AI-powered improvement suggestions
- **Consensus Evaluation**: Calculates voting consensus on suggestions

**Architecture**: The agent connects to the adno backend via HTTPS, polls for tasks, executes them locally, and reports results back. Your credentials (ADO PAT, Azure OpenAI keys) stay in your environment.

## Prerequisites

### Required

1. **adno Workspace**: Active workspace with admin access
2. **Agent API Key**: Generated from workspace settings (`/settings/agents`)
3. **Azure DevOps**:
   - Organization and project name
   - Personal Access Token (PAT) with "Work Items: Read" permission
4. **Azure OpenAI**:
   - Endpoint URL
   - API key
   - Deployment name (e.g., `gpt-4`)

### System Requirements

- **CPU**: 1 core minimum, 2 cores recommended
- **Memory**: 256 MB minimum, 512 MB recommended
- **Disk**: 100 MB for binary, 500 MB for logs
- **Network**: HTTPS outbound access to `app.adno.dev` and Azure services

## Quick Start

### 1. Generate API Key

1. Navigate to `/settings/agents` in your adno workspace
2. Click "Install Agent"
3. Copy the API key (starts with `agnt_`)
4. ⚠️ **Save it securely** - it will only be shown once

### 2. Choose Installation Method

Select based on your environment:

- **Docker** → Best for most use cases (Linux, Mac, Windows with Docker)
- **Shell Script** → Linux servers, macOS without Docker
- **PowerShell** → Windows servers without Docker
- **Manual** → Custom deployments, air-gapped environments

### 3. Configure Credentials

Set Azure DevOps and Azure OpenAI credentials via environment variables or configuration file.

### 4. Verify Connection

Check agent status in `/settings/agents` - should show "Online" within 60 seconds.

## Installation Methods

### Docker (Recommended)

**Advantages**: Isolated environment, easy updates, consistent across platforms

**Step 1: Create Environment File**

```bash
# Create .env file
cat > .env <<EOF
ADNO_API_KEY=agnt_your_api_key_here
ADNO_API_URL=https://app.adno.dev

ADO_ORGANIZATION=your-org
ADO_PROJECT=YourProject
ADO_PAT_TOKEN=your-ado-pat

AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_API_KEY=your-openai-key
AZURE_OPENAI_DEPLOYMENT=gpt-4
EOF
```

**Step 2: Run with Docker Compose**

```bash
# Download docker-compose.yml
curl -O https://raw.githubusercontent.com/adno/agent/main/docker-compose.yml

# Start agent
docker-compose up -d

# Check status
docker-compose ps
docker-compose logs -f adno-agent
```

**Step 3: Verify Health**

```bash
curl http://localhost:3001/health
```

### Linux/Mac (Shell Script)

**Advantages**: Native binary, systemd/launchd integration, faster startup

**Installation:**

```bash
# One-line installer
curl -fsSL https://adno.dev/install.sh | sudo bash -s -- --api-key agnt_your_key_here

# Or download and run manually
curl -fsSL https://adno.dev/install.sh -o install.sh
chmod +x install.sh
sudo ./install.sh --api-key agnt_your_key_here --api-url https://app.adno.dev
```

**Configure Credentials:**

```bash
# Edit environment file
sudo nano /opt/adno-agent/.env

# Add credentials:
ADO_ORGANIZATION=your-org
ADO_PROJECT=YourProject
ADO_PAT_TOKEN=your-ado-pat

AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_API_KEY=your-openai-key
```

**Restart Agent:**

```bash
# Linux (systemd)
sudo systemctl restart adno-agent
sudo systemctl status adno-agent
sudo journalctl -u adno-agent -f

# macOS (launchd)
launchctl unload ~/Library/LaunchAgents/dev.adno.agent.plist
launchctl load ~/Library/LaunchAgents/dev.adno.agent.plist
tail -f /opt/adno-agent/adno-agent.log
```

### Windows (PowerShell)

**Advantages**: Native binary, Windows Service integration

**Installation:**

```powershell
# Run as Administrator
Set-ExecutionPolicy Bypass -Scope Process -Force
iwr https://adno.dev/install.ps1 -useb | iex -ApiKey agnt_your_key_here

# Or download and run manually
Invoke-WebRequest -Uri https://adno.dev/install.ps1 -OutFile install.ps1
.\install.ps1 -ApiKey agnt_your_key_here -ApiUrl https://app.adno.dev
```

**Configure Credentials:**

```powershell
# Set environment variables (requires admin)
[Environment]::SetEnvironmentVariable('ADO_ORGANIZATION', 'your-org', 'Machine')
[Environment]::SetEnvironmentVariable('ADO_PROJECT', 'YourProject', 'Machine')
[Environment]::SetEnvironmentVariable('ADO_PAT_TOKEN', 'your-ado-pat', 'Machine')

[Environment]::SetEnvironmentVariable('AZURE_OPENAI_ENDPOINT', 'https://your-resource.openai.azure.com/', 'Machine')
[Environment]::SetEnvironmentVariable('AZURE_OPENAI_API_KEY', 'your-openai-key', 'Machine')
[Environment]::SetEnvironmentVariable('AZURE_OPENAI_DEPLOYMENT', 'gpt-4', 'Machine')
```

**Restart Service:**

```powershell
Restart-Service -Name AdnoAgent
Get-Service -Name AdnoAgent
Get-EventLog -LogName Application -Source AdnoAgent -Newest 50
```

### Manual Installation

**Step 1: Download Binary**

```bash
# Linux AMD64
curl -L https://github.com/adno/agent/releases/latest/download/adno-agent-linux-amd64 -o adno-agent
chmod +x adno-agent

# Linux ARM64
curl -L https://github.com/adno/agent/releases/latest/download/adno-agent-linux-arm64 -o adno-agent
chmod +x adno-agent

# macOS AMD64 (Intel)
curl -L https://github.com/adno/agent/releases/latest/download/adno-agent-darwin-amd64 -o adno-agent
chmod +x adno-agent

# macOS ARM64 (Apple Silicon)
curl -L https://github.com/adno/agent/releases/latest/download/adno-agent-darwin-arm64 -o adno-agent
chmod +x adno-agent

# Windows AMD64
Invoke-WebRequest -Uri https://github.com/adno/agent/releases/latest/download/adno-agent-windows-amd64.exe -OutFile adno-agent.exe
```

**Step 2: Configure**

Create `.env` file or export environment variables:

```bash
export ADNO_API_KEY=agnt_your_key_here
export ADNO_API_URL=https://app.adno.dev
export ADO_ORGANIZATION=your-org
export ADO_PROJECT=YourProject
export ADO_PAT_TOKEN=your-ado-pat
export AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
export AZURE_OPENAI_API_KEY=your-openai-key
export AZURE_OPENAI_DEPLOYMENT=gpt-4
```

**Step 3: Run**

```bash
./adno-agent
```

## Configuration

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `ADNO_API_KEY` | ✅ | - | Agent API key from workspace settings |
| `ADNO_API_URL` | No | `https://app.adno.dev` | Backend API URL |
| `ADO_ORGANIZATION` | ✅ | - | Azure DevOps organization name |
| `ADO_PROJECT` | ✅ | - | Azure DevOps project name |
| `ADO_PAT_TOKEN` | ✅ | - | Azure DevOps Personal Access Token |
| `AZURE_OPENAI_ENDPOINT` | ✅ | - | Azure OpenAI resource endpoint |
| `AZURE_OPENAI_API_KEY` | ✅ | - | Azure OpenAI API key |
| `AZURE_OPENAI_DEPLOYMENT` | No | `gpt-4` | Deployment/model name |
| `AZURE_OPENAI_API_VERSION` | No | `2024-02-15-preview` | API version |
| `POLL_INTERVAL_MS` | No | `30000` | Task poll interval (5000-300000) |
| `HEARTBEAT_INTERVAL_MS` | No | `60000` | Heartbeat interval (10000-600000) |
| `MAX_CONCURRENT_TASKS` | No | `3` | Max parallel tasks (1-10) |
| `LOG_LEVEL` | No | `info` | Logging level (debug/info/warn/error) |
| `LOG_FORMAT` | No | `json` | Log format (json/text) |
| `HEALTH_PORT` | No | `3001` | Health check server port |

### Dynamic Configuration

The agent polls the backend every 30 seconds for configuration updates. Changes made in `/settings/agents` apply automatically without restart:

- Enabled task types
- Polling intervals
- Max concurrent tasks
- Rate limits

**Note**: Credential changes (ADO, OpenAI) require agent restart.

## Verification

### Check Agent Status

**Via Admin UI:**
1. Navigate to `/settings/agents`
2. Status should show "Online" (green)
3. Last heartbeat should be <2 minutes ago

**Via Health Endpoint:**
```bash
curl http://localhost:3001/health
```

**Expected Response:**
```json
{
  "status": "healthy",
  "workspaceId": "abc-123",
  "workspaceName": "My Workspace",
  "activeTasks": 0,
  "maxConcurrentTasks": 3,
  "uptime": 3600.5,
  "timestamp": "2025-11-19T12:00:00.000Z"
}
```

### Check Logs

**Docker:**
```bash
docker-compose logs -f adno-agent
```

**Linux (systemd):**
```bash
sudo journalctl -u adno-agent -f
```

**macOS:**
```bash
tail -f /opt/adno-agent/adno-agent.log
```

**Windows:**
```powershell
Get-EventLog -LogName Application -Source AdnoAgent -Newest 50
```

### Test Task Execution

1. Trigger manual ADO sync from `/settings/agents`
2. Watch logs for task execution
3. Verify candidates appear in `/review`

## Troubleshooting

### Agent Shows "Offline"

**Symptoms**: Status badge is red/offline in admin UI

**Causes & Solutions**:

1. **Agent not running**
   ```bash
   # Linux
   sudo systemctl status adno-agent
   sudo systemctl start adno-agent

   # Docker
   docker-compose ps
   docker-compose up -d
   ```

2. **Network connectivity issues**
   ```bash
   # Test backend reachability
   curl https://app.adno.dev/api/agent/auth \
     -H "Authorization: Bearer agnt_your_key" \
     -X POST
   ```

3. **Invalid API key**
   - Verify key in `.env` or environment variables
   - Regenerate key from `/settings/agents` if needed

### Tasks Not Processing

**Symptoms**: Pending tasks not being picked up

**Causes & Solutions**:

1. **Agent disabled**
   - Check `/settings/agents` → Ensure agent is enabled
   - Click "Enable" if needed

2. **Task type not enabled**
   - Check Configuration tab → Verify task types are checked
   - Enable required task types (ADO_SYNC, CLARITY_SUGGESTION, etc.)

3. **Concurrency limit reached**
   - Check logs for active task count
   - Increase `MAX_CONCURRENT_TASKS` if needed

### ADO Sync Failing

**Symptoms**: ADO_SYNC tasks fail with errors

**Common Errors**:

1. **"ADO configuration is incomplete"**
   - Verify `ADO_ORGANIZATION`, `ADO_PROJECT`, `ADO_PAT_TOKEN` are set
   - Check environment variable spelling

2. **"401 Unauthorized"**
   - PAT token is invalid or expired
   - Generate new PAT with "Work Items: Read" permission

3. **"404 Not Found"**
   - Organization or project name is incorrect
   - Verify exact spelling (case-sensitive)

### Clarity Suggestions Failing

**Symptoms**: CLARITY_SUGGESTION tasks fail

**Common Errors**:

1. **"Azure OpenAI configuration is incomplete"**
   - Verify `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT` are set

2. **"401 Unauthorized"**
   - OpenAI API key is invalid
   - Regenerate key from Azure Portal

3. **"404 Deployment not found"**
   - Deployment name is incorrect
   - Check Azure Portal for exact deployment name

### High CPU/Memory Usage

**Symptoms**: Agent consuming excessive resources

**Solutions**:

1. **Reduce concurrency**
   ```bash
   # Set MAX_CONCURRENT_TASKS=1 for single-task processing
   export MAX_CONCURRENT_TASKS=1
   ```

2. **Increase poll interval**
   ```bash
   # Poll less frequently
   export POLL_INTERVAL_MS=60000  # 60 seconds
   ```

3. **Resource limits (Docker)**
   ```yaml
   # In docker-compose.yml
   deploy:
     resources:
       limits:
         cpus: '0.5'
         memory: 256M
   ```

## Updating

### Docker

```bash
# Pull latest image
docker-compose pull

# Restart with new image
docker-compose up -d

# Verify version
docker-compose exec adno-agent node -e "console.log(require('./package.json').version)"
```

### Linux/Mac

```bash
# Re-run installer with --version flag
curl -fsSL https://adno.dev/install.sh | sudo bash -s -- \
  --api-key agnt_your_key \
  --version v1.1.0

# Or download manually
sudo curl -L https://github.com/adno/agent/releases/download/v1.1.0/adno-agent-linux-amd64 \
  -o /opt/adno-agent/adno-agent
sudo chmod +x /opt/adno-agent/adno-agent
sudo systemctl restart adno-agent
```

### Windows

```powershell
# Re-run installer
iwr https://adno.dev/install.ps1 -useb | iex -ApiKey agnt_your_key -Version v1.1.0

# Or download manually
Invoke-WebRequest -Uri https://github.com/adno/agent/releases/download/v1.1.0/adno-agent-windows-amd64.exe `
  -OutFile "C:\Program Files\Adno Agent\adno-agent.exe"
Restart-Service -Name AdnoAgent
```

## Uninstallation

### Docker

```bash
# Stop and remove container
docker-compose down

# Remove image
docker rmi ghcr.io/adno/agent:latest

# Remove configuration
rm .env docker-compose.yml
```

### Linux

```bash
# Stop and disable service
sudo systemctl stop adno-agent
sudo systemctl disable adno-agent

# Remove service file
sudo rm /etc/systemd/system/adno-agent.service
sudo systemctl daemon-reload

# Remove binary and config
sudo rm -rf /opt/adno-agent
```

### macOS

```bash
# Unload service
launchctl unload ~/Library/LaunchAgents/dev.adno.agent.plist

# Remove files
rm ~/Library/LaunchAgents/dev.adno.agent.plist
sudo rm -rf /opt/adno-agent
```

### Windows

```powershell
# Stop and remove service
Stop-Service -Name AdnoAgent
sc.exe delete AdnoAgent

# Remove binary and config
Remove-Item -Path "C:\Program Files\Adno Agent" -Recurse -Force

# Remove environment variables
[Environment]::SetEnvironmentVariable('ADNO_API_KEY', $null, 'Machine')
[Environment]::SetEnvironmentVariable('ADO_PAT_TOKEN', $null, 'Machine')
[Environment]::SetEnvironmentVariable('AZURE_OPENAI_API_KEY', $null, 'Machine')
```

## Support

- **Documentation**: [https://adno.dev/docs](https://adno.dev/docs)
- **GitHub Issues**: [https://github.com/adno/agent/issues](https://github.com/adno/agent/issues)
- **Community**: [https://discord.gg/adno](https://discord.gg/adno)

## Security

- **API Keys**: Treat as passwords - never commit to version control
- **PAT Tokens**: Use minimum required permissions (Work Items: Read)
- **Network**: Agent requires outbound HTTPS only (no inbound ports except health check)
- **Updates**: Subscribe to [security advisories](https://github.com/adno/agent/security/advisories)