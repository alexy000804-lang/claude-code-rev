package com.claudecode.localai.modules;

public class DownloadManager {
    private String mirrorBaseUrl;

    public interface DownloadCallback {
        void onProgress(int progress);
        void onComplete(String path);
        void onError(String error);
    }

    public DownloadManager() {
        this("https://hf-mirror.com");
    }

    public DownloadManager(String mirrorBaseUrl) {
        this.mirrorBaseUrl = mirrorBaseUrl;
    }

    public String buildHuggingFaceUrl(String repository, String filename) {
        return mirrorBaseUrl + "/" + repository + "/resolve/main/" + filename;
    }

    public void downloadFile(String url, String destPath, DownloadCallback callback) {
        new DownloadThread(url, destPath, callback).start();
    }

    public String getMirrorBaseUrl() {
        return mirrorBaseUrl;
    }

    public void setMirrorBaseUrl(String url) {
        this.mirrorBaseUrl = url;
    }

    static class DownloadThread extends Thread {
        private String url;
        private String destPath;
        private DownloadCallback callback;

        public DownloadThread(String url, String destPath, DownloadCallback callback) {
            this.url = url;
            this.destPath = destPath;
            this.callback = callback;
        }

        @Override
        public void run() {
            try {
                simulateDownload();
            } catch (Exception e) {
                callback.onError(e.getMessage());
            }
        }

        private void simulateDownload() {
            int totalSteps = 10;
            for (int i = 0; i <= totalSteps; i++) {
                try {
                    Thread.sleep(200);
                    callback.onProgress(i * 10);
                } catch (InterruptedException e) {
                    callback.onError("Download interrupted");
                    return;
                }
            }
            callback.onComplete(destPath);
        }
    }
}
