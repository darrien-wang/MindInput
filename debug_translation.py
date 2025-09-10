#!/usr/bin/env python3
"""
Debug script for Chinese translation issues
Run this to test translation functionality independently
"""
import sys
from pathlib import Path

# Add backend to path
sys.path.append(str(Path(__file__).parent / "backend"))

from utils import debug_translation_status

def test_translation_debug():
    """Test the translation debug utility with various inputs"""
    
    test_cases = [
        ("", "Empty string"),
        ("   ", "Whitespace only"),
        ("Hello world", "English text"),
        ("你好世界", "Chinese text"),
        ("Hello 你好", "Mixed text"),
        ("123456", "Numbers only"),
        ("!@#$%^", "Symbols only"),
        ("This is a test", "Longer English"),
        ("这是一个测试", "Longer Chinese"),
    ]
    
    print("=== TRANSLATION DEBUG TEST ===")
    for text, description in test_cases:
        debug_info = debug_translation_status(text)
        print(f"\n{description}:")
        print(f"  Text: '{text}'")
        print(f"  Status: {debug_info['status']}")
        print(f"  Valid: {debug_info['valid']}")
        print(f"  Chinese chars: {debug_info['chinese_char_count']}")
        print(f"  Length: {debug_info['length']}")
        print(f"  Contains Chinese: {debug_info['contains_chinese']}")

if __name__ == "__main__":
    test_translation_debug()