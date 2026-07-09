package com.claudecode.localai.modules;

public class ModelInfo {
    public String id;
    public String name;
    public String description;
    public String type;
    public String repository;
    public String filename;
    public long size;
    public String quantization;
    public String license;
    public int parameterCount;
    public String contextWindow;
    public boolean installed;
    public boolean active;
    public String installPath;
    public String downloadUrl;

    public ModelInfo() {}

    public ModelInfo(String id, String name, String description, String type) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.type = type;
    }

    public String getTypeDisplayName() {
        if (type == null) return "Unknown";
        if (type.equals(LLMEngineModule.MODEL_TYPE_TEXT)) return "Text / Chat";
        if (type.equals(LLMEngineModule.MODEL_TYPE_CODE)) return "Code";
        if (type.equals(LLMEngineModule.MODEL_TYPE_VISION)) return "Vision";
        if (type.equals(LLMEngineModule.MODEL_TYPE_AUDIO)) return "Audio";
        return type;
    }

    public int getTypeColor() {
        if (type == null) return 0xFF888888;
        if (type.equals(LLMEngineModule.MODEL_TYPE_TEXT)) return 0xFF4CAF50;
        if (type.equals(LLMEngineModule.MODEL_TYPE_CODE)) return 0xFF2196F3;
        if (type.equals(LLMEngineModule.MODEL_TYPE_VISION)) return 0xFFFF9800;
        if (type.equals(LLMEngineModule.MODEL_TYPE_AUDIO)) return 0xFF9C27B0;
        return 0xFF888888;
    }

    public String getSizeString() {
        if (size <= 0) return "N/A";
        if (size > 1024L * 1024 * 1024) {
            return String.format("%.1f GB", size / (1024.0 * 1024 * 1024));
        } else if (size > 1024 * 1024) {
            return String.format("%.0f MB", size / (1024.0 * 1024));
        } else if (size > 1024) {
            return String.format("%.0f KB", size / 1024.0);
        }
        return size + " B";
    }
}
