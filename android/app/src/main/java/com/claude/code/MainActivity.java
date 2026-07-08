package com.claude.code;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;

public class MainActivity extends Activity {

    private static final String TERMUX_PACKAGE = "com.termux";
    private static final String CLAUDE_DIR_NAME = ".claude-code";

    private TextView statusText;
    private Button launchButton;
    private Button installTermuxButton;
    private Button reinstallButton;
    private File claudeDir;
    private File tarballFile;
    private File bootstrapFile;
    private boolean assetsReady = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setupPaths();
        setupUI();
        extractAssets();
    }

    private void setupPaths() {
        File homeDir;
        if (isTermuxInstalled()) {
            homeDir = new File("/data/data/com.termux/files/home");
        } else {
            homeDir = getFilesDir();
        }
        claudeDir = new File(homeDir, CLAUDE_DIR_NAME);
        claudeDir.mkdirs();
        tarballFile = new File(claudeDir, "claude-code-src.tar.gz");
        bootstrapFile = new File(claudeDir, "bootstrap.sh");
    }

    private void setupUI() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setPadding(48, 48, 48, 48);

        TextView titleText = new TextView(this);
        titleText.setText("Claude Code");
        titleText.setTextSize(28);
        titleText.setPadding(0, 0, 0, 8);
        layout.addView(titleText);

        TextView subtitleText = new TextView(this);
        subtitleText.setText("Android Edition - AI Coding Assistant");
        subtitleText.setTextSize(14);
        subtitleText.setPadding(0, 0, 0, 48);
        layout.addView(subtitleText);

        statusText = new TextView(this);
        statusText.setTextSize(13);
        statusText.setPadding(0, 0, 0, 24);
        statusText.setText("Initializing...\n");
        layout.addView(statusText);

        launchButton = new Button(this);
        launchButton.setText("Launch Claude Code");
        launchButton.setEnabled(false);
        launchButton.setOnClickListener(v -> launchInTermux());
        layout.addView(launchButton);

        installTermuxButton = new Button(this);
        installTermuxButton.setText("Install Termux");
        installTermuxButton.setVisibility(View.GONE);
        installTermuxButton.setOnClickListener(v -> openTermuxDownload());
        layout.addView(installTermuxButton);

        reinstallButton = new Button(this);
        reinstallButton.setText("Reinstall Source");
        reinstallButton.setVisibility(View.GONE);
        reinstallButton.setOnClickListener(v -> {
            new File(claudeDir, ".needs-extract").delete();
            new File(claudeDir, ".needs-install").delete();
            extractAssets();
        });
        layout.addView(reinstallButton);

        Button infoButton = new Button(this);
        infoButton.setText("Device Info");
        infoButton.setOnClickListener(v -> showDeviceInfo());
        layout.addView(infoButton);

        ScrollView scrollView = new ScrollView(this);
        scrollView.addView(layout);
        setContentView(scrollView);
    }

    private void extractAssets() {
        assetsReady = false;
        launchButton.setEnabled(false);
        reinstallButton.setVisibility(View.GONE);
        statusText.setText("Extracting assets to Termux home...\n");

        new Thread(() -> {
            try {
                AssetManager am = getAssets();
                copyAsset(am, "claude-code-src.tar.gz", tarballFile);
                copyAsset(am, "bootstrap.sh", bootstrapFile);
                bootstrapFile.setExecutable(true);

                // Mark for re-extraction on next launch
                new File(claudeDir, ".needs-extract").createNewFile();
                new File(claudeDir, ".needs-install").createNewFile();

                assetsReady = true;
                runOnUiThread(() -> {
                    statusText.append("Source package: " + (tarballFile.length() / 1024) + " KB\n");
                    statusText.append("Bootstrap script ready.\n");
                    updateButtonStates();
                });
            } catch (Exception e) {
                runOnUiThread(() -> {
                    statusText.append("Error: " + e.getMessage() + "\n");
                    statusText.append("You can manually copy files to: " + claudeDir.getAbsolutePath() + "\n");
                });
            }
        }).start();
    }

    private void copyAsset(AssetManager am, String assetName, File outFile) throws IOException {
        InputStream is = am.open(assetName);
        outFile.getParentFile().mkdirs();
        FileOutputStream fos = new FileOutputStream(outFile);
        byte[] buffer = new byte[16384];
        int read;
        while ((read = is.read(buffer)) != -1) {
            fos.write(buffer, 0, read);
        }
        fos.close();
        is.close();
    }

    private void updateButtonStates() {
        boolean termuxInstalled = isTermuxInstalled();
        if (termuxInstalled && assetsReady) {
            launchButton.setEnabled(true);
            installTermuxButton.setVisibility(View.GONE);
            reinstallButton.setVisibility(View.VISIBLE);
            statusText.append("Ready! Tap 'Launch' to start.\n");
        } else if (!termuxInstalled) {
            launchButton.setEnabled(false);
            installTermuxButton.setVisibility(View.VISIBLE);
            statusText.append("Termux not found. Install it first.\n");
        }
    }

    private boolean isTermuxInstalled() {
        try {
            getPackageManager().getPackageInfo(TERMUX_PACKAGE, 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    private void launchInTermux() {
        if (!isTermuxInstalled()) {
            new AlertDialog.Builder(this)
                .setTitle("Termux Required")
                .setMessage("Claude Code requires Termux to run.\n\nInstall from F-Droid or GitHub (not Play Store - it's outdated).")
                .setPositiveButton("Download", (d, w) -> openTermuxDownload())
                .setNegativeButton("Cancel", null)
                .show();
            return;
        }

        try {
            // Method 1: Use Termux RUN_COMMAND service (requires Termux:API permission)
            Intent intent = new Intent();
            intent.setClassName(TERMUX_PACKAGE, "com.termux.app.RunCommandService");
            intent.setAction("com.termux.RUN_COMMAND");
            intent.putExtra("com.termux.RUN_COMMAND_PATH", "/data/data/com.termux/files/usr/bin/bash");
            intent.putExtra("com.termux.RUN_COMMAND_ARGUMENTS", new String[]{bootstrapFile.getAbsolutePath()});
            intent.putExtra("com.termux.RUN_COMMAND_BACKGROUND", false);
            intent.putExtra("com.termux.RUN_COMMAND_SESSION_ACTION", "0");
            startService(intent);
            statusText.append("Launched in Termux. Switch to Termux app.\n");
        } catch (Exception e) {
            // Method 2: Open Termux directly, user runs manually
            statusText.append("Auto-launch failed. Opening Termux...\n\n");
            statusText.append("Run in Termux:\n  bash " + bootstrapFile.getAbsolutePath() + "\n");
            Intent termuxIntent = getPackageManager().getLaunchIntentForPackage(TERMUX_PACKAGE);
            if (termuxIntent != null) {
                startActivity(termuxIntent);
            }
        }
    }

    private void openTermuxDownload() {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW,
                Uri.parse("https://f-droid.org/packages/com.termux/")));
        } catch (Exception e) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://github.com/termux/termux-app/releases")));
            } catch (Exception e2) {
                statusText.append("Search 'Termux' in your browser.\n");
            }
        }
    }

    private void showDeviceInfo() {
        String info = "Device: " + Build.MANUFACTURER + " " + Build.MODEL + "\n"
            + "Android: " + Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")\n"
            + "ABI: " + Build.SUPPORTED_ABIS[0] + "\n"
            + "Termux: " + (isTermuxInstalled() ? "Installed" : "Not installed") + "\n"
            + "Source: " + (assetsReady ? (tarballFile.length() / 1024 + " KB") : "Not extracted") + "\n"
            + "Claude Dir: " + claudeDir.getAbsolutePath() + "\n";

        new AlertDialog.Builder(this)
            .setTitle("Device Information")
            .setMessage(info)
            .setPositiveButton("OK", null)
            .show();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (assetsReady) {
            updateButtonStates();
        }
    }
}
