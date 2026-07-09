package com.claudecode.localai.modules;

public interface Module {
    String getId();
    String getName();
    String getDescription();
    boolean isEnabled();
    boolean isInitialized();
    void initialize();
    void shutdown();
    void enable();
    void disable();
}
