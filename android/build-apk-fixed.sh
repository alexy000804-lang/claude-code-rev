#!/bin/bash
# Build APK using Android SDK command-line tools directly
set -e

ANDROID_SDK=/usr/lib/android-sdk
BUILD_TOOLS=$ANDROID_SDK/build-tools/34.0.0
PLATFORM=$ANDROID_SDK/platforms/android-23
PROJECT_DIR=/workspace/android
APP_DIR=$PROJECT_DIR/app
SRC_DIR=$APP_DIR/src/main
BUILD_DIR=$APP_DIR/build
INTERMEDIATES=$BUILD_DIR/intermediates
OUTPUT_DIR=$BUILD_DIR/outputs

# Clean and create build directories
rm -rf $BUILD_DIR
mkdir -p $INTERMEDIATES/classes
mkdir -p $INTERMEDIATES/res
mkdir -p $OUTPUT_DIR/apk

echo "=== Building Claude Code Local AI APK ==="

# Step 1: Compile Java source
echo "[1/6] Compiling Java source..."
find $SRC_DIR/java -name "*.java" > $INTERMEDIATES/java_files.txt
javac -source 8 -target 8 \
    -d $INTERMEDIATES/classes \
    -classpath $PLATFORM/android.jar \
    @$INTERMEDIATES/java_files.txt

# Step 2: Package classes into jar
echo "[2/6] Packaging classes into jar..."
cd $INTERMEDIATES/classes && jar cf ../classes.jar . && cd -

# Step 3: Create DEX file with d8
echo "[3/6] Creating DEX file with d8..."
if [ -f $BUILD_TOOLS/d8 ]; then
    $BUILD_TOOLS/d8 --output $INTERMEDIATES $INTERMEDIATES/classes.jar
    echo "DEX file created: $(ls -la $INTERMEDIATES/classes.dex)"
else
    echo "d8 not found, trying dx..."
    $BUILD_TOOLS/dx --dex --output=$INTERMEDIATES/classes.dex $INTERMEDIATES/classes
fi

# Step 4: Compile resources
echo "[4/6] Compiling resources..."
$BUILD_TOOLS/aapt2 compile --dir $SRC_DIR/res -o $INTERMEDIATES/res/

# Step 5: Link resources
echo "[5/6] Linking resources..."
$BUILD_TOOLS/aapt2 link \
    --manifest $SRC_DIR/AndroidManifest.xml \
    -I $PLATFORM/android.jar \
    -o $INTERMEDIATES/app-unsigned.apk \
    $INTERMEDIATES/res/*.flat \
    --auto-add-overlay

# Step 6: Add DEX to APK
echo "[6/6] Adding DEX to APK..."
cd $INTERMEDIATES && $BUILD_TOOLS/aapt add -f app-unsigned.apk classes.dex && cd -

# Align and sign
echo "Aligning and signing APK..."
DEBUG_KEYSTORE=~/.android/debug.keystore
if [ ! -f $DEBUG_KEYSTORE ]; then
    mkdir -p ~/.android
    keytool -genkey -v -keystore $DEBUG_KEYSTORE \
        -storepass android -alias androiddebugkey \
        -keypass android -keyalg RSA -keysize 2048 -validity 10000 \
        -dname "CN=Android Debug,O=Android,C=US" 2>/dev/null
fi

$BUILD_TOOLS/zipalign -v 4 $INTERMEDIATES/app-unsigned.apk $OUTPUT_DIR/apk/app-aligned.apk 2>/dev/null || cp $INTERMEDIATES/app-unsigned.apk $OUTPUT_DIR/apk/app-aligned.apk

$BUILD_TOOLS/apksigner sign \
    --ks $DEBUG_KEYSTORE \
    --ks-key-alias androiddebugkey \
    --ks-pass pass:android \
    --key-pass pass:android \
    --out $OUTPUT_DIR/apk/app-debug.apk \
    $OUTPUT_DIR/apk/app-aligned.apk

echo "=== Build Complete ==="
echo "APK location: $OUTPUT_DIR/apk/app-debug.apk"
ls -la $OUTPUT_DIR/apk/

echo ""
echo "=== APK Contents ==="
unzip -l $OUTPUT_DIR/apk/app-debug.apk

echo ""
echo "=== Signature Verification ==="
$BUILD_TOOLS/apksigner verify -v $OUTPUT_DIR/apk/app-debug.apk || true
