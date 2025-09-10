# MindInput - AI语音输入法

面向跨境电商从业者的AI增强语音输入法，通过语音输入+AI优化，帮助非母语用户快速生成专业、地道的外语表达。

## 核心价值

- **提高沟通效率**：语音输入比打字快3-5倍
- **提升表达质量**：AI优化让非母语用户也能专业表达
- **降低语言门槛**：让英语一般的人也能自信沟通

## 功能特性

- 🎤 支持中文、英文语音输入
- 🤖 AI智能优化文本表达
- ⌨️ Windows输入法集成
- 💬 悬浮窗实时显示
- ⚡ 流式响应，快速交互

## 快速开始

### 环境要求

- Windows 10/11
- Node.js 18+
- Python 3.8+
- Visual Studio 2019+ (用于输入法编译)

### 安装步骤

1. 克隆项目
```bash
git clone <repository-url>
cd MindInput
```

2. 安装前端依赖
```bash
cd frontend
npm install
```

3. 安装后端依赖
```bash
cd backend
pip install -r requirements.txt
```

4. 配置环境变量
```bash
# 在项目根目录创建 .env 文件
OPENAI_API_KEY=your_openai_api_key
```

5. 启动服务
```bash
# 启动后端服务
cd backend
uvicorn main:app --reload

# 启动前端界面
cd frontend
npm run dev
```

## 使用方法

1. **语音输入**：按下 `Ctrl+Space` 开始录音，松开结束
2. **模板切换**：使用 `Alt+1/2/3` 切换优化模板
3. **确认发送**：按 `Enter` 确认并自动填入当前应用（优先输入AI优化后的英文，若有中文翻译会作为参考显示）
4. **取消操作**：按 `Esc` 取消当前操作

## 优化模板

- **简洁专业**：去除冗余，使用商务词汇
- **礼貌正式**：添加礼貌用语，正式表达
- **自然流畅**：优化语法，提高流畅度

## 项目结构

```
MindInput/
├── frontend/          # Electron悬浮窗界面
├── backend/           # FastAPI后端服务
├── input-method/      # Windows TSF输入法
├── shared/            # 共享工具和类型
└── docs/             # 项目文档
```

## 开发计划

- [x] 项目初始化和架构设计
- [ ] Windows输入法框架搭建
- [ ] 悬浮窗UI开发
- [ ] 语音录制功能
- [ ] API集成和流式响应
- [ ] 快捷键和自动填入
- [ ] 测试和优化

## 许可证

MIT License