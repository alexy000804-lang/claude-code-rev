package com.claudecode.localai.modules;

public class GenerationConfig {
    public int maxTokens = 2048;
    public float temperature = 0.7f;
    public float topP = 0.9f;
    public int topK = 50;
    public float repeatPenalty = 1.1f;
    public int seed = -1;
    public String[] stopSequences;

    public GenerationConfig() {}

    public GenerationConfig(int maxTokens, float temperature, float topP, int topK) {
        this.maxTokens = maxTokens;
        this.temperature = temperature;
        this.topP = topP;
        this.topK = topK;
    }
}
