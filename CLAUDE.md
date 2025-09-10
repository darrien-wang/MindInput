# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**MindInput** is an AI-enhanced voice input method targeting cross-border e-commerce professionals. The system combines voice input with AI optimization to help non-native speakers generate professional, native-like foreign language expressions.

### Core Features
- Voice input (Chinese/English) using OpenAI Whisper
- AI text optimization using GPT-3.5-Turbo
- Windows input method (TSF framework)
- Electron-based floating window UI
- FastAPI backend service

## Architecture

```
MindInput/
├── frontend/           # Electron floating window UI
├── backend/           # FastAPI service
├── input-method/      # Windows TSF input method
├── shared/            # Shared utilities and types
└── docs/             # Documentation
```

## Development Commands

### Frontend (Electron)
```bash
cd frontend
npm install
npm run dev          # Development mode
npm run build        # Build for production
npm run package      # Package for distribution
```

### Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload    # Development server
```

### Input Method (C++)
```bash
cd input-method
# Build using Visual Studio or MSBuild
```

## Key Components

### 1. Voice Input Flow
1. User presses Ctrl+Space to start recording
2. Audio captured and sent to Whisper API
3. Transcribed text displayed in floating window
4. AI optimization applied using selected template
5. Optimized text auto-filled into active application

### 2. AI Optimization Templates
- **简洁专业**: Concise business communication
- **礼貌正式**: Polite formal expression  
- **自然流畅**: Natural fluency improvement

### 3. Keyboard Shortcuts
- `Ctrl+Space`: Start/stop voice input
- `Alt+1/2/3`: Switch optimization templates
- `Enter`: Confirm and send
- `Esc`: Cancel

## API Integration

### OpenAI APIs
- **Whisper**: Speech-to-text conversion
- **GPT-3.5-Turbo**: Text optimization with streaming response

### Environment Variables
```bash
OPENAI_API_KEY=your_api_key_here
```

## Development Notes

- TSF input method requires Windows SDK
- Electron app runs as separate process from input method
- IPC communication between components via named pipes/sockets
- All AI processing happens server-side for consistency
- Floating window must remain responsive during API calls

## Performance Targets

- Voice recognition latency: < 500ms
- AI optimization first token: < 1s
- Complete optimization: < 3s
- Speech recognition accuracy: > 95%