#!/data/data/com.termux/files/usr/bin/bash
# Claude Code Android Bootstrap Script
set -e

CLAUDE_DIR="$HOME/.claude-code"
SRC_DIR="$CLAUDE_DIR/src"
TARBALL="$CLAUDE_DIR/claude-code-src.tar.gz"

# Create directories
mkdir -p "$CLAUDE_DIR/projects" "$CLAUDE_DIR/sessions" "$CLAUDE_DIR/cache"

# Check if Bun is installed
if ! command -v bun &> /dev/null; then
    echo "Installing Bun runtime..."
    curl -fsSL https://bun.sh/install | bash
    export BUN_INSTALL="$HOME/.bun"
    export PATH="$BUN_INSTALL/bin:$PATH"
fi

# Extract source if not already done
if [ ! -f "$SRC_DIR/android-entry.ts" ] || [ "$CLAUDE_DIR/.needs-extract" = "1" ]; then
    echo "Extracting source code..."
    rm -rf "$SRC_DIR"
    tar xzf "$TARBALL" -C "$CLAUDE_DIR"
    touch "$CLAUDE_DIR/.needs-extract"
    rm -f "$CLAUDE_DIR/.needs-extract"
fi

cd "$CLAUDE_DIR"

# Install dependencies if needed
if [ ! -d "node_modules" ] || [ "$CLAUDE_DIR/.needs-install" = "1" ]; then
    echo "Installing dependencies (this may take a few minutes)..."
    bun install --no-save 2>/dev/null || npm install --production 2>/dev/null || true
    rm -f "$CLAUDE_DIR/.needs-install"
fi

# Set Android environment
export CLAUDE_CODE_DIR="$CLAUDE_DIR"
export CLAUDE_CODE_PROJECTS_DIR="$CLAUDE_DIR/projects"
export CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1
export HOME="$CLAUDE_DIR"
export XDG_CONFIG_HOME="$CLAUDE_DIR/.config"
export XDG_DATA_HOME="$CLAUDE_DIR/.local/share"
export XDG_CACHE_HOME="$CLAUDE_DIR/.cache"

# Run the app
echo "Starting Claude Code..."
exec bun run "$SRC_DIR/android-entry.ts" "$@"
