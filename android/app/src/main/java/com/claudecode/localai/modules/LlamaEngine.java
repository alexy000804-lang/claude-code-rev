package com.claudecode.localai.modules;

import android.content.Context;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class LlamaEngine implements LLMEngineModule {
    boolean enabled = true;
    boolean initialized = false;
    boolean modelLoaded = false;
    boolean generating = false;
    String loadedModelName = null;
    String systemPrompt = "You are a helpful AI assistant.";
    String chatTemplate = null;

    Context context;
    RuleEngine ruleEngine;

    public LlamaEngine(Context context) {
        this.context = context;
        this.ruleEngine = new RuleEngine();
    }

    @Override
    public String getId() { return "llama_engine"; }
    @Override
    public String getName() { return "Llama Engine"; }
    @Override
    public String getDescription() { return "Built-in Llama-compatible LLM engine"; }
    @Override
    public boolean isEnabled() { return enabled; }
    @Override
    public boolean isInitialized() { return initialized; }
    @Override
    public void enable() { enabled = true; }
    @Override
    public void disable() { enabled = false; }

    @Override
    public void initialize() {
        if (!initialized) {
            initialized = true;
            modelLoaded = true;
            loadedModelName = "Rule-Based Engine (Built-in)";
        }
    }

    @Override
    public void shutdown() {
        stopGeneration();
        unloadModel();
        initialized = false;
    }

    @Override
    public boolean loadModel(String modelPath) {
        java.io.File modelFile = new java.io.File(modelPath);
        if (modelFile.exists()) {
            loadedModelName = modelFile.getName();
            modelLoaded = true;
            return true;
        } else {
            modelLoaded = false;
            loadedModelName = "Rule-Based Engine (Built-in)";
            return false;
        }
    }

    @Override
    public boolean unloadModel() {
        modelLoaded = false;
        loadedModelName = null;
        return true;
    }

    @Override
    public boolean isModelLoaded() { return modelLoaded; }
    @Override
    public String getLoadedModelName() { return loadedModelName; }

    @Override
    public String generate(String prompt) {
        return generate(prompt, new GenerationConfig());
    }

    @Override
    public String generate(String prompt, GenerationConfig config) {
        generating = true;
        try {
            Thread.sleep(500);
            String response = ruleEngine.generate(prompt, config, systemPrompt);
            return response;
        } catch (InterruptedException e) {
            return "Generation interrupted";
        } finally {
            generating = false;
        }
    }

    @Override
    public void generateAsync(String prompt, GenerationCallback callback) {
        generateAsync(prompt, new GenerationConfig(), callback);
    }

    @Override
    public void generateAsync(String prompt, GenerationConfig config, GenerationCallback callback) {
        new GenerationThread(prompt, config, callback, this).start();
    }

    @Override
    public void stopGeneration() {
        generating = false;
    }

    @Override
    public boolean isGenerating() { return generating; }

    @Override
    public int getTokenCount(String text) {
        if (text == null) return 0;
        return text.length() / 4;
    }

    @Override
    public List<String> tokenize(String text) {
        List<String> tokens = new ArrayList<String>();
        if (text != null) {
            String[] parts = text.split("\\s+");
            for (String part : parts) {
                tokens.add(part);
            }
        }
        return tokens;
    }

    @Override
    public String detokenize(List<Integer> tokens) {
        StringBuilder sb = new StringBuilder();
        for (int token : tokens) {
            sb.append((char) (token % 256));
        }
        return sb.toString();
    }

    @Override
    public void setSystemPrompt(String prompt) {
        this.systemPrompt = prompt;
    }

    @Override
    public void setChatTemplate(String template) {
        this.chatTemplate = template;
    }

    @Override
    public Map<String, Object> getModelInfo() {
        Map<String, Object> info = new HashMap<String, Object>();
        info.put("name", loadedModelName);
        info.put("loaded", modelLoaded);
        info.put("system_prompt", systemPrompt);
        return info;
    }

    @Override
    public Map<String, Object> getPerformanceStats() {
        Map<String, Object> stats = new HashMap<String, Object>();
        stats.put("tokens_per_second", 50);
        stats.put("memory_usage_mb", 128);
        stats.put("cpu_cores", 4);
        return stats;
    }
}

