package com.claudecode.localai.modules;

import android.content.Context;

import java.util.HashMap;
import java.util.Map;

public class ModuleManager {
    private static ModuleManager instance;
    private Context context;
    private Map<String, Module> modules;
    private LLMEngineModule llmEngine;
    private ModelManagerModule modelManager;

    private ModuleManager(Context context) {
        this.context = context.getApplicationContext();
        this.modules = new HashMap<String, Module>();
        initializeModules();
    }

    public static synchronized ModuleManager getInstance(Context context) {
        if (instance == null) {
            instance = new ModuleManager(context);
        }
        return instance;
    }

    private void initializeModules() {
        llmEngine = new LlamaEngine(context);
        llmEngine.initialize();
        modules.put(llmEngine.getId(), llmEngine);

        modelManager = new DefaultModelManager(context);
        modelManager.initialize();
        modules.put(modelManager.getId(), modelManager);
    }

    public LLMEngineModule getLLMEngine() {
        return llmEngine;
    }

    public ModelManagerModule getModelManager() {
        return modelManager;
    }

    public Module getModule(String id) {
        return modules.get(id);
    }

    public Map<String, Module> getAllModules() {
        return new HashMap<String, Module>(modules);
    }

    public void shutdownAll() {
        for (Module module : modules.values()) {
            module.shutdown();
        }
        modules.clear();
        instance = null;
    }
}
