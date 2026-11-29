#!/bin/bash
# ─────────────────────────────────────────────────────────────
# Lumi Mobile — Local APK Builder
# Run this script to generate a debug APK without EAS/cloud
# Requirements: Android Studio + SDK installed
# ─────────────────────────────────────────────────────────────

echo "🚀 Building Lumi APK locally..."

# Step 1: Generate native Android project
npx expo prebuild --platform android --clean

# Step 2: Build debug APK using Gradle
cd android
./gradlew assembleDebug

echo ""
echo "✅ APK built successfully!"
echo "📦 APK location: android/app/build/outputs/apk/debug/app-debug.apk"
echo ""
echo "Install on device: adb install android/app/build/outputs/apk/debug/app-debug.apk"
