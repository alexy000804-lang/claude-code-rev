package com.claudecode.localai.modules;

import android.content.Context;

import java.util.ArrayList;
import java.util.List;

public class DefaultModelManager implements ModelManagerModule {
    boolean enabled = true;
    boolean initialized = false;
    Context context;
    List<ModelInfo> models;
    String activeModelId = "rule_based";

    public DefaultModelManager(Context context) {
        this.context = context;
        this.models = new ArrayList<ModelInfo>();
        loadModels();
    }

    private void loadModels() {
        models.clear();

        ModelInfo rule = new ModelInfo("rule_based", "Rule-Based Engine",
                "Built-in rule engine. Always available, no download needed.", LLMEngineModule.MODEL_TYPE_TEXT);
        rule.installed = true;
        rule.active = true;
        rule.quantization = "N/A";
        rule.contextWindow = "Unlimited";
        models.add(rule);

        addModel("tinyllama_1.1b", "TinyLlama 1.1B Chat",
                "Compact 1.1B parameter model optimized for chat.", LLMEngineModule.MODEL_TYPE_TEXT,
                "TinyLlama/TinyLlama-1.1B-Chat-v1.0", "tinyllama-1.1b-chat-v1.0.Q4_K_M.gguf",
                600L * 1024 * 1024, "Q4_K_M", "Apache 2.0", 1100, "2048");

        addModel("qwen2_0.5b", "Qwen2 0.5B Instruct",
                "Alibaba's Qwen2 0.5B model. Extremely fast.", LLMEngineModule.MODEL_TYPE_TEXT,
                "Qwen/Qwen2-0.5B-Instruct", "qwen2-0_5b-instruct-q4_k_m.gguf",
                350L * 1024 * 1024, "Q4_K_M", "Apache 2.0", 500, "2048");

        addModel("qwen2_1.5b", "Qwen2 1.5B Instruct",
                "Alibaba's Qwen2 1.5B model. Better quality.", LLMEngineModule.MODEL_TYPE_TEXT,
                "Qwen/Qwen2-1.5B-Instruct", "qwen2-1_5b-instruct-q4_k_m.gguf",
                950L * 1024 * 1024, "Q4_K_M", "Apache 2.0", 1500, "4096");

        addModel("phi3_3.8b", "Phi-3 Mini 3.8B",
                "Microsoft's Phi-3 Mini. Excellent reasoning.", LLMEngineModule.MODEL_TYPE_TEXT,
                "microsoft/Phi-3-mini-4k-instruct", "Phi-3-mini-4k-instruct-q4.gguf",
                2300L * 1024 * 1024, "Q4_K_M", "MIT", 3800, "4096");

        addModel("llama3_8b", "Llama-3 8B Instruct",
                "Meta's Llama-3 8B. Top-tier open model.", LLMEngineModule.MODEL_TYPE_TEXT,
                "meta-llama/Meta-Llama-3-8B-Instruct", "Meta-Llama-3-8B-Instruct.Q4_K_M.gguf",
                4800L * 1024 * 1024, "Q4_K_M", "Meta", 8000, "8192");

        addModel("gemma2_2b", "Gemma-2 2B",
                "Google's Gemma-2 2B. Compact but powerful.", LLMEngineModule.MODEL_TYPE_TEXT,
                "google/gemma-2-2b-it", "gemma-2-2b-it-Q4_K_M.gguf",
                1600L * 1024 * 1024, "Q4_K_M", "Apache 2.0", 2000, "8192");

        addModel("codellama_7b", "CodeLlama 7B",
                "Meta's CodeLlama. Specialized for programming.", LLMEngineModule.MODEL_TYPE_CODE,
                "codellama/CodeLlama-7b-Instruct-hf", "codellama-7b-instruct.Q4_K_M.gguf",
                4000L * 1024 * 1024, "Q4_K_M", "Meta", 7000, "16384");

        addModel("qwen2.5_coder_1.5b", "Qwen2.5-Coder 1.5B",
                "Alibaba's coding-specialized model.", LLMEngineModule.MODEL_TYPE_CODE,
                "Qwen/Qwen2.5-Coder-1.5B-Instruct", "qwen2.5-coder-1.5b-instruct-q4_k_m.gguf",
                950L * 1024 * 1024, "Q4_K_M", "Apache 2.0", 1500, "8192");

        addModel("llava_phi3", "LLaVA-Phi-3 Vision",
                "Multimodal model based on Phi-3.", LLMEngineModule.MODEL_TYPE_VISION,
                "xtuner/llava-phi-3-mini-hf", "llava-phi-3-mini.Q4_K_M.gguf",
                3800L * 1024 * 1024, "Q4_K_M", "Apache 2.0", 3800, "4096");

        addModel("llava_qwen2", "LLaVA-Qwen2 Vision",
                "Multimodal model based on Qwen2.", LLMEngineModule.MODEL_TYPE_VISION,
                "xtuner/llava-qwen-2-7b-hf", "llava-qwen-2-7b.Q4_K_M.gguf",
                4200L * 1024 * 1024, "Q4_K_M", "Apache 2.0", 7000, "4096");

        addModel("whisper_base", "Whisper Base",
                "OpenAI's Whisper speech recognition model.", LLMEngineModule.MODEL_TYPE_AUDIO,
                "openai/whisper-base", "ggml-base.bin",
                150L * 1024 * 1024, "FP16", "MIT", 0, "N/A");
    }

