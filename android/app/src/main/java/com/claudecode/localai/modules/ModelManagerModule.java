package com.claudecode.localai.modules;

import java.util.List;

public interface ModelManagerModule extends Module {
    List<ModelInfo> getAvailableModels();
    List<ModelInfo> getInstalledModels();
    ModelInfo getModelById(String modelId);
    ModelInfo getActiveModel();

    void installModel(String modelId, InstallCallback callback);
    void uninstallModel(String modelId);
    void setActiveModel(String modelId);

    String getModelPath(String modelId);
    boolean isModelInstalled(String modelId);
    long getModelSize(String modelId);

    interface InstallCallback {
        void onStart(String modelId);
        void onProgress(int progress);
        void onComplete(String modelId);
        void onError(String modelId, String error);
    }
}
