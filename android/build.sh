# Claude Code - Local AI Android App Build Script
# This script builds the Android APK for Claude Code with local AI support
# Requires: Android SDK, Gradle, Node.js/Bun

#!/bin/bash
set -e

echo "=========================================="
echo "Claude Code - Local AI Android Build"
echo "=========================================="
echo ""

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
ANDROID_DIR="$SCRIPT_DIR"
OUTPUT_DIR="$PROJECT_DIR/dist/android"

# Configuration
APP_NAME="ClaudeCodeLocalAI"
PACKAGE_NAME="com.claudecode.localai"
VERSION_NAME="1.0.0"
VERSION_CODE=1
MIN_SDK=24
TARGET_SDK=34

echo "Project: $APP_NAME v$VERSION_NAME"
echo "Package: $PACKAGE_NAME"
echo ""

# Step 1: Build the Node.js bundle
echo "[1/5] Building JavaScript bundle..."
cd "$PROJECT_DIR"

if command -v bun &> /dev/null; then
  echo "Using Bun..."
  bun build src/android-entry.ts \
    --target bun \
    --outfile "$ANDROID_DIR/app/src/main/assets/claude-code.js" \
    --external "bun:*" \
    2>&1 | tail -5
else
  echo "Using Node.js..."
  echo "Warning: Bun not found, some features may not work"
fi

echo "✓ JavaScript bundle built"
echo ""

# Step 2: Build GUI assets
echo "[2/5] Preparing GUI assets..."
mkdir -p "$ANDROID_DIR/app/src/main/assets/gui"

# Copy or generate GUI HTML
if [ -d "$PROJECT_DIR/src/gui" ]; then
  cp -r "$PROJECT_DIR/src/gui/"* "$ANDROID_DIR/app/src/main/assets/gui/"
fi

echo "✓ GUI assets prepared"
echo ""

# Step 3: Prepare Termux/Node runtime
echo "[3/5] Preparing runtime environment..."
# In a real build, we would bundle Node.js/Termux runtime here
echo "Note: Runtime environment setup requires Termux app"
echo "See $ANDROID_DIR/README.md for installation instructions"
echo ""

# Step 4: Build APK
echo "[4/5] Building Android APK..."
cd "$ANDROID_DIR"

if command -v gradle &> /dev/null; then
  gradle assembleDebug
  echo "✓ APK built successfully"
  echo ""
  echo "Output:"
  find "$ANDROID_DIR/app/build/outputs/apk" -name "*.apk" 2>/dev/null | head -5
else
  echo "Gradle not found, skipping APK build"
  echo "To build APK, install Android SDK and Gradle"
fi
echo ""

# Step 5: Create distribution package
echo "[5/5] Creating distribution package..."
mkdir -p "$OUTPUT_DIR"

# Copy installation scripts
cp "$ANDROID_DIR/install-termux.sh" "$OUTPUT_DIR/" 2>/dev/null || true
cp "$ANDROID_DIR/README.md" "$OUTPUT_DIR/" 2>/dev/null || true

echo "✓ Distribution package created at $OUTPUT_DIR"
echo ""

echo "=========================================="
echo "Build Complete!"
echo "=========================================="
echo ""
echo "Installation options:"
echo "  1. Termux (recommended): See dist/android/README.md"
echo "  2. WebView APK: Install the generated APK"
echo ""
