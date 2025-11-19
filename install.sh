#!/bin/bash
# adno agent installer for Linux/Mac

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
API_KEY=""
API_URL="https://app.adno.dev"
INSTALL_DIR="/opt/adno-agent"
VERSION="latest"

# Parse arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --api-key)
      API_KEY="$2"
      shift 2
      ;;
    --api-url)
      API_URL="$2"
      shift 2
      ;;
    --install-dir)
      INSTALL_DIR="$2"
      shift 2
      ;;
    --version)
      VERSION="$2"
      shift 2
      ;;
    -h|--help)
      echo "Usage: $0 --api-key <key> [options]"
      echo ""
      echo "Options:"
      echo "  --api-key <key>      API key for agent authentication (required)"
      echo "  --api-url <url>      Backend API URL (default: https://app.adno.dev)"
      echo "  --install-dir <dir>  Installation directory (default: /opt/adno-agent)"
      echo "  --version <ver>      Agent version to install (default: latest)"
      echo "  -h, --help           Show this help message"
      exit 0
      ;;
    *)
      echo -e "${RED}Error: Unknown option: $1${NC}"
      exit 1
      ;;
  esac
done

# Validate API key
if [ -z "$API_KEY" ]; then
  echo -e "${RED}Error: --api-key is required${NC}"
  echo "Run with --help for usage information"
  exit 1
fi

if [[ ! "$API_KEY" =~ ^agnt_ ]]; then
  echo -e "${RED}Error: Invalid API key format (must start with 'agnt_')${NC}"
  exit 1
fi

# Detect platform
OS=$(uname -s | tr '[:upper:]' '[:lower:]')
ARCH=$(uname -m)

case "$ARCH" in
  x86_64) ARCH="amd64" ;;
  aarch64|arm64) ARCH="arm64" ;;
  armv7l) ARCH="arm" ;;
  *)
    echo -e "${RED}Error: Unsupported architecture: $ARCH${NC}"
    exit 1
    ;;
esac

BINARY_NAME="adno-agent-${OS}-${ARCH}"
if [ "$OS" = "darwin" ]; then
  BINARY_NAME="adno-agent-darwin-${ARCH}"
fi

echo -e "${GREEN}Installing adno agent...${NC}"
echo "Platform: ${OS}-${ARCH}"
echo "Version: ${VERSION}"
echo "Install directory: ${INSTALL_DIR}"

# Download binary
DOWNLOAD_URL="https://github.com/adno/agent/releases/${VERSION}/download/${BINARY_NAME}"
if [ "$VERSION" = "latest" ]; then
  DOWNLOAD_URL="https://github.com/adno/agent/releases/latest/download/${BINARY_NAME}"
fi

echo -e "${YELLOW}Downloading agent binary...${NC}"
sudo mkdir -p "$INSTALL_DIR"
sudo curl -fsSL "$DOWNLOAD_URL" -o "$INSTALL_DIR/adno-agent" || {
  echo -e "${RED}Error: Failed to download agent binary${NC}"
  echo "URL: $DOWNLOAD_URL"
  exit 1
}
sudo chmod +x "$INSTALL_DIR/adno-agent"

# Create environment file
ENV_FILE="$INSTALL_DIR/.env"
sudo tee "$ENV_FILE" > /dev/null <<EOF
# adno Agent Configuration
ADNO_API_KEY=$API_KEY
ADNO_API_URL=$API_URL

# Azure DevOps Configuration (optional - can be configured in backend)
# ADO_ORGANIZATION=
# ADO_PROJECT=
# ADO_PAT_TOKEN=

# Azure OpenAI Configuration (optional - can be configured in backend)
# AZURE_OPENAI_ENDPOINT=
# AZURE_OPENAI_API_KEY=
# AZURE_OPENAI_DEPLOYMENT=gpt-4

# Agent Settings
POLL_INTERVAL_MS=30000
HEARTBEAT_INTERVAL_MS=60000
MAX_CONCURRENT_TASKS=3
LOG_LEVEL=info
EOF

echo -e "${YELLOW}Created configuration file: $ENV_FILE${NC}"

# Create systemd service (Linux only)
if command -v systemctl &> /dev/null; then
  echo -e "${YELLOW}Creating systemd service...${NC}"
  sudo tee /etc/systemd/system/adno-agent.service > /dev/null <<EOF
[Unit]
Description=adno Agent
Documentation=https://adno.dev/docs/agent
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=root
EnvironmentFile=$ENV_FILE
WorkingDirectory=$INSTALL_DIR
ExecStart=$INSTALL_DIR/adno-agent
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

# Security settings
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF

  sudo systemctl daemon-reload
  sudo systemctl enable adno-agent
  sudo systemctl start adno-agent

  echo -e "${GREEN}✓ adno agent installed and started${NC}"
  echo ""
  echo "Status: sudo systemctl status adno-agent"
  echo "Logs:   sudo journalctl -u adno-agent -f"
  echo "Stop:   sudo systemctl stop adno-agent"
  echo "Start:  sudo systemctl start adno-agent"
else
  # Fallback: Run in background (macOS or non-systemd Linux)
  echo -e "${YELLOW}systemd not detected, running agent in background...${NC}"

  # Create launchd plist for macOS
  if [ "$OS" = "darwin" ]; then
    PLIST_FILE="$HOME/Library/LaunchAgents/dev.adno.agent.plist"
    mkdir -p "$HOME/Library/LaunchAgents"

    cat > "$PLIST_FILE" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>dev.adno.agent</string>
    <key>ProgramArguments</key>
    <array>
        <string>$INSTALL_DIR/adno-agent</string>
    </array>
    <key>EnvironmentVariables</key>
    <dict>
        <key>ADNO_API_KEY</key>
        <string>$API_KEY</string>
        <key>ADNO_API_URL</key>
        <string>$API_URL</string>
    </dict>
    <key>WorkingDirectory</key>
    <string>$INSTALL_DIR</string>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardErrorPath</key>
    <string>$INSTALL_DIR/adno-agent.log</string>
    <key>StandardOutPath</key>
    <string>$INSTALL_DIR/adno-agent.log</string>
</dict>
</plist>
EOF

    launchctl load "$PLIST_FILE"
    echo -e "${GREEN}✓ adno agent installed and started${NC}"
    echo ""
    echo "Status: launchctl list | grep adno"
    echo "Logs:   tail -f $INSTALL_DIR/adno-agent.log"
    echo "Stop:   launchctl unload $PLIST_FILE"
  else
    # Simple background process
    cd "$INSTALL_DIR"
    source "$ENV_FILE"
    nohup "$INSTALL_DIR/adno-agent" > "$INSTALL_DIR/adno-agent.log" 2>&1 &
    echo $! > "$INSTALL_DIR/adno-agent.pid"
    echo -e "${GREEN}✓ adno agent started (PID: $(cat $INSTALL_DIR/adno-agent.pid))${NC}"
    echo ""
    echo "Logs: tail -f $INSTALL_DIR/adno-agent.log"
    echo "Stop: kill \$(cat $INSTALL_DIR/adno-agent.pid)"
  fi
fi

echo ""
echo -e "${GREEN}Installation complete!${NC}"
echo ""
echo "Next steps:"
echo "1. Configure Azure DevOps credentials in: $ENV_FILE"
echo "   - Set ADO_ORGANIZATION, ADO_PROJECT, ADO_PAT_TOKEN"
echo "2. Configure Azure OpenAI credentials in: $ENV_FILE"
echo "   - Set AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_KEY"
echo "3. Restart the agent to apply changes"