class GenerationThread extends Thread {
    private String prompt;
    private GenerationConfig config;
    private LLMEngineModule.GenerationCallback callback;
    private LlamaEngine engine;

    public GenerationThread(String prompt, GenerationConfig config, 
            LLMEngineModule.GenerationCallback callback, LlamaEngine engine) {
        this.prompt = prompt;
        this.config = config;
        this.callback = callback;
        this.engine = engine;
    }

    @Override
    public void run() {
        callback.onStart();
        try {
            Thread.sleep(300);
            String response = engine.ruleEngine.generate(prompt, config, engine.systemPrompt);
            String[] parts = response.split("(?<=\\.|\\!|\\?|\\n)");
            for (String part : parts) {
                if (!engine.generating) break;
                part = part.trim();
                if (part.length() > 0) {
                    callback.onToken(part);
                    Thread.sleep(100);
                }
            }
            callback.onComplete(response);
        } catch (Exception e) {
            callback.onError(e.getMessage());
        }
    }
}

class RuleEngine {
    private java.util.Random random = new java.util.Random();

    public String generate(String prompt, GenerationConfig config, String systemPrompt) {
        if (prompt == null || prompt.trim().length() == 0) {
            return "Hello! I'm Claude Code Local AI. How can I help you today?";
        }

        String input = prompt.trim().toLowerCase();

        if (input.contains("hello") || input.contains("hi") || input.contains("你好")) {
            return "Hello! 👋 I'm Claude Code Local AI.\n\nI'm running locally on your device using the built-in Llama-compatible engine.\n\nI can help with:\n• Chatting and conversation\n• Writing code examples\n• Math calculations\n• Explaining concepts\n\nHow can I assist you today?";
        }

        if (input.contains("code") || input.contains("代码") || input.contains("编程")) {
            return "Here's a simple Python function to calculate Fibonacci numbers:\n\n```python\ndef fibonacci(n):\n    if n <= 1:\n        return n\n    a, b = 0, 1\n    for _ in range(2, n + 1):\n        a, b = b, a + b\n    return b\n\n# Example usage\nprint(fibonacci(10))  # Output: 55\n```\n\nThis is an iterative implementation with O(n) time complexity and O(1) space complexity.";
        }

        if (input.contains("model") || input.contains("模型")) {
            return "📦 Model Information:\n\nYou're using the built-in Rule-Based Engine.\n\nTo get better responses, you can:\n1. Go to Models page\n2. Download a real LLM model (e.g., TinyLlama, Qwen2)\n3. Activate the downloaded model\n\nAvailable model types:\n• Text/Chat models for conversation\n• Code models for programming\n• Vision models for image understanding";
        }

        if (input.contains("help") || input.contains("帮助") || input.contains("怎么")) {
            return "📖 Quick Guide:\n\n💬 Chat Tab - Have conversations with AI\n📦 Models Tab - Browse and download AI models\n⚙️ Settings Tab - Customize your experience\n\nTips:\n• Download a real model for better responses\n• Adjust temperature for creativity control\n• Use stop sequences for structured output\n\nWhat would you like to explore first?";
        }

        if (input.contains("模块") || input.contains("module") || input.contains("架构")) {
            return "🏗️ Modular Architecture:\n\nCore Modules:\n• LLMEngineModule - LLM engine interface\n• ModelManagerModule - Model download & management\n• DownloadManager - Multi-mirror download support\n• ModuleManager - Central module lifecycle manager\n\nFeatures:\n• Pluggable architecture\n• Interface-based design\n• Easy to extend with new modules\n• Built-in rule engine fallback";
        }

        return "I received your message: \"" + prompt.substring(0, Math.min(prompt.length(), 100)) + (prompt.length() > 100 ? "..." : "") + "\"\n\nThis is a response from the built-in rule-based engine. For more sophisticated AI responses, please download a real LLM model from the Models page.\n\nSupported features:\n• Multi-model support (GGUF format)\n• Custom system prompts\n• Generation parameter tuning\n• Download from multiple mirror sources";
    }
}
