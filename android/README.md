# Claude Code - Local AI (Android)

## 概述

Claude Code - Local AI 是一款支持本地AI引擎的Android应用，提供终端TUI和图形化GUI两种界面模式。

## 功能特性

- 🧠 **本地AI引擎**: 集成Ollama，所有推理在设备本地运行
- 🔒 **完全离线**: 无需联网，保护隐私
- 💻 **终端TUI**: 完整的命令行界面，支持所有Claude Code功能
- 🌐 **图形GUI**: WebView-based图形界面，易于使用
- 📱 **Android优化**: 针对移动设备优化的性能和体验

## 安装方式

### 方式一：Termux安装（推荐）

1. 安装 [Termux](https://f-droid.org/packages/com.termux/) 应用
2. 打开Termux，运行以下命令：

```bash
# 更新包管理器
pkg update && pkg upgrade -y

# 安装依赖
pkg install -y bun git ollama

# 启动Ollama服务
ollama serve &

# 下载模型（可选）
ollama pull llama3.2

# 克隆或复制项目
git clone <repo-url>
cd claude-code-local

# 安装依赖
bun install

# 启动终端模式
bun run android

# 或启动GUI模式
bun run gui
```

### 方式二：WebView APK

1. 安装 `ClaudeCodeLocalAI.apk`
2. 首次启动会自动配置环境
3. 在设置中配置Ollama地址

## 使用方法

### 终端模式 (TUI)

```bash
bun run android
```

常用命令：
- `/ollama status` - 检查Ollama状态
- `/ollama list` - 列出本地模型
- `/ollama pull <model>` - 下载模型
- `/ollama recommend` - 推荐模型
- `/ollama use` - 切换到Ollama provider
- `/model <name>` - 切换模型
- `/provider` - 切换provider

### GUI模式

```bash
bun run gui
```

然后在浏览器中打开 `http://localhost:3000`

## 推荐模型

根据设备性能选择合适的模型：

| 模型 | 大小 | 内存需求 | 推荐设备 |
|------|------|----------|----------|
| llama3.2:1b | ~1GB | 2GB+ | 入门级手机 |
| phi3 | ~2GB | 4GB+ | 中端手机 |
| llama3.2:3b | ~2GB | 4GB+ | 中端手机 |
| gemma2:2b | ~2GB | 4GB+ | 中端手机 |
| mistral:7b | ~4GB | 8GB+ | 旗舰手机 |
| llama3.1:8b | ~5GB | 10GB+ | 旗舰手机 |

## 系统要求

- Android 7.0+ (API 24+)
- 至少4GB RAM（推荐8GB+）
- 至少5GB存储空间
- Termux应用（终端模式）

## 构建APK

```bash
cd android
./build.sh
```

## 故障排除

### Ollama无法启动

```bash
# 检查是否安装
which ollama

# 手动启动
ollama serve &

# 检查端口
curl http://localhost:11434/api/tags
```

### 内存不足

- 使用更小的模型（如llama3.2:1b或phi3）
- 关闭其他应用
- 在Termux中设置：`ulimit -s unlimited`

### 性能优化

- 使用量化模型（Q4_K_M, Q5_K_M）
- 减少context window大小
- 确保设备充电状态
