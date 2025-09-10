# MindInput 安装和设置指南

## 系统要求

- **操作系统**: Windows 10/11 (64位)
- **Node.js**: 18.0 或更高版本
- **Python**: 3.8 或更高版本
- **麦克风**: 支持音频录制的麦克风设备

## 安装步骤

### 1. 环境准备

#### 安装 Node.js
1. 访问 [Node.js官网](https://nodejs.org/)
2. 下载并安装 LTS 版本
3. 验证安装：
```bash
node --version
npm --version
```

#### 安装 Python
1. 访问 [Python官网](https://python.org/)
2. 下载并安装 Python 3.8+
3. 验证安装：
```bash
python --version
pip --version
```

### 2. 项目设置

#### 克隆项目
```bash
git clone <repository-url>
cd MindInput
```

#### 后端设置
```bash
cd backend
pip install -r requirements.txt
```

#### 前端设置
```bash
cd ../frontend
npm install
```

### 3. 配置环境变量

在项目根目录创建 `.env` 文件：
```bash
# 复制示例配置文件
cp backend/.env.example .env
```

编辑 `.env` 文件，添加您的 OpenAI API Key：
```bash
OPENAI_API_KEY=your_openai_api_key_here
```

### 4. 获取 OpenAI API Key

1. 访问 [OpenAI官网](https://platform.openai.com/)
2. 注册或登录账户
3. 进入 API Keys 页面
4. 创建新的 API Key
5. 复制并保存到 `.env` 文件中

## 运行项目

### 开发模式

#### 启动后端服务
```bash
cd backend
uvicorn main:app --reload
```
后端服务将在 `http://127.0.0.1:8000` 启动

#### 启动前端界面
打开新的终端窗口：
```bash
cd frontend
npm run dev
```

### 生产模式

#### 构建前端
```bash
cd frontend
npm run build
npm run package
```

## 使用方法

### 基本操作

1. **启动语音输入**: 按 `Ctrl+Space` 开始录音
2. **结束录音**: 再次按 `Ctrl+Space` 结束录音并开始处理
3. **确认文本**: 按 `Enter` 确认并输入优化后的文本（优先输入AI优化后的英文，中文翻译仅作为参考显示）
4. **取消操作**: 按 `Esc` 取消当前操作并隐藏窗口

### 模板切换

- `Alt+1`: 简洁专业模式
- `Alt+2`: 礼貌正式模式  
- `Alt+3`: 自然流畅模式

### 悬浮窗操作

- **移动窗口**: 拖动窗口顶部区域
- **调整大小**: 拖动窗口边缘
- **保持置顶**: 窗口默认保持在最前端

## 故障排除

### 常见问题

#### 1. 麦克风权限问题
**症状**: 录音失败，提示权限错误
**解决方案**:
- Windows: 设置 → 隐私 → 麦克风 → 允许应用访问麦克风
- 确保浏览器/Electron 有麦克风权限

#### 2. API连接失败
**症状**: 显示"服务连接失败"
**解决方案**:
- 确认后端服务正在运行 (`uvicorn main:app --reload`)
- 检查防火墙设置，确保端口8000可访问
- 验证网络连接

#### 3. OpenAI API错误
**症状**: 转录或优化失败
**解决方案**:
- 验证 API Key 是否正确设置
- 检查 OpenAI 账户余额
- 确认 API 限制和配额

#### 4. 音频格式不支持
**症状**: 录音文件无法处理
**解决方案**:
- 确保使用支持的音频格式 (WebM/WAV)
- 检查录音时长 (< 25MB)
- 尝试重新录音

### 日志查看

#### 后端日志
后端服务运行时会在终端显示详细日志

#### 前端日志
1. 在Electron窗口中按 `F12` 打开开发者工具
2. 查看 Console 标签页中的日志信息

### 性能优化

#### 提高识别准确率
- 在安静环境中录音
- 清晰发音，适中语速
- 避免背景噪音

#### 提高响应速度
- 使用稳定的网络连接
- 保持较短的录音时长（推荐 < 30秒）
- 关闭不必要的后台应用

## 卸载

### 停止服务
1. 在终端中按 `Ctrl+C` 停止后端服务
2. 关闭 Electron 应用

### 删除文件
```bash
# 删除项目目录
rm -rf MindInput

# 删除Node.js依赖（可选）
# 如果不再使用Node.js，可以从系统中卸载

# 删除Python依赖（可选）
pip uninstall -r backend/requirements.txt
```

## 技术支持

如遇到其他问题，请：
1. 查看项目文档
2. 检查 GitHub Issues
3. 联系开发团队

---

*更新时间: 2024年*