#!/usr/bin/env bash
# Build Claude Code APK - One-click build script
# Usage: ./scripts/build-apk.sh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$ROOT_DIR/android"

echo "============================================"
echo "  Claude Code APK Build"
echo "============================================"
echo ""

# Step 1: Package source code into tarball
echo "[1/3] Packaging source code..."
"$ROOT_DIR/scripts/bundle-js.sh"

# Step 2: Check environment
echo ""
echo "[2/3] Checking build environment..."

export ANDROID_HOME="${ANDROID_HOME:-/opt/android-sdk}"
export JAVA_HOME="${JAVA_HOME:-$(dirname $(dirname $(readlink -f $(which java))))}"

# Use JDK 17 if available
if [ -d "/root/.local/share/mise/installs/java/17.0.2" ]; then
    export JAVA_HOME="/root/.local/share/mise/installs/java/17.0.2"
fi

export PATH="$JAVA_HOME/bin:$PATH"

echo "Android SDK: $ANDROID_HOME"
echo "Java: $(java -version 2>&1 | head -1)"

# Step 3: Build APK
echo ""
echo "[3/3] Building APK..."

cd "$ANDROID_DIR"
gradle assembleRelease \
    --no-daemon \
    --no-configuration-cache \
    -x lint -x lintRelease -x lintAnalyzeRelease \
    2>&1

# Locate and copy APK
APK_PATH="$ANDROID_DIR/app/build/outputs/apk/release/app-release-unsigned.apk"
if [ -f "$APK_PATH" ]; then
    cp "$APK_PATH" "$ROOT_DIR/claude-code.apk"
    SIZE=$(wc -c < "$ROOT_DIR/claude-code.apk" | tr -d ' ')
    echo ""
    echo "============================================"
    echo "  Build Successful!"
    echo "============================================"
    echo "APK: $ROOT_DIR/claude-code.apk"
    echo "Size: $(( SIZE / 1024 / 1024 )) MB"
    echo ""
    echo "Install: adb install claude-code.apk"
    echo "Also install Termux: https://f-droid.org/packages/com.termux/"
else
    echo "ERROR: APK not found"
    exit 1
fi
