package com.claudecode.localai;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import com.claudecode.localai.modules.ModelInfo;
import com.claudecode.localai.modules.ModelManagerModule;
import com.claudecode.localai.modules.ModuleManager;

import java.util.List;

public class ModelsView {
    private Context context;
    private ScrollView scrollView;
    private LinearLayout modelsContainer;
    private LinearLayout filterBar;
    private View rootView;
    private String currentFilter = "ALL";
    private Handler handler;

    public ModelsView(Context context) {
        this.context = context;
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
        title.setText("📦 Model Manager");
        title.setTextColor(0xFFFFFFFF);
        title.setTextSize(20);
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, 16, 0, 16);
        title.setBackgroundColor(0xFF1A1A2E);
        layout.addView(title);

        filterBar = new LinearLayout(context);
        filterBar.setOrientation(LinearLayout.HORIZONTAL);
        filterBar.setPadding(12, 12, 12, 12);
        filterBar.setHorizontalScrollBarEnabled(true);
        filterBar.setHorizontalFadingEdgeEnabled(true);
        String[] filters = {"ALL", "TEXT", "CODE", "VISION", "AUDIO"};
        String[] filterLabels = {"All", "Text/Chat", "Code", "Vision", "Audio"};
        for (int i = 0; i < filters.length; i++) {
            String filter = filters[i];
            Button btn = new Button(context);
            btn.setText(filterLabels[i]);
            btn.setTextSize(12);
            btn.setTextColor(filter.equals(currentFilter) ? 0xFF0F0F0F : 0xFF888888);
            btn.setBackgroundColor(filter.equals(currentFilter) ? 0xFF00D4FF : 0xFF1A1A2E);
            btn.setPadding(16, 8, 16, 8);
            LinearLayout.LayoutParams btnParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            );
            btnParams.setMargins(0, 0, 8, 0);
            btn.setLayoutParams(btnParams);
            btn.setOnClickListener(new FilterButtonClickListener(this, filter));
            filterBar.addView(btn);
        }
        layout.addView(filterBar);

        scrollView = new ScrollView(context);
        scrollView.setLayoutParams(new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            0,
            1
        ));

        modelsContainer = new LinearLayout(context);
        modelsContainer.setOrientation(LinearLayout.VERTICAL);
        modelsContainer.setPadding(12, 12, 12, 24);
        scrollView.addView(modelsContainer);

        layout.addView(scrollView);

        rootView = layout;
    }

    public View getView() {
        return rootView;
    }

    void setFilter(String filter) {
        currentFilter = filter;
        updateFilterButtons();
        refresh();
    }

    private void updateFilterButtons() {
        for (int i = 0; i < filterBar.getChildCount(); i++) {
            View child = filterBar.getChildAt(i);
            if (child instanceof Button) {
                Button btn = (Button) child;
                String[] filters = {"ALL", "TEXT", "CODE", "VISION", "AUDIO"};
                if (i < filters.length) {
                    boolean isActive = filters[i].equals(currentFilter);
                    btn.setTextColor(isActive ? 0xFF0F0F0F : 0xFF888888);
                    btn.setBackgroundColor(isActive ? 0xFF00D4FF : 0xFF1A1A2E);
                }
            }
        }
    }

    public void refresh() {
        modelsContainer.removeAllViews();

        ModelManagerModule modelManager = ModuleManager.getInstance(context).getModelManager();
        List<ModelInfo> models = modelManager.getAvailableModels();

        for (ModelInfo model : models) {
            if (!currentFilter.equals("ALL") && !model.type.equals(currentFilter)) {
                continue;
            }
            addModelCard(model);
        }
    }

    private void addModelCard(ModelInfo model) {
        LinearLayout card = new LinearLayout(context);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackgroundColor(0xFF1A1A2E);
        card.setPadding(16, 16, 16, 16);
        LinearLayout.LayoutParams cardParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        cardParams.setMargins(0, 0, 0, 12);
        card.setLayoutParams(cardParams);

        LinearLayout headerRow = new LinearLayout(context);
        headerRow.setOrientation(LinearLayout.HORIZONTAL);
        headerRow.setGravity(Gravity.CENTER_VERTICAL);

        TextView nameText = new TextView(context);
        nameText.setText(model.name);
        nameText.setTextColor(0xFFFFFFFF);
        nameText.setTextSize(16);
        nameText.setTypeface(null, android.graphics.Typeface.BOLD);
        LinearLayout.LayoutParams nameParams = new LinearLayout.LayoutParams(
            0,
            LinearLayout.LayoutParams.WRAP_CONTENT,
            1
        );
        nameText.setLayoutParams(nameParams);
        headerRow.addView(nameText);

        TextView typeBadge = new TextView(context);
        typeBadge.setText(model.getTypeDisplayName());
        typeBadge.setTextColor(0xFFFFFFFF);
        typeBadge.setTextSize(12);
        typeBadge.setGravity(Gravity.CENTER);
        typeBadge.setBackgroundColor(model.getTypeColor());
        typeBadge.setPadding(10, 4, 10, 4);
        headerRow.addView(typeBadge);

        card.addView(headerRow);

        TextView descText = new TextView(context);
        descText.setText(model.description);
        descText.setTextColor(0xFF888888);
        descText.setTextSize(14);
        descText.setPadding(0, 8, 0, 12);
        card.addView(descText);

        LinearLayout infoRow = new LinearLayout(context);
        infoRow.setOrientation(LinearLayout.HORIZONTAL);
        String[] labels = {"Params", "Context", "Quant", "Size"};
        String[] values = {
            model.parameterCount > 0 ? (model.parameterCount / 1000) + "B" : "N/A",
            model.contextWindow,
            model.quantization,
            model.getSizeString()
        };
        for (int i = 0; i < 4; i++) {
            LinearLayout infoItem = new LinearLayout(context);
            infoItem.setOrientation(LinearLayout.VERTICAL);
            LinearLayout.LayoutParams infoParams = new LinearLayout.LayoutParams(
                0,
                LinearLayout.LayoutParams.WRAP_CONTENT,
                1
            );
            infoItem.setLayoutParams(infoParams);

            TextView label = new TextView(context);
            label.setText(labels[i]);
            label.setTextColor(0xFF666666);
            label.setTextSize(12);
            infoItem.addView(label);

            TextView value = new TextView(context);
            value.setText(values[i]);
            value.setTextColor(0xFFFFFFFF);
            value.setTextSize(14);
            value.setTypeface(null, android.graphics.Typeface.BOLD);
            infoItem.addView(value);

            infoRow.addView(infoItem);
        }
        card.addView(infoRow);

        LinearLayout actionRow = new LinearLayout(context);
        actionRow.setOrientation(LinearLayout.HORIZONTAL);
        actionRow.setGravity(Gravity.CENTER_VERTICAL);
        actionRow.setPadding(0, 12, 0, 0);

        Button actionBtn = new Button(context);
        if (model.active) {
            actionBtn.setText("✓ Active");
            actionBtn.setTextColor(0xFF4CAF50);
            actionBtn.setBackgroundColor(0x00000000);
        } else if (model.installed) {
            actionBtn.setText("Activate");
            actionBtn.setTextColor(0xFFFFFFFF);
            actionBtn.setBackgroundColor(0xFF4CAF50);
        } else {
            actionBtn.setText("Download");
            actionBtn.setTextColor(0xFF0F0F0F);
            actionBtn.setBackgroundColor(0xFF00D4FF);
        }
        actionBtn.setTextSize(14);
        actionBtn.setPadding(20, 10, 20, 10);
        LinearLayout.LayoutParams btnParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        actionBtn.setLayoutParams(btnParams);
        actionBtn.setOnClickListener(new ModelActionClickListener(this, model, handler));
        actionRow.addView(actionBtn);

        TextView licenseText = new TextView(context);
        licenseText.setText(model.license);
        licenseText.setTextColor(0xFF666666);
        licenseText.setTextSize(12);
        LinearLayout.LayoutParams licParams = new LinearLayout.LayoutParams(
            0,
            LinearLayout.LayoutParams.WRAP_CONTENT,
            1
        );
        licParams.setMargins(16, 0, 0, 0);
        licenseText.setGravity(Gravity.RIGHT);
        licenseText.setLayoutParams(licParams);
        actionRow.addView(licenseText);

        card.addView(actionRow);

        modelsContainer.addView(card);
    }

    Context getContext() { return context; }
    Handler getHandler() { return handler; }

    static class FilterButtonClickListener implements View.OnClickListener {
        private ModelsView modelsView;
        private String filter;

        FilterButtonClickListener(ModelsView modelsView, String filter) {
            this.modelsView = modelsView;
            this.filter = filter;
        }

        @Override
        public void onClick(View v) {
            modelsView.setFilter(filter);
        }
    }

    static class ModelActionClickListener implements View.OnClickListener {
        private ModelsView modelsView;
        private ModelInfo model;
        private Handler handler;

        ModelActionClickListener(ModelsView modelsView, ModelInfo model, Handler handler) {
            this.modelsView = modelsView;
            this.model = model;
            this.handler = handler;
        }

        @Override
        public void onClick(View v) {
            ModelManagerModule mm = ModuleManager.getInstance(modelsView.getContext()).getModelManager();
            if (model.installed && !model.active) {
                mm.setActiveModel(model.id);
                modelsView.refresh();
            } else if (!model.installed) {
                mm.installModel(model.id, new ModelInstallCallback(modelsView, handler));
            }
        }
    }

    static class ModelInstallCallback implements ModelManagerModule.InstallCallback {
        private ModelsView modelsView;
        private Handler handler;

        ModelInstallCallback(ModelsView modelsView, Handler handler) {
            this.modelsView = modelsView;
            this.handler = handler;
        }

        @Override
        public void onStart(String modelId) {}

        @Override
        public void onProgress(int progress) {}

        @Override
        public void onComplete(String modelId) {
            handler.post(new RefreshRunnable(modelsView));
        }

        @Override
        public void onError(String modelId, String error) {}
    }

    static class RefreshRunnable implements Runnable {
        private ModelsView modelsView;

        RefreshRunnable(ModelsView modelsView) {
            this.modelsView = modelsView;
        }

        @Override
        public void run() {
            modelsView.refresh();
        }
    }
}
