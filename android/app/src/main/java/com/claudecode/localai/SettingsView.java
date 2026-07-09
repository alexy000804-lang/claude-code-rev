package com.claudecode.localai;

import android.content.Context;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

public class SettingsView {
    private Context context;
    private AppSettings settings;
    private View rootView;

    public SettingsView(Context context) {
        this.context = context;
        this.settings = new AppSettings(context);
        initView();
    }

    private void initView() {
        ScrollView scrollView = new ScrollView(context);
        scrollView.setLayoutParams(new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.MATCH_PARENT
        ));

        LinearLayout layout = new LinearLayout(context);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(0xFF0F0F1A);
        layout.setPadding(16, 0, 16, 32);
        scrollView.addView(layout);

        TextView title = new TextView(context);
        title.setText("⚙️ Settings");
        title.setTextColor(0xFFFFFFFF);
        title.setTextSize(20);
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, 16, 0, 16);
        title.setBackgroundColor(0xFF1A1A2E);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        titleParams.setMargins(-16, 0, -16, 16);
        title.setLayoutParams(titleParams);
        layout.addView(title);

        addSection(layout, "Appearance");
        addChoiceSetting(layout, "Theme", new String[]{"Light", "Dark", "System"},
            new String[]{"light", "dark", "system"}, settings.getTheme(),
            new ThemeSettingListener(this));

        addNumberSetting(layout, "Font Size", settings.getFontSize(), 12, 24,
            new FontSizeSettingListener(this));

        addToggleSetting(layout, "Auto Scroll", settings.getAutoScroll(),
            new AutoScrollSettingListener(this));

        addSection(layout, "Generation");

        addNumberSetting(layout, "Max Tokens", settings.getMaxTokens(), 128, 8192,
            new MaxTokensSettingListener(this));

        addFloatSetting(layout, "Temperature", settings.getTemperature(), 0.0f, 2.0f,
            new TemperatureSettingListener(this));

        addFloatSetting(layout, "Top P", settings.getTopP(), 0.1f, 1.0f,
            new TopPSettingListener(this));

        addNumberSetting(layout, "Top K", settings.getTopK(), 0, 100,
            new TopKSettingListener(this));

        addTextSetting(layout, "System Prompt", settings.getSystemPrompt(),
            new SystemPromptSettingListener(this));

        addSection(layout, "Downloads");

        addChoiceSetting(layout, "Mirror Source",
            new String[]{"Hugging Face", "HF Mirror (China)", "ModelScope", "OpenXLab"},
            new String[]{
                "https://huggingface.co",
                "https://hf-mirror.com",
                "https://modelscope.cn",
                "https://openxlab.org.cn"
            },
            settings.getMirrorUrl(),
            new MirrorSettingListener(this));

        addSection(layout, "About");

        addInfoSetting(layout, "App Name", "Claude Code Local AI");
        addInfoSetting(layout, "Version", "1.0.3");
        addInfoSetting(layout, "Architecture", "Modular / Built-in Llama Engine");

        rootView = scrollView;
    }

    public View getView() {
        return rootView;
    }

    AppSettings getSettings() { return settings; }
    Context getContext() { return context; }

    private void addSection(LinearLayout parent, String title) {
        TextView section = new TextView(context);
        section.setText(title);
        section.setTextColor(0xFF00D4FF);
        section.setTextSize(18);
        section.setTypeface(null, android.graphics.Typeface.BOLD);
        section.setPadding(0, 24, 0, 12);
        parent.addView(section);
    }

    private void addChoiceSetting(LinearLayout parent, String label, String[] options,
                                   String[] values, String currentValue,
                                   SettingChangeListener listener) {
        LinearLayout item = new LinearLayout(context);
        item.setOrientation(LinearLayout.VERTICAL);
        item.setBackgroundColor(0xFF1A1A2E);
        item.setPadding(16, 16, 16, 16);
        LinearLayout.LayoutParams itemParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        itemParams.setMargins(0, 0, 0, 8);
        item.setLayoutParams(itemParams);

        TextView labelText = new TextView(context);
        labelText.setText(label);
        labelText.setTextColor(0xFFFFFFFF);
        labelText.setTextSize(16);
        labelText.setPadding(0, 0, 0, 12);
        item.addView(labelText);

        LinearLayout optionsRow = new LinearLayout(context);
        optionsRow.setOrientation(LinearLayout.HORIZONTAL);
        optionsRow.setHorizontalScrollBarEnabled(true);

        for (int i = 0; i < options.length; i++) {
            String value = values[i];
            boolean isSelected = value.equals(currentValue);
            Button btn = new Button(context);
            btn.setText(options[i]);
            btn.setTextSize(12);
            btn.setTextColor(isSelected ? 0xFF0F0F0F : 0xFF888888);
            btn.setBackgroundColor(isSelected ? 0xFF00D4FF : 0xFF2A2A3E);
            btn.setPadding(12, 8, 12, 8);
            LinearLayout.LayoutParams btnParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            );
            btnParams.setMargins(0, 0, 8, 0);
            btn.setLayoutParams(btnParams);
            btn.setOnClickListener(new ChoiceButtonListener(listener, value, this));
            optionsRow.addView(btn);
        }
        item.addView(optionsRow);

        parent.addView(item);
    }

    private void addToggleSetting(LinearLayout parent, String label, boolean value,
                                   ToggleSettingListener listener) {
        LinearLayout item = new LinearLayout(context);
        item.setOrientation(LinearLayout.HORIZONTAL);
        item.setGravity(Gravity.CENTER_VERTICAL);
        item.setBackgroundColor(0xFF1A1A2E);
        item.setPadding(16, 16, 16, 16);
        LinearLayout.LayoutParams itemParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        itemParams.setMargins(0, 0, 0, 8);
        item.setLayoutParams(itemParams);

        TextView labelText = new TextView(context);
        labelText.setText(label);
        labelText.setTextColor(0xFFFFFFFF);
        labelText.setTextSize(16);
        LinearLayout.LayoutParams labelParams = new LinearLayout.LayoutParams(
            0,
            LinearLayout.LayoutParams.WRAP_CONTENT,
            1
        );
        labelText.setLayoutParams(labelParams);
        item.addView(labelText);

        Button toggleBtn = new Button(context);
        toggleBtn.setText(value ? "ON" : "OFF");
        toggleBtn.setTextColor(value ? 0xFF0F0F0F : 0xFFFFFFFF);
        toggleBtn.setBackgroundColor(value ? 0xFF4CAF50 : 0xFF444444);
        toggleBtn.setPadding(20, 8, 20, 8);
        toggleBtn.setOnClickListener(new ToggleButtonListener(toggleBtn, listener));
        item.addView(toggleBtn);

        parent.addView(item);
    }

    private void addNumberSetting(LinearLayout parent, String label, int value,
                                   int min, int max, NumberSettingListener listener) {
        LinearLayout item = new LinearLayout(context);
        item.setOrientation(LinearLayout.VERTICAL);
        item.setBackgroundColor(0xFF1A1A2E);
        item.setPadding(16, 16, 16, 16);
        LinearLayout.LayoutParams itemParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        itemParams.setMargins(0, 0, 0, 8);
        item.setLayoutParams(itemParams);

        TextView labelText = new TextView(context);
        labelText.setText(label);
        labelText.setTextColor(0xFFFFFFFF);
        labelText.setTextSize(16);
        labelText.setPadding(0, 0, 0, 12);
        item.addView(labelText);

        LinearLayout controlRow = new LinearLayout(context);
        controlRow.setOrientation(LinearLayout.HORIZONTAL);
        controlRow.setGravity(Gravity.CENTER_VERTICAL);

        EditText valueInput = new EditText(context);
        valueInput.setText(String.valueOf(value));
        valueInput.setTextColor(0xFFFFFFFF);
        valueInput.setTextSize(16);
        valueInput.setInputType(InputType.TYPE_CLASS_NUMBER);
        valueInput.setBackgroundColor(0xFF2A2A3E);
        valueInput.setGravity(Gravity.CENTER);
        valueInput.setPadding(16, 8, 16, 8);
        LinearLayout.LayoutParams inputParams = new LinearLayout.LayoutParams(
            0,
            LinearLayout.LayoutParams.WRAP_CONTENT,
            1
        );
        valueInput.setLayoutParams(inputParams);
        controlRow.addView(valueInput);

        Button minusBtn = new Button(context);
        minusBtn.setText("-");
        minusBtn.setTextColor(0xFFFFFFFF);
        minusBtn.setBackgroundColor(0xFF2A2A3E);
        minusBtn.setPadding(16, 8, 16, 8);
        LinearLayout.LayoutParams minusParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        minusParams.setMargins(12, 0, 8, 0);
        minusBtn.setLayoutParams(minusParams);
        minusBtn.setOnClickListener(new NumberMinusListener(valueInput, listener, min));
        controlRow.addView(minusBtn);

        Button plusBtn = new Button(context);
        plusBtn.setText("+");
        plusBtn.setTextColor(0xFFFFFFFF);
        plusBtn.setBackgroundColor(0xFF2A2A3E);
        plusBtn.setPadding(16, 8, 16, 8);
        plusBtn.setOnClickListener(new NumberPlusListener(valueInput, listener, max));
        controlRow.addView(plusBtn);

        item.addView(controlRow);
        parent.addView(item);
    }

    private void addFloatSetting(LinearLayout parent, String label, float value,
                                  float min, float max, FloatSettingListener listener) {
        LinearLayout item = new LinearLayout(context);
        item.setOrientation(LinearLayout.VERTICAL);
        item.setBackgroundColor(0xFF1A1A2E);
        item.setPadding(16, 16, 16, 16);
        LinearLayout.LayoutParams itemParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        itemParams.setMargins(0, 0, 0, 8);
        item.setLayoutParams(itemParams);

        TextView labelText = new TextView(context);
        labelText.setText(label + " (" + String.format("%.1f", value) + ")");
        labelText.setTextColor(0xFFFFFFFF);
        labelText.setTextSize(16);
        labelText.setPadding(0, 0, 0, 12);
        item.addView(labelText);

        LinearLayout sliderRow = new LinearLayout(context);
        sliderRow.setOrientation(LinearLayout.HORIZONTAL);
        sliderRow.setGravity(Gravity.CENTER_VERTICAL);

        Button minusBtn = new Button(context);
        minusBtn.setText("-");
        minusBtn.setTextColor(0xFFFFFFFF);
        minusBtn.setBackgroundColor(0xFF2A2A3E);
        minusBtn.setPadding(16, 8, 16, 8);
        FloatState floatState = new FloatState(value);
        minusBtn.setOnClickListener(new FloatMinusListener(labelText, label, listener, floatState, min));
        sliderRow.addView(minusBtn);

        View spacer = new View(context);
        LinearLayout.LayoutParams spacerParams = new LinearLayout.LayoutParams(
            0,
            LinearLayout.LayoutParams.WRAP_CONTENT,
            1
        );
        spacer.setLayoutParams(spacerParams);
        sliderRow.addView(spacer);

        Button plusBtn = new Button(context);
        plusBtn.setText("+");
        plusBtn.setTextColor(0xFFFFFFFF);
        plusBtn.setBackgroundColor(0xFF2A2A3E);
        plusBtn.setPadding(16, 8, 16, 8);
        plusBtn.setOnClickListener(new FloatPlusListener(labelText, label, listener, floatState, max));
        sliderRow.addView(plusBtn);

        item.addView(sliderRow);
        parent.addView(item);
    }

    private void addTextSetting(LinearLayout parent, String label, String value,
                                 TextSettingListener listener) {
        LinearLayout item = new LinearLayout(context);
        item.setOrientation(LinearLayout.VERTICAL);
        item.setBackgroundColor(0xFF1A1A2E);
        item.setPadding(16, 16, 16, 16);
        LinearLayout.LayoutParams itemParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        itemParams.setMargins(0, 0, 0, 8);
        item.setLayoutParams(itemParams);

        TextView labelText = new TextView(context);
        labelText.setText(label);
        labelText.setTextColor(0xFFFFFFFF);
        labelText.setTextSize(16);
        labelText.setPadding(0, 0, 0, 12);
        item.addView(labelText);

        EditText input = new EditText(context);
        input.setText(value);
        input.setTextColor(0xFFFFFFFF);
        input.setTextSize(14);
        input.setBackgroundColor(0xFF2A2A3E);
        input.setPadding(12, 12, 12, 12);
        input.setMinLines(3);
        input.setGravity(Gravity.TOP);
        input.setOnFocusChangeListener(new TextFocusListener(input, listener));
        item.addView(input);

        parent.addView(item);
    }

    private void addInfoSetting(LinearLayout parent, String label, String value) {
        LinearLayout item = new LinearLayout(context);
        item.setOrientation(LinearLayout.HORIZONTAL);
        item.setGravity(Gravity.CENTER_VERTICAL);
        item.setBackgroundColor(0xFF1A1A2E);
        item.setPadding(16, 16, 16, 16);
        LinearLayout.LayoutParams itemParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        itemParams.setMargins(0, 0, 0, 8);
        item.setLayoutParams(itemParams);

        TextView labelText = new TextView(context);
        labelText.setText(label);
        labelText.setTextColor(0xFF888888);
        labelText.setTextSize(14);
        LinearLayout.LayoutParams labelParams = new LinearLayout.LayoutParams(
            0,
            LinearLayout.LayoutParams.WRAP_CONTENT,
            1
        );
        labelText.setLayoutParams(labelParams);
        item.addView(labelText);

        TextView valueText = new TextView(context);
        valueText.setText(value);
        valueText.setTextColor(0xFFFFFFFF);
        valueText.setTextSize(14);
        item.addView(valueText);

        parent.addView(item);
    }

    void refreshView() {
        if (context instanceof MainActivity) {
            ((MainActivity) context).recreate();
        }
    }

    interface SettingChangeListener {
        void onChange(String value);
    }

    interface ToggleSettingListener {
        void onChange(boolean value);
    }

    interface NumberSettingListener {
        void onChange(int value);
    }

    interface FloatSettingListener {
        void onChange(float value);
    }

    interface TextSettingListener {
        void onChange(String value);
    }

    static class FloatState {
        float value;
        FloatState(float value) { this.value = value; }
    }

    static class ChoiceButtonListener implements View.OnClickListener {
        private SettingChangeListener listener;
        private String value;
        private SettingsView settingsView;

        ChoiceButtonListener(SettingChangeListener listener, String value, SettingsView settingsView) {
            this.listener = listener;
            this.value = value;
            this.settingsView = settingsView;
        }

        @Override
        public void onClick(View v) {
            listener.onChange(value);
            settingsView.refreshView();
        }
    }

    static class ToggleButtonListener implements View.OnClickListener {
        private Button button;
        private ToggleSettingListener listener;

        ToggleButtonListener(Button button, ToggleSettingListener listener) {
            this.button = button;
            this.listener = listener;
        }

        @Override
        public void onClick(View v) {
            boolean newVal = button.getText().equals("OFF");
            button.setText(newVal ? "ON" : "OFF");
            button.setTextColor(newVal ? 0xFF0F0F0F : 0xFFFFFFFF);
            button.setBackgroundColor(newVal ? 0xFF4CAF50 : 0xFF444444);
            listener.onChange(newVal);
        }
    }

    static class NumberMinusListener implements View.OnClickListener {
        private EditText input;
        private NumberSettingListener listener;
        private int min;

        NumberMinusListener(EditText input, NumberSettingListener listener, int min) {
            this.input = input;
            this.listener = listener;
            this.min = min;
        }

        @Override
        public void onClick(View v) {
            try {
                int val = Integer.parseInt(input.getText().toString());
                val = Math.max(min, val - 1);
                input.setText(String.valueOf(val));
                listener.onChange(val);
            } catch (NumberFormatException e) {}
        }
    }

    static class NumberPlusListener implements View.OnClickListener {
        private EditText input;
        private NumberSettingListener listener;
        private int max;

        NumberPlusListener(EditText input, NumberSettingListener listener, int max) {
            this.input = input;
            this.listener = listener;
            this.max = max;
        }

        @Override
        public void onClick(View v) {
            try {
                int val = Integer.parseInt(input.getText().toString());
                val = Math.min(max, val + 1);
                input.setText(String.valueOf(val));
                listener.onChange(val);
            } catch (NumberFormatException e) {}
        }
    }

    static class FloatMinusListener implements View.OnClickListener {
        private TextView label;
        private String labelText;
        private FloatSettingListener listener;
        private FloatState state;
        private float min;

        FloatMinusListener(TextView label, String labelText, FloatSettingListener listener,
                           FloatState state, float min) {
            this.label = label;
            this.labelText = labelText;
            this.listener = listener;
            this.state = state;
            this.min = min;
        }

        @Override
        public void onClick(View v) {
            state.value = Math.max(min, state.value - 0.1f);
            state.value = Math.round(state.value * 10) / 10.0f;
            label.setText(labelText + " (" + String.format("%.1f", state.value) + ")");
            listener.onChange(state.value);
        }
    }

    static class FloatPlusListener implements View.OnClickListener {
        private TextView label;
        private String labelText;
        private FloatSettingListener listener;
        private FloatState state;
        private float max;

        FloatPlusListener(TextView label, String labelText, FloatSettingListener listener,
                          FloatState state, float max) {
            this.label = label;
            this.labelText = labelText;
            this.listener = listener;
            this.state = state;
            this.max = max;
        }

        @Override
        public void onClick(View v) {
            state.value = Math.min(max, state.value + 0.1f);
            state.value = Math.round(state.value * 10) / 10.0f;
            label.setText(labelText + " (" + String.format("%.1f", state.value) + ")");
            listener.onChange(state.value);
        }
    }

    static class TextFocusListener implements View.OnFocusChangeListener {
        private EditText input;
        private TextSettingListener listener;

        TextFocusListener(EditText input, TextSettingListener listener) {
            this.input = input;
            this.listener = listener;
        }

        @Override
        public void onFocusChange(View v, boolean hasFocus) {
            if (!hasFocus) {
                listener.onChange(input.getText().toString());
            }
        }
    }

    static class ThemeSettingListener implements SettingChangeListener {
        private SettingsView settingsView;
        ThemeSettingListener(SettingsView settingsView) { this.settingsView = settingsView; }
        @Override
        public void onChange(String value) {
            settingsView.getSettings().setTheme(value);
        }
    }

    static class FontSizeSettingListener implements NumberSettingListener {
        private SettingsView settingsView;
        FontSizeSettingListener(SettingsView settingsView) { this.settingsView = settingsView; }
        @Override
        public void onChange(int value) {
            settingsView.getSettings().setFontSize(value);
        }
    }

    static class AutoScrollSettingListener implements ToggleSettingListener {
        private SettingsView settingsView;
        AutoScrollSettingListener(SettingsView settingsView) { this.settingsView = settingsView; }
        @Override
        public void onChange(boolean value) {
            settingsView.getSettings().setAutoScroll(value);
        }
    }

    static class MaxTokensSettingListener implements NumberSettingListener {
        private SettingsView settingsView;
        MaxTokensSettingListener(SettingsView settingsView) { this.settingsView = settingsView; }
        @Override
        public void onChange(int value) {
            settingsView.getSettings().setMaxTokens(value);
        }
    }

    static class TemperatureSettingListener implements FloatSettingListener {
        private SettingsView settingsView;
        TemperatureSettingListener(SettingsView settingsView) { this.settingsView = settingsView; }
        @Override
        public void onChange(float value) {
            settingsView.getSettings().setTemperature(value);
        }
    }

    static class TopPSettingListener implements FloatSettingListener {
        private SettingsView settingsView;
        TopPSettingListener(SettingsView settingsView) { this.settingsView = settingsView; }
        @Override
        public void onChange(float value) {
            settingsView.getSettings().setTopP(value);
        }
    }

    static class TopKSettingListener implements NumberSettingListener {
        private SettingsView settingsView;
        TopKSettingListener(SettingsView settingsView) { this.settingsView = settingsView; }
        @Override
        public void onChange(int value) {
            settingsView.getSettings().setTopK(value);
        }
    }

    static class SystemPromptSettingListener implements TextSettingListener {
        private SettingsView settingsView;
        SystemPromptSettingListener(SettingsView settingsView) { this.settingsView = settingsView; }
        @Override
        public void onChange(String value) {
            settingsView.getSettings().setSystemPrompt(value);
        }
    }

    static class MirrorSettingListener implements SettingChangeListener {
        private SettingsView settingsView;
        MirrorSettingListener(SettingsView settingsView) { this.settingsView = settingsView; }
        @Override
        public void onChange(String value) {
            settingsView.getSettings().setMirrorUrl(value);
        }
    }
}
