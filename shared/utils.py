"""
Shared utilities for MindInput project
"""
import json
import logging
import time
from typing import Any, Dict, Optional
from pathlib import Path


def setup_logging(name: str, level: int = logging.INFO) -> logging.Logger:
    """Setup logging configuration"""
    logger = logging.getLogger(name)
    logger.setLevel(level)
    
    if not logger.handlers:
        handler = logging.StreamHandler()
        formatter = logging.Formatter(
            '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
        )
        handler.setFormatter(formatter)
        logger.addHandler(handler)
    
    return logger


def load_config(config_path: str) -> Dict[str, Any]:
    """Load configuration from JSON file"""
    try:
        with open(config_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return {}
    except json.JSONDecodeError as e:
        logging.error(f"Error parsing config file {config_path}: {e}")
        return {}


def save_config(config: Dict[str, Any], config_path: str) -> bool:
    """Save configuration to JSON file"""
    try:
        Path(config_path).parent.mkdir(parents=True, exist_ok=True)
        with open(config_path, 'w', encoding='utf-8') as f:
            json.dump(config, f, indent=2, ensure_ascii=False)
        return True
    except Exception as e:
        logging.error(f"Error saving config to {config_path}: {e}")
        return False


def measure_time(func):
    """Decorator to measure function execution time"""
    def wrapper(*args, **kwargs):
        start_time = time.time()
        result = func(*args, **kwargs)
        end_time = time.time()
        execution_time = end_time - start_time
        logging.debug(f"{func.__name__} executed in {execution_time:.3f} seconds")
        return result
    return wrapper


def validate_audio_data(audio_data: bytes, max_size_mb: int = 25) -> bool:
    """Validate audio data for processing"""
    if not audio_data:
        return False
    
    # Check file size (OpenAI Whisper has 25MB limit)
    size_mb = len(audio_data) / (1024 * 1024)
    if size_mb > max_size_mb:
        logging.warning(f"Audio file too large: {size_mb:.2f}MB > {max_size_mb}MB")
        return False
    
    return True


def truncate_text(text: str, max_length: int = 1000) -> str:
    """Truncate text to maximum length"""
    if len(text) <= max_length:
        return text
    return text[:max_length] + "..."


def clean_text(text: str) -> str:
    """Clean and normalize text"""
    if not text:
        return ""
    
    # Remove extra whitespace
    text = " ".join(text.split())
    
    # Remove common transcription artifacts
    artifacts = ["[音乐]", "[笑声]", "[噪音]", "[Music]", "[Laughter]", "[Noise]"]
    for artifact in artifacts:
        text = text.replace(artifact, "")
    
    return text.strip()


class PerformanceTimer:
    """Context manager for measuring performance"""
    
    def __init__(self, operation_name: str):
        self.operation_name = operation_name
        self.start_time = None
        self.end_time = None
    
    def __enter__(self):
        self.start_time = time.time()
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        self.end_time = time.time()
        duration = self.end_time - self.start_time
        logging.info(f"{self.operation_name} completed in {duration:.3f}s")
    
    @property
    def duration(self) -> Optional[float]:
        """Get the measured duration"""
        if self.start_time and self.end_time:
            return self.end_time - self.start_time
        return None