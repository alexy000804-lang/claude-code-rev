package com.claudecode.localai;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import com.claudecode.localai.modules.GenerationConfig;
import com.claudecode.localai.modules.LLMEngineModule;
import com.claudecode.localai.modules.ModuleManager;

import java.util.ArrayList;
import java.util.List;

public class ChatView {
    private Context context;
    private AppSettings settings;
    private ScrollView scrollView;
    private LinearLayout chatContainer;
    private EditText inputField;
    private Button sendButton;
    private View rootView;
    private List<ChatMessage> messages = new ArrayList<ChatMessage>();
    private boolean isGenerating = false;
    private Handler handler;
    private StringBuilder currentResponse = new StringBuilder();
    private TextView currentAiBubble;

    public ChatView(Context context) {
        this.context = context;
        this.settings = new AppSettings(context);
        this.handler = new Handler(Looper.getMainLooper());
        initView();
    }

    private void initView() {
        LinearLayout layout = new LinearLayout(context);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(0xFF0F0F1A);
        layout.setLayoutParams(new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.MATCH_PARENT
        ));

        TextView title = new TextView(context);
        title.setText("💬 Claude Code Local AI");
        title.setTextColor(0xFFFFFFFF);
        title.setTextSize(20);
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, 16, 0, 16);
        title.setBackgroundColor(0xFF1A1A2E);
        layout.addView(title);

        scrollView = new ScrollView(context);
        scrollView.setLayoutParams(new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            0,
            1
        ));

        chatContainer = new LinearLayout(context);
        chatContainer.setOrientation(LinearLayout.VERTICAL);
        chatContainer.setPadding(16, 16, 16, 16);
        scrollView.addView(chatContainer);

        layout.addView(scrollView);

        LinearLayout inputLayout = new LinearLayout(context);
        inputLayout.setOrientation(LinearLayout.HORIZONTAL);
        inputLayout.setPadding(12, 12, 12, 12);
        inputLayout.setBackgroundColor(0xFF1A1A2E);
        inputLayout.setGravity(Gravity.BOTTOM);

        inputField = new EditText(context);
        inputField.setHint("Type a message...");
        inputField.setHintTextColor(0xFF666666);
        inputField.setTextColor(0xFFFFFFFF);
        inputField.setBackgroundColor(0xFF2A2A3E);
        inputField.setPadding(16, 12, 16, 12);
        inputField.setTextSize(16);
        inputField.setMinLines(1);
        inputField.setMaxLines(4);
        LinearLayout.LayoutParams inputParams = new LinearLayout.LayoutParams(
            0,
            LinearLayout.LayoutParams.WRAP_CONTENT,
            1
        );
        inputParams.setMargins(0, 0, 12, 0);
        inputField.setLayoutParams(inputParams);
        inputLayout.addView(inputField);

        sendButton = new Button(context);
        sendButton.setText("➤");
        sendButton.setTextColor(0xFF0F0F0F);
        sendButton.setBackgroundColor(0xFF00D4FF);
        sendButton.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams btnParams = new LinearLayout.LayoutParams(
            48,
            48
        );
        sendButton.setLayoutParams(btnParams);
        sendButton.setPadding(0, 0, 0, 0);
        sendButton.setOnClickListener(new SendButtonClickListener(this));
        inputLayout.addView(sendButton);

        layout.addView(inputLayout);

        rootView = layout;

        addWelcomeMessage();
    }

    private void addWelcomeMessage() {
        String welcome = "👋 Welcome to Claude Code Local AI!\n\n" +
            "I'm running locally on your device with the built-in Llama-compatible engine.\n\n" +
            "Try asking me:\n" +
            "• About code and programming\n" +
            "• To explain concepts\n" +
            "• Math calculations\n" +
            "• How to use this app";
        addMessage(welcome, false);
    }

    public View getView() {
        return rootView;
    }

    void sendMessage() {
        String text = inputField.getText().toString().trim();
        if (text.length() == 0 || isGenerating) return;

        inputField.setText("");
        addMessage(text, true);
        generateResponse(text);
    }

    private void addMessage(String text, boolean isUser) {
        LinearLayout wrapper = new LinearLayout(context);
        wrapper.setOrientation(LinearLayout.HORIZONTAL);
        wrapper.setPadding(0, 6, 0, 6);

        TextView bubble = new TextView(context);
        bubble.setText(text);
        bubble.setTextSize(settings.getFontSize());
        bubble.setPadding(24, 16, 24, 16);
        bubble.setTextColor(isUser ? 0xFF0F0F0F : 0xFFE0E0E0);
        bubble.setBackgroundColor(isUser ? 0xFF00D4FF : 0xFF2A2A3E);

        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );

        if (isUser) {
            wrapper.setGravity(Gravity.END);
            params.setMargins(100, 0, 0, 0);
        } else {
            wrapper.setGravity(Gravity.START);
            params.setMargins(0, 0, 100, 0);
        }

        bubble.setLayoutParams(params);
        wrapper.addView(bubble);
        chatContainer.addView(wrapper);

        messages.add(new ChatMessage(text, isUser));

        if (settings.getAutoScroll()) {
            scrollView.post(new ScrollRunnable(scrollView));
        }
    }

    private void addStreamingBubble() {
        LinearLayout wrapper = new LinearLayout(context);
        wrapper.setOrientation(LinearLayout.HORIZONTAL);
        wrapper.setPadding(0, 6, 0, 6);
        wrapper.setGravity(Gravity.START);

        currentAiBubble = new TextView(context);
        currentAiBubble.setText("");
        currentAiBubble.setTextSize(settings.getFontSize());
        currentAiBubble.setPadding(24, 16, 24, 16);
        currentAiBubble.setTextColor(0xFFE0E0E0);
        currentAiBubble.setBackgroundColor(0xFF2A2A3E);

        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        params.setMargins(0, 0, 100, 0);
        currentAiBubble.setLayoutParams(params);

        wrapper.addView(currentAiBubble);
        chatContainer.addView(wrapper);
    }

    private void generateResponse(String prompt) {
        isGenerating = true;
        currentResponse = new StringBuilder();
        sendButton.setText("⏹");

        addStreamingBubble();

        LLMEngineModule engine = ModuleManager.getInstance(context).getLLMEngine();
        GenerationConfig config = new GenerationConfig();
        config.maxTokens = settings.getMaxTokens();
        config.temperature = settings.getTemperature();
        config.topP = settings.getTopP();
        config.topK = settings.getTopK();

        engine.generateAsync(prompt, config, new ChatGenerationCallback(this, handler, settings));
    }

    Handler getHandler() { return handler; }
    ScrollView getScrollView() { return scrollView; }
    TextView getCurrentAiBubble() { return currentAiBubble; }
    StringBuilder getCurrentResponse() { return currentResponse; }
    Button getSendButton() { return sendButton; }
    AppSettings getSettings() { return settings; }
    List<ChatMessage> getMessages() { return messages; }
    boolean isGenerating() { return isGenerating; }
    void setGenerating(boolean value) { isGenerating = value; }

    static class SendButtonClickListener implements View.OnClickListener {
        private ChatView chatView;

        SendButtonClickListener(ChatView chatView) {
            this.chatView = chatView;
        }

        @Override
        public void onClick(View v) {
            chatView.sendMessage();
        }
    }

    static class ScrollRunnable implements Runnable {
        private ScrollView scrollView;

        ScrollRunnable(ScrollView scrollView) {
            this.scrollView = scrollView;
        }

        @Override
        public void run() {
            scrollView.fullScroll(View.FOCUS_DOWN);
        }
    }

    static class ChatGenerationCallback implements LLMEngineModule.GenerationCallback {
        private ChatView chatView;
        private Handler handler;
        private AppSettings settings;

        ChatGenerationCallback(ChatView chatView, Handler handler, AppSettings settings) {
            this.chatView = chatView;
            this.handler = handler;
            this.settings = settings;
        }

        @Override
        public void onStart() {}

        @Override
        public void onToken(final String token) {
            chatView.getCurrentResponse().append(token);
            handler.post(new TokenUpdateRunnable(chatView, settings));
        }

        @Override
        public void onComplete(String fullResponse) {
            handler.post(new CompleteRunnable(chatView, fullResponse));
        }

        @Override
        public void onError(String error) {
            handler.post(new ErrorRunnable(chatView, error));
        }
    }

    static class TokenUpdateRunnable implements Runnable {
        private ChatView chatView;
        private AppSettings settings;

        TokenUpdateRunnable(ChatView chatView, AppSettings settings) {
            this.chatView = chatView;
            this.settings = settings;
        }

        @Override
        public void run() {
            if (chatView.getCurrentAiBubble() != null) {
                chatView.getCurrentAiBubble().setText(chatView.getCurrentResponse().toString());
            }
            if (settings.getAutoScroll()) {
                chatView.getScrollView().fullScroll(View.FOCUS_DOWN);
            }
        }
    }

    static class CompleteRunnable implements Runnable {
        private ChatView chatView;
        private String response;

        CompleteRunnable(ChatView chatView, String response) {
            this.chatView = chatView;
            this.response = response;
        }

        @Override
        public void run() {
            chatView.setGenerating(false);
            chatView.getSendButton().setText("➤");
            chatView.getMessages().add(new ChatMessage(response, false));
        }
    }

    static class ErrorRunnable implements Runnable {
        private ChatView chatView;
        private String error;

        ErrorRunnable(ChatView chatView, String error) {
            this.chatView = chatView;
            this.error = error;
        }

        @Override
        public void run() {
            chatView.setGenerating(false);
            chatView.getSendButton().setText("➤");
            if (chatView.getCurrentAiBubble() != null) {
                chatView.getCurrentAiBubble().setText("Error: " + error);
            }
        }
    }

    static class ChatMessage {
        String content;
        boolean isUser;

        ChatMessage(String content, boolean isUser) {
            this.content = content;
            this.isUser = isUser;
        }
    }
}
