package com.claudecode.localai;

import android.content.Context;
import android.content.SharedPreferences;

public class AppSettings {
    private static final String PREFS_NAME = "claude_code_local_ai_prefs";
    private SharedPreferences prefs;

    public AppSettings(Context context) {
        prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public String getSystemPrompt() {
        return prefs.getString("system_prompt", "You are a helpful AI assistant.");
    }

    public void setSystemPrompt(String value) {
        prefs.edit().putString("system_prompt", value).apply();
    }

    public int getMaxTokens() {
        return prefs.getInt("max_tokens", 2048);
    }

    public void setMaxTokens(int value) {
        prefs.edit().putInt("max_tokens", value).apply();
    }

    public float getTemperature() {
        return prefs.getFloat("temperature", 0.7f);
    }

    public void setTemperature(float value) {
        prefs.edit().putFloat("temperature", value).apply();
    }

    public float getTopP() {
        return prefs.getFloat("top_p", 0.9f);
    }

    public void setTopP(float value) {
        prefs.edit().putFloat("top_p", value).apply();
    }

    public int getTopK() {
        return prefs.getInt("top_k", 50);
    }

    public void setTopK(int value) {
        prefs.edit().putInt("top_k", value).apply();
    }

    public String getMirrorUrl() {
        return prefs.getString("mirror_url", "https://hf-mirror.com");
    }

    public void setMirrorUrl(String value) {
        prefs.edit().putString("mirror_url", value).apply();
    }

    public boolean getAutoScroll() {
        return prefs.getBoolean("auto_scroll", true);
    }

    public void setAutoScroll(boolean value) {
        prefs.edit().putBoolean("auto_scroll", value).apply();
    }

    public int getFontSize() {
        return prefs.getInt("font_size", 16);
    }

    public void setFontSize(int value) {
        prefs.edit().putInt("font_size", value).apply();
    }

    public String getTheme() {
        return prefs.getString("theme", "dark");
    }

    public void setTheme(String value) {
        prefs.edit().putString("theme", value).apply();
    }

    public String getLanguage() {
        return prefs.getString("language", "zh-CN");
    }

    public void setLanguage(String value) {
        prefs.edit().putString("language", value).apply();
    }
}
