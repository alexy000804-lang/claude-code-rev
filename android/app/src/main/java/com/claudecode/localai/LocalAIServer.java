package com.claudecode.localai;

import android.content.Context;
import android.util.Log;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class LocalAIServer {
    private static final String TAG = "LocalAIServer";
    private static final int DEFAULT_PORT = 3000;

    private final Context context;
    private int port;
    private ServerSocket serverSocket;
    private ExecutorService threadPool;
    private boolean running = false;

    public LocalAIServer(Context context) {
        this.context = context;
        this.port = DEFAULT_PORT;
        this.threadPool = Executors.newCachedThreadPool();
    }

    public int getPort() {
        return port;
    }

    public void start() {
        if (running) return;
        running = true;

        new ServerThread(this).start();
    }

    public void stop() {
        running = false;
        try {
            if (serverSocket != null && !serverSocket.isClosed()) {
                serverSocket.close();
            }
        } catch (IOException e) {
            Log.e(TAG, "Error closing server", e);
        }
        threadPool.shutdown();
    }

    boolean isRunning() { return running; }
    ServerSocket getServerSocket() { return serverSocket; }
    void setServerSocket(ServerSocket ss) { serverSocket = ss; }
    ExecutorService getThreadPool() { return threadPool; }
    Context getContext() { return context; }

    private void handleRequest(Socket socket) {
        try {
            InputStream input = socket.getInputStream();
            OutputStream output = socket.getOutputStream();

            String requestLine = readLine(input);
            if (requestLine == null) {
                socket.close();
                return;
            }

            Log.d(TAG, "Request: " + requestLine);

            String[] parts = requestLine.split(" ");
            if (parts.length < 2) {
                sendError(output, 400, "Bad Request");
                socket.close();
                return;
            }

            String path = parts[1];

            if (path.equals("/") || path.equals("/index.html")) {
                sendHTML(output, getIndexHTML());
            } else {
                sendError(output, 404, "Not Found");
            }

            socket.close();
        } catch (IOException e) {
            Log.e(TAG, "Error handling request", e);
            try {
                socket.close();
            } catch (IOException ignored) {}
        }
    }

    private String readLine(InputStream input) throws IOException {
        StringBuilder sb = new StringBuilder();
        int c;
        while ((c = input.read()) != -1) {
            if (c == '\r') {
                input.read();
                break;
            }
            if (c == '\n') break;
            sb.append((char) c);
        }
        return sb.length() > 0 ? sb.toString() : null;
    }

    private void sendHTML(OutputStream output, String html) throws IOException {
        byte[] data = html.getBytes(StandardCharsets.UTF_8);
        String response = "HTTP/1.1 200 OK\r\n" +
                "Content-Type: text/html; charset=utf-8\r\n" +
                "Content-Length: " + data.length + "\r\n" +
                "Connection: close\r\n" +
                "\r\n";
        output.write(response.getBytes(StandardCharsets.UTF_8));
        output.write(data);
        output.flush();
    }

    private void sendError(OutputStream output, int code, String message) throws IOException {
        String body = "<html><body><h1>" + code + " " + message + "</h1></body></html>";
        byte[] data = body.getBytes(StandardCharsets.UTF_8);
        String response = "HTTP/1.1 " + code + " " + message + "\r\n" +
                "Content-Type: text/html; charset=utf-8\r\n" +
                "Content-Length: " + data.length + "\r\n" +
                "Connection: close\r\n" +
                "\r\n";
        output.write(response.getBytes(StandardCharsets.UTF_8));
        output.write(data);
        output.flush();
    }

    private String getIndexHTML() {
        return "<!DOCTYPE html>\n" +
                "<html>\n" +
                "<head>\n" +
                "<title>Claude Code - Local AI</title>\n" +
                "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n" +
                "<style>\n" +
                "body { font-family: sans-serif; margin: 0; padding: 20px; background: #0f0f0f; color: #e0e0e0; }\n" +
                "h1 { color: #00d4ff; }\n" +
                ".card { background: #1a1a2e; padding: 20px; border-radius: 12px; margin-bottom: 16px; }\n" +
                ".status { color: #4ade80; }\n" +
                "button { background: #00d4ff; color: #0f0f0f; border: none; padding: 12px 24px; border-radius: 8px; font-weight: bold; }\n" +
                "</style>\n" +
                "</head>\n" +
                "<body>\n" +
                "<h1>🧠 Claude Code - Local AI</h1>\n" +
                "<div class=\"card\">\n" +
                "<h2>Welcome!</h2>\n" +
                "<p class=\"status\">✓ Local AI Server Running</p>\n" +
                "<p>This is the Android WebView version of Claude Code with local AI support.</p>\n" +
                "</div>\n" +
                "<div class=\"card\">\n" +
                "<h3>Getting Started</h3>\n" +
                "<p>1. Install Ollama on your device (via Termux)</p>\n" +
                "<p>2. Download a model: <code>ollama pull llama3.2</code></p>\n" +
                "<p>3. Start chatting with your local AI!</p>\n" +
                "</div>\n" +
                "</body>\n" +
                "</html>";
    }

    static class ServerThread extends Thread {
        private LocalAIServer server;

        ServerThread(LocalAIServer server) {
            this.server = server;
        }

        @Override
        public void run() {
            try {
                server.setServerSocket(new ServerSocket(server.port));
                Log.i(TAG, "Local AI server started on port " + server.port);

                while (server.isRunning() && !server.getServerSocket().isClosed()) {
                    try {
                        Socket socket = server.getServerSocket().accept();
                        server.getThreadPool().submit(new RequestHandler(server, socket));
                    } catch (IOException e) {
                        if (server.isRunning()) {
                            Log.e(TAG, "Error accepting connection", e);
                        }
                    }
                }
            } catch (IOException e) {
                Log.e(TAG, "Failed to start server", e);
            }
        }
    }

    static class RequestHandler implements Runnable {
        private LocalAIServer server;
        private Socket socket;

        RequestHandler(LocalAIServer server, Socket socket) {
            this.server = server;
            this.socket = socket;
        }

        @Override
        public void run() {
            server.handleRequest(socket);
        }
    }
}
