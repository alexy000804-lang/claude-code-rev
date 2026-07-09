package com.claudecode.localai;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.claudecode.localai.modules.ModuleManager;

public class MainActivity extends Activity {
    private LinearLayout tabContent;
    private LinearLayout tabBar;
    private int currentTab = 0;
    private ChatView chatView;
    private ModelsView modelsView;
    private SettingsView settingsView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        ModuleManager.getInstance(this);

        LinearLayout mainLayout = new LinearLayout(this);
        mainLayout.setOrientation(LinearLayout.VERTICAL);
        mainLayout.setBackgroundColor(0xFF0F0F1A);
        mainLayout.setLayoutParams(new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.MATCH_PARENT
        ));

        tabBar = new LinearLayout(this);
        tabBar.setOrientation(LinearLayout.HORIZONTAL);
        tabBar.setBackgroundColor(0xFF1A1A2E);
        tabBar.setPadding(0, 8, 0, 8);
        LinearLayout.LayoutParams tabBarParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        tabBar.setLayoutParams(tabBarParams);

        String[] tabNames = {"💬 Chat", "📦 Models", "⚙️ Settings"};
        for (int i = 0; i < tabNames.length; i++) {
            Button tabBtn = new Button(this);
            tabBtn.setText(tabNames[i]);
            tabBtn.setTextSize(12);
            tabBtn.setTextColor(i == 0 ? 0xFF0F0F0F : 0xFFFFFFFF);
            tabBtn.setBackgroundColor(i == 0 ? 0xFF00D4FF : 0x00000000);
            tabBtn.setOnClickListener(new TabButtonClickListener(this, i));
            LinearLayout.LayoutParams btnParams = new LinearLayout.LayoutParams(
                0,
                LinearLayout.LayoutParams.WRAP_CONTENT,
                1
            );
            tabBtn.setPadding(8, 12, 8, 12);
            tabBtn.setLayoutParams(btnParams);
            tabBar.addView(tabBtn);
        }

        tabContent = new LinearLayout(this);
        tabContent.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams contentParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            0,
            1
        );
        tabContent.setLayoutParams(contentParams);

        mainLayout.addView(tabBar);
        mainLayout.addView(tabContent);

        setContentView(mainLayout);

        chatView = new ChatView(this);
        modelsView = new ModelsView(this);
        settingsView = new SettingsView(this);

        switchTab(0);
    }

    void switchTab(int index) {
        currentTab = index;
        tabContent.removeAllViews();

        switch (index) {
            case 0:
                tabContent.addView(chatView.getView());
                break;
            case 1:
                tabContent.addView(modelsView.getView());
                modelsView.refresh();
                break;
            case 2:
                tabContent.addView(settingsView.getView());
                break;
        }

        updateTabButtons(index);
    }

    private void updateTabButtons(int activeIndex) {
        for (int i = 0; i < tabBar.getChildCount(); i++) {
            Button btn = (Button) tabBar.getChildAt(i);
            btn.setBackgroundColor(i == activeIndex ? 0xFF00D4FF : 0x00000000);
            btn.setTextColor(i == activeIndex ? 0xFF0F0F0F : 0xFFFFFFFF);
        }
    }

    @Override
    protected void onDestroy() {
        ModuleManager.getInstance(this).shutdownAll();
        super.onDestroy();
    }

    static class TabButtonClickListener implements View.OnClickListener {
        private MainActivity activity;
        private int index;

        TabButtonClickListener(MainActivity activity, int index) {
            this.activity = activity;
            this.index = index;
        }

        @Override
        public void onClick(View v) {
            activity.switchTab(index);
        }
    }
}