    private void addModel(String id, String name, String desc, String type,
                          String repo, String filename, long size, String quant,
                          String license, int params, String ctx) {
        ModelInfo model = new ModelInfo(id, name, desc, type);
        model.repository = repo;
        model.filename = filename;
        model.size = size;
        model.quantization = quant;
        model.license = license;
        model.parameterCount = params;
        model.contextWindow = ctx;
        model.installed = isInstalled(id);
        model.active = id.equals(activeModelId);
        model.installPath = getInstallPath(id);
        models.add(model);
    }

    @Override
    public String getId() { return "model_manager"; }
    @Override
    public String getName() { return "Model Manager"; }
    @Override
    public String getDescription() { return "Manages AI models and downloads"; }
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
        initialized = true;
    }

    @Override
    public void shutdown() {
        initialized = false;
    }

    @Override
    public List<ModelInfo> getAvailableModels() {
        return new ArrayList<ModelInfo>(models);
    }

    @Override
    public List<ModelInfo> getInstalledModels() {
        List<ModelInfo> installed = new ArrayList<ModelInfo>();
        for (ModelInfo model : models) {
            if (model.installed) {
                installed.add(model);
            }
        }
        return installed;
    }

    @Override
    public ModelInfo getModelById(String modelId) {
        for (ModelInfo model : models) {
            if (model.id.equals(modelId)) {
                return model;
            }
        }
        return null;
    }

    @Override
    public ModelInfo getActiveModel() {
        for (ModelInfo model : models) {
            if (model.id.equals(activeModelId)) {
                return model;
            }
        }
        return models.get(0);
    }

    @Override
    public void installModel(String modelId, InstallCallback callback) {
        ModelInfo model = getModelById(modelId);
        if (model == null) {
            callback.onError(modelId, "Model not found");
            return;
        }

        callback.onStart(modelId);

        java.io.File modelFile = new java.io.File(getInstallPath(modelId));
        if (modelFile.exists()) {
            callback.onComplete(modelId);
            return;
        }

        com.claudecode.localai.AppSettings settings = new com.claudecode.localai.AppSettings(context);
        DownloadManager downloader = new DownloadManager(settings.getMirrorUrl());
        String url = downloader.buildHuggingFaceUrl(model.repository, model.filename);

        ModelDownloadCallback downloadCallback = new ModelDownloadCallback(model, modelId, callback);
        downloader.downloadFile(url, getInstallPath(modelId), downloadCallback);
    }

    @Override
    public void uninstallModel(String modelId) {
        java.io.File modelFile = new java.io.File(getInstallPath(modelId));
        if (modelFile.exists()) {
            modelFile.delete();
        }
        ModelInfo model = getModelById(modelId);
        if (model != null) {
            model.installed = false;
            if (model.id.equals(activeModelId)) {
                activeModelId = "rule_based";
            }
        }
    }

    @Override
    public void setActiveModel(String modelId) {
        activeModelId = modelId;
        for (ModelInfo model : models) {
            model.active = model.id.equals(modelId);
        }

        LLMEngineModule engine = ModuleManager.getInstance(context).getLLMEngine();
        if (!modelId.equals("rule_based")) {
            engine.loadModel(getInstallPath(modelId));
        } else {
            engine.loadModel("");
        }
    }

    @Override
    public String getModelPath(String modelId) {
        return getInstallPath(modelId);
    }

    @Override
    public boolean isModelInstalled(String modelId) {
        return isInstalled(modelId);
    }

    @Override
    public long getModelSize(String modelId) {
        ModelInfo model = getModelById(modelId);
        return model != null ? model.size : 0;
    }

    private boolean isInstalled(String modelId) {
        if (modelId.equals("rule_based")) return true;
        java.io.File file = new java.io.File(getInstallPath(modelId));
        return file.exists();
    }

    private String getInstallPath(String modelId) {
        ModelInfo model = getModelById(modelId);
        if (model == null) return "";
        java.io.File dir = new java.io.File(context.getExternalFilesDir(null), "models");
        if (!dir.exists()) dir.mkdirs();
        return new java.io.File(dir, model.filename).getAbsolutePath();
    }

    static class ModelDownloadCallback implements DownloadManager.DownloadCallback {
        private ModelInfo model;
        private String modelId;
        private ModelManagerModule.InstallCallback installCallback;

        public ModelDownloadCallback(ModelInfo model, String modelId, 
                ModelManagerModule.InstallCallback installCallback) {
            this.model = model;
            this.modelId = modelId;
            this.installCallback = installCallback;
        }

        @Override
        public void onProgress(int progress) {
            installCallback.onProgress(progress);
        }

        @Override
        public void onComplete(String path) {
            model.installed = true;
            installCallback.onComplete(modelId);
        }

        @Override
        public void onError(String error) {
            installCallback.onError(modelId, error);
        }
    }
}
