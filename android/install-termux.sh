#!/data/data/com.termux/files/usr/bin/bash
# Claude Code - Local AI Termux Installation Script
# Run this script in Termux to set up the complete environment

set -e

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   Claude Code - Local AI (Termux Setup)                 ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if running in Termux
if [ ! -d "/data/data/com.termux" ]; then
    echo -e "${RED}Error: This script must be run in Termux!${NC}"
    exit 1
fi

echo -e "${BLUE}[Step 1/6] Updating packages...${NC}"
pkg update -y
pkg upgrade -y
echo ""

echo -e "${BLUE}[Step 2/6] Installing dependencies...${NC}"
pkg install -y \
    bun \
    git \
    ollama \
    curl \
    wget \
    nano \
    openssh \
    proot \
    proot-distro
echo -e "${GREEN}✓ Dependencies installed${NC}"
echo ""

echo -e "${BLUE}[Step 3/6] Setting up storage access...${NC}"
if [ ! -d "/storage" ]; then
    termux-setup-storage || true
fi
echo -e "${GREEN}✓ Storage setup complete${NC}"
echo ""

echo -e "${BLUE}[Step 4/6] Configuring Ollama...${NC}"

# Create Ollama service script
mkdir -p ~/.termux/boot/
cat > ~/.termux/boot/start-ollama.sh << 'EOF'
#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock
nohup ollama serve > /dev/null 2>&1 &
EOF
chmod +x ~/.termux/boot/start-ollama.sh

# Start Ollama now
echo "Starting Ollama service..."
nohup ollama serve > /dev/null 2>&1 &
sleep 3

# Check if Ollama is running
if curl -s http://localhost:11434/api/tags > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Ollama is running${NC}"
else
    echo -e "${YELLOW}Warning: Ollama may not be running yet${NC}"
    echo "Start it manually with: ollama serve &"
fi
echo ""

echo -e "${BLUE}[Step 5/6] Setting up Claude Code...${NC}"

CLAUDE_DIR="$HOME/claude-code-local"
if [ -d "$CLAUDE_DIR" ]; then
    echo "Directory already exists, updating..."
    cd "$CLAUDE_DIR"
    git pull || true
else
    echo "Cloning repository..."
    # In a real scenario, this would be the actual repo URL
    echo "Please copy the project files to $CLAUDE_DIR"
    mkdir -p "$CLAUDE_DIR"
fi

cd "$CLAUDE_DIR"

# Install dependencies if package.json exists
if [ -f "package.json" ]; then
    echo "Installing npm dependencies..."
    bun install
fi

echo -e "${GREEN}✓ Claude Code setup complete${NC}"
echo ""

echo -e "${BLUE}[Step 6/6] Creating launcher scripts...${NC}"

# Create CLI launcher
cat > ~/claude-code << 'EOF'
#!/data/data/com.termux/files/usr/bin/bash
cd ~/claude-code-local
exec bun run android "$@"
EOF
chmod +x ~/claude-code

# Create GUI launcher
cat > ~/claude-code-gui << 'EOF'
#!/data/data/com.termux/files/usr/bin/bash
cd ~/claude-code-local
exec bun run gui "$@"
EOF
chmod +x ~/claude-code-gui

# Add to PATH
if ! grep -q 'export PATH="$HOME:$PATH"' ~/.bashrc 2>/dev/null; then
    echo 'export PATH="$HOME:$PATH"' >> ~/.bashrc
fi

echo -e "${GREEN}✓ Launcher scripts created${NC}"
echo ""

echo "╔══════════════════════════════════════════════════════════╗"
echo "║                   Setup Complete!                        ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}To get started:${NC}"
echo ""
echo "  1. Download an AI model:"
echo "     ollama pull llama3.2"
echo ""
echo "  2. Start Claude Code (terminal mode):"
echo "     claude-code"
echo ""
echo "  3. Or start GUI mode:"
echo "     claude-code-gui"
echo "     Then open http://localhost:3000 in your browser"
echo ""
echo "  4. Inside Claude Code, switch to local AI:"
echo "     /ollama use"
echo "     /model llama3.2"
echo ""
echo -e "${YELLOW}Tips:${NC}"
echo "  - Run 'ollama list' to see installed models"
echo "  - Run 'ollama ps' to see running models"
echo "  - Run 'ollama help' for more commands"
echo ""
echo -e "${BLUE}Recommended models for mobile:${NC}"
echo "  - llama3.2:1b  (~1GB)  - Fast, good for simple tasks"
echo "  - phi3         (~2GB)  - Good balance of speed/quality"
echo "  - gemma2:2b    (~2GB)  - Google's lightweight model"
echo ""
