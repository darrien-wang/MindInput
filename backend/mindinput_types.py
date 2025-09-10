"""
Shared type definitions for MindInput project
"""
from enum import Enum
from dataclasses import dataclass
from typing import Optional, Dict, Any
import json


class OptimizationTemplate(Enum):
    """AI optimization templates"""
    CONCISE_PROFESSIONAL = "concise_professional"  # 简洁专业
    POLITE_FORMAL = "polite_formal"                # 礼貌正式  
    NATURAL_FLUENT = "natural_fluent"              # 自然流畅


class VoiceInputState(Enum):
    """Voice input states"""
    IDLE = "idle"
    RECORDING = "recording"
    PROCESSING = "processing"
    OPTIMIZING = "optimizing"
    READY = "ready"
    ERROR = "error"


@dataclass
class VoiceInputRequest:
    """Request for voice input processing"""
    audio_data: bytes
    template: OptimizationTemplate
    source_language: str = "auto"  # auto, zh, en
    target_language: str = "en"


@dataclass
class VoiceInputResponse:
    """Response from voice input processing"""
    original_text: str
    optimized_text: str
    template: OptimizationTemplate
    confidence: float
    processing_time: float
    chinese_translation: Optional[str] = None
    optimized_language: Optional[str] = None
    error: Optional[str] = None


@dataclass
class UIState:
    """UI state for floating window"""
    state: VoiceInputState
    original_text: str = ""
    optimized_text: str = ""
    current_template: OptimizationTemplate = OptimizationTemplate.CONCISE_PROFESSIONAL
    position: tuple[int, int] = (100, 100)
    size: tuple[int, int] = (400, 200)
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization"""
        return {
            "state": self.state.value,
            "original_text": self.original_text,
            "optimized_text": self.optimized_text,
            "current_template": self.current_template.value,
            "position": self.position,
            "size": self.size
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "UIState":
        """Create from dictionary"""
        return cls(
            state=VoiceInputState(data.get("state", "idle")),
            original_text=data.get("original_text", ""),
            optimized_text=data.get("optimized_text", ""),
            current_template=OptimizationTemplate(data.get("current_template", "concise_professional")),
            position=tuple(data.get("position", [100, 100])),
            size=tuple(data.get("size", [400, 200]))
        )


# Template configurations
OPTIMIZATION_PROMPTS = {
    OptimizationTemplate.CONCISE_PROFESSIONAL: {
        "name": "简洁专业",
        "description": "去除冗余，商务用词",
        "prompt": """Task: Transform casual speech into concise business communication
Rules:
1. Remove filler words (um, uh, like, you know)
2. Eliminate redundancy
3. Use professional vocabulary
4. Keep the core message intact
5. Reduce to 40-60% of original length

Input: {input_text}
Output:"""
    },
    
    OptimizationTemplate.POLITE_FORMAL: {
        "name": "礼貌正式", 
        "description": "添加礼貌用语，正式表达",
        "prompt": """Task: Convert direct speech into polite formal expression
Rules:
1. Add appropriate greetings and closings
2. Use indirect requests (Could you... instead of Do...)
3. Include courtesy phrases
4. Maintain professional tone
5. Preserve all original information

Input: {input_text}
Output:"""
    },
    
    OptimizationTemplate.NATURAL_FLUENT: {
        "name": "自然流畅",
        "description": "优化语法，提高流畅度", 
        "prompt": """Task: Improve grammar and fluency while keeping natural tone
Rules:
1. Fix grammar errors
2. Improve sentence structure
3. Ensure smooth transitions
4. Keep conversational style
5. Don't over-formalize

Input: {input_text}
Output:"""
    }
}


# Keyboard shortcuts
SHORTCUTS = {
    "VOICE_INPUT": "ctrl+space",
    "TEMPLATE_1": "alt+1", 
    "TEMPLATE_2": "alt+2",
    "TEMPLATE_3": "alt+3",
    "CONFIRM": "enter",
    "CANCEL": "escape"
}


# API configuration
API_CONFIG = {
    "whisper": {
        "model": "whisper-1",
        "response_format": "json",
        "temperature": 0.0
    },
    "gpt": {
        "model": "gpt-3.5-turbo",
        "temperature": 0.7,
        "max_tokens": 500,
        "stream": True
    }
}