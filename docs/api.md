# MindInput API 文档

## 概述

MindInput 后端 API 基于 FastAPI 构建，提供语音转文字和AI文本优化服务。

## 基础信息

- **Base URL**: `http://127.0.0.1:8000`
- **认证**: 无需认证 (开发版本)
- **请求格式**: JSON / Form Data
- **响应格式**: JSON

## API 端点

### 1. 健康检查

检查服务状态。

```http
GET /health
```

**响应示例**:
```json
{
  "status": "healthy",
  "service": "mindinput-backend"
}
```

### 2. 语音转文字

将音频文件转换为文本。

```http
POST /transcribe
```

**请求参数**:
- `audio` (file): 音频文件 (支持格式: WAV, MP3, WebM)
- `language` (string, 可选): 语言代码 ("auto", "zh", "en")，默认 "auto"

**请求示例**:
```bash
curl -X POST "http://127.0.0.1:8000/transcribe" \
  -F "audio=@recording.wav" \
  -F "language=auto"
```

**响应示例**:
```json
{
  "transcribed_text": "你好，这是一段测试语音。",
  "language": "zh"
}
```

### 3. 文本优化

使用AI优化文本表达。

```http
POST /optimize
```

**请求参数**:
- `text` (string): 需要优化的文本
- `template` (string): 优化模板 ("concise_professional", "polite_formal", "natural_fluent")

**请求示例**:
```bash
curl -X POST "http://127.0.0.1:8000/optimize" \
  -F "text=嗯，我想要，呃，询问一下这个产品的价格" \
  -F "template=concise_professional"
```

**响应**: 流式响应 (Server-Sent Events)
```
data: {"content": "I"}
data: {"content": " would"}
data: {"content": " like"}
data: {"content": " to"}
data: {"content": " inquire"}
data: {"content": " about"}
data: {"content": " the"}
data: {"content": " price"}
data: {"content": " of"}
data: {"content": " this"}
data: {"content": " product"}
data: {"content": "."}
data: {"done": true}
```

### 4. 完整语音处理

一次性完成语音转文字和文本优化。

```http
POST /process-voice
```

**请求参数**:
- `audio` (file): 音频文件
- `template` (string): 优化模板
- `language` (string, 可选): 语言代码，默认 "auto"

**请求示例**:
```bash
curl -X POST "http://127.0.0.1:8000/process-voice" \
  -F "audio=@recording.wav" \
  -F "template=polite_formal" \
  -F "language=auto"
```

**响应示例**:
```json
{
  "original_text": "嗯，我想要，呃，询问一下这个产品的价格",
  "optimized_text": "Could you please provide information about the pricing for this product?",
  "template": "polite_formal",
  "language": "zh"
}
```

### 5. 获取模板列表

获取所有可用的优化模板。

```http
GET /templates
```

**响应示例**:
```json
{
  "concise_professional": {
    "name": "简洁专业",
    "description": "去除冗余，商务用词"
  },
  "polite_formal": {
    "name": "礼貌正式",
    "description": "添加礼貌用语，正式表达"
  },
  "natural_fluent": {
    "name": "自然流畅",
    "description": "优化语法，提高流畅度"
  }
}
```

## 优化模板详解

### concise_professional (简洁专业)
- **目标**: 商务沟通
- **特点**: 去除冗余词汇，使用专业术语
- **适用场景**: 商务邮件、工作汇报、客户沟通

### polite_formal (礼貌正式)
- **目标**: 正式场合
- **特点**: 添加礼貌用语，间接表达
- **适用场景**: 客户服务、商务谈判、正式场合

### natural_fluent (自然流畅)
- **目标**: 自然表达
- **特点**: 保持对话感，优化语法
- **适用场景**: 日常沟通、社交媒体、非正式场合

## 错误处理

### 状态码

- `200`: 成功
- `400`: 请求参数错误
- `422`: 请求格式错误
- `500`: 服务器内部错误

### 错误响应格式

```json
{
  "detail": "错误描述信息"
}
```

### 常见错误

#### 400 Bad Request
```json
{
  "detail": "Invalid audio data"
}
```

#### 500 Internal Server Error
```json
{
  "detail": "Transcription failed: API key not configured"
}
```

## 使用限制

### 音频文件限制
- **最大文件大小**: 25MB
- **支持格式**: WAV, MP3, WebM, M4A
- **推荐时长**: < 30秒 (更快的响应速度)

### API调用限制
- **并发请求**: 无限制 (开发版本)
- **请求频率**: 无限制 (开发版本)
- **OpenAI API限制**: 受OpenAI账户配额限制

## 集成示例

### JavaScript (前端)

```javascript
// 语音处理
async function processVoice(audioBlob, template) {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');
  formData.append('template', template);
  
  const response = await fetch('/process-voice', {
    method: 'POST',
    body: formData
  });
  
  return await response.json();
}

// 流式文本优化
async function optimizeTextStream(text, template) {
  const formData = new FormData();
  formData.append('text', text);
  formData.append('template', template);
  
  const response = await fetch('/optimize', {
    method: 'POST',
    body: formData
  });
  
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    
    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');
    
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6));
        if (data.content) {
          console.log(data.content);
        }
        if (data.done) {
          console.log('Stream completed');
        }
      }
    }
  }
}
```

### Python (客户端)

```python
import requests

# 语音处理
def process_voice(audio_file_path, template='concise_professional'):
    with open(audio_file_path, 'rb') as f:
        files = {'audio': f}
        data = {'template': template}
        
        response = requests.post(
            'http://127.0.0.1:8000/process-voice',
            files=files,
            data=data
        )
        
        return response.json()

# 文本优化
def optimize_text(text, template='concise_professional'):
    data = {
        'text': text,
        'template': template
    }
    
    response = requests.post(
        'http://127.0.0.1:8000/optimize',
        data=data,
        stream=True
    )
    
    for line in response.iter_lines():
        if line.startswith(b'data: '):
            data = json.loads(line[6:])
            if data.get('content'):
                print(data['content'], end='')
            if data.get('done'):
                print('\nCompleted')
                break
```

## 开发指南

### 添加新的优化模板

1. 在 `shared/types.py` 中添加新的枚举值
2. 在 `OPTIMIZATION_PROMPTS` 中添加模板配置
3. 更新前端模板列表

### 自定义音频处理

可以通过修改 `/transcribe` 端点来添加:
- 音频预处理
- 语言检测
- 音质增强

### 性能监控

建议在生产环境中添加:
- 请求日志记录
- 性能指标监控
- 错误报告系统

---

*API版本: v1.0.0*
*最后更新: 2024年*