package com.claudecode.localai.modules;

import java.util.List;
import java.util.Map;

public interface LLMEngineModule extends Module {
    String MODEL_TYPE_TEXT = "TEXT";
    String MODEL_TYPE_CODE = "CODE";
    String MODEL_TYPE_VISION = "VISION";
    String MODEL_TYPE_AUDIO = "AUDIO";

    boolean loadModel(String modelPath);
    boolean unloadModel();
    boolean isModelLoaded();
    String getLoadedModelName();

    String generate(String prompt);
    String generate(String prompt, GenerationConfig config);
    void generateAsync(String prompt, GenerationCallback callback);
    void generateAsync(String prompt, GenerationConfig config, GenerationCallback callback);

    void stopGeneration();
    boolean isGenerating();

    int getTokenCount(String text);
    List<String> tokenize(String text);
    String detokenize(List<Integer> tokens);

    void setSystemPrompt(String prompt);
    void setChatTemplate(String template);

    Map<String, Object> getModelInfo();
    Map<String, Object> getPerformanceStats();

    interface GenerationCallback {
        void onStart();
        void onToken(String token);
        void onComplete(String fullResponse);
        void onError(String error);
    }
}
