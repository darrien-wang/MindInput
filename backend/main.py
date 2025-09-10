"""
MindInput Backend Service
FastAPI server for handling voice input and AI optimization
"""
import os
import logging
from typing import AsyncGenerator
from pathlib import Path
import sys

# Add shared module to path
sys.path.append(str(Path(__file__).parent.parent / "shared"))

from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import openai

from mindinput_types import OptimizationTemplate, VoiceInputRequest, VoiceInputResponse, OPTIMIZATION_PROMPTS
from utils import setup_logging, PerformanceTimer, validate_audio_data, clean_text, debug_translation_status
import re

# Load environment variables
load_dotenv()

# Setup logging
logger = setup_logging(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="MindInput API",
    description="AI-enhanced voice input service",
    version="1.0.0"
)

# CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize OpenAI client
openai_client = openai.AsyncOpenAI(
    api_key=os.getenv("OPENAI_API_KEY")
)

def detect_language(text: str) -> str:
    """
    Improved language detection based on character patterns
    Returns 'zh' for Chinese, 'en' for English
    """
    if not text or not text.strip():
        return 'en'  # Default to English for empty text
    
    # Count Chinese characters (CJK)
    chinese_chars = len(re.findall(r'[\u4e00-\u9fff]', text))
    # Count English letters
    english_chars = len(re.findall(r'[a-zA-Z]', text))
    # Count total meaningful characters (excluding spaces and punctuation)
    meaningful_chars = len(re.findall(r'[a-zA-Z\u4e00-\u9fff]', text))
    
    # If has Chinese characters, consider it Chinese
    if chinese_chars > 0:
        return 'zh'
    # If has English letters and meaningful content, consider it English
    elif english_chars > 0 and meaningful_chars >= 3:
        return 'en'
    # For very short text or edge cases, default to English to ensure translation
    else:
        return 'en'

async def translate_to_chinese(text: str) -> str:
    """
    Translate English text to Chinese using OpenAI
    """
    try:
        response = await openai_client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {
                    "role": "system", 
                    "content": "You are a professional translator. Translate the following English text to natural, fluent Chinese. Only return the translation, no explanations."
                },
                {
                    "role": "user", 
                    "content": f"Translate this to Chinese: {text}"
                }
            ],
            temperature=0.3,
            max_tokens=500
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f"Translation error: {str(e)}")
        return text  # Return original text if translation fails


@app.on_event("startup")
async def startup_event():
    """Initialize services on startup"""
    logger.info("Starting MindInput backend service...")
    
    # Verify OpenAI API key
    if not os.getenv("OPENAI_API_KEY"):
        logger.error("OPENAI_API_KEY environment variable not set")
        raise RuntimeError("OpenAI API key is required")
    
    logger.info("Backend service started successfully")


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "mindinput-backend"}


@app.post("/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: str = Form("auto")
):
    """
    Transcribe audio using OpenAI Whisper
    """
    try:
        with PerformanceTimer("Audio transcription"):
            # Read audio data
            audio_data = await audio.read()
            
            # Validate audio data
            if not validate_audio_data(audio_data):
                raise HTTPException(status_code=400, detail="Invalid audio data")
            
            # Call Whisper API
            response = await openai_client.audio.transcriptions.create(
                model="whisper-1",
                file=(audio.filename or "audio.wav", audio_data, audio.content_type),
                response_format="json",
                language=None if language == "auto" else language,
                temperature=0.0
            )
            
            # Clean and return transcribed text
            transcribed_text = clean_text(response.text)
            logger.info(f"Transcribed text: {transcribed_text[:100]}...")
            
            return {
                "transcribed_text": transcribed_text,
                "language": response.language if hasattr(response, 'language') else language
            }
            
    except Exception as e:
        logger.error(f"Transcription error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")


@app.post("/optimize")
async def optimize_text(
    text: str = Form(...),
    template: str = Form(OptimizationTemplate.CONCISE_PROFESSIONAL.value)
):
    """
    Optimize text using GPT-3.5-Turbo with streaming response
    """
    try:
        # Validate template
        try:
            optimization_template = OptimizationTemplate(template)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid template: {template}")
        
        # Get prompt template
        prompt_config = OPTIMIZATION_PROMPTS[optimization_template]
        prompt = prompt_config["prompt"].format(input_text=text)
        
        logger.info(f"Optimizing text with template: {optimization_template.value}")
        
        async def generate_optimized_text() -> AsyncGenerator[str, None]:
            try:
                # Call GPT-3.5-Turbo with streaming
                stream = await openai_client.chat.completions.create(
                    model="gpt-3.5-turbo",
                    messages=[
                        {"role": "system", "content": "You are a professional writing assistant."},
                        {"role": "user", "content": prompt}
                    ],
                    temperature=0.7,
                    max_tokens=500,
                    stream=True
                )
                
                async for chunk in stream:
                    if chunk.choices[0].delta.content:
                        content = chunk.choices[0].delta.content
                        # Send each chunk as JSON
                        yield f"data: {{'content': '{content.replace(chr(10), chr(92) + chr(110))}'}}\n\n"
                
                # Send completion signal
                yield f"data: {{'done': true}}\n\n"
                
            except Exception as e:
                logger.error(f"Text optimization error: {str(e)}")
                yield f"data: {{'error': '{str(e)}'}}\n\n"
        
        return StreamingResponse(
            generate_optimized_text(),
            media_type="text/plain",
            headers={"Cache-Control": "no-cache", "Connection": "keep-alive"}
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Optimization error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Optimization failed: {str(e)}")


@app.post("/process-voice")
async def process_voice_input(
    audio: UploadFile = File(...),
    template: str = Form(OptimizationTemplate.CONCISE_PROFESSIONAL.value),
    language: str = Form("auto")
):
    """
    Complete voice input processing: transcribe + optimize
    """
    try:
        with PerformanceTimer("Complete voice processing"):
            # Step 1: Transcribe audio
            audio_data = await audio.read()
            if not validate_audio_data(audio_data):
                raise HTTPException(status_code=400, detail="Invalid audio data")
            
            # Transcription
            transcription_response = await openai_client.audio.transcriptions.create(
                model="whisper-1",
                file=(audio.filename or "audio.wav", audio_data, audio.content_type),
                response_format="json",
                language=None if language == "auto" else language,
                temperature=0.0
            )
            
            original_text = clean_text(transcription_response.text)
            logger.info(f"Transcribed: {original_text[:100]}...")
            
            # Step 2: Optimize text
            try:
                optimization_template = OptimizationTemplate(template)
            except ValueError:
                raise HTTPException(status_code=400, detail=f"Invalid template: {template}")
            
            prompt_config = OPTIMIZATION_PROMPTS[optimization_template]
            prompt = prompt_config["prompt"].format(input_text=original_text)
            
            # Non-streaming optimization for complete response
            optimization_response = await openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a professional writing assistant."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=500,
                stream=False
            )
            
            optimized_text = optimization_response.choices[0].message.content.strip()
            
            # Check if optimized text is in English and translate to Chinese if needed
            optimized_language = detect_language(optimized_text)
            chinese_translation = None
            
            logger.info(f"=== TRANSLATION PROCESS DEBUG ===")
            logger.info(f"Original text: {original_text}")
            logger.info(f"Optimized text: {optimized_text}")
            logger.info(f"Detected language: {optimized_language} for text: {optimized_text[:50]}...")
            logger.info(f"Will translate? {optimized_language == 'en'}")
            
            # Always try to translate if we detect English text
            if optimized_language == 'en':
                logger.info("English text detected, translating to Chinese...")
                chinese_translation = await translate_to_chinese(optimized_text)
                
                # Enhanced translation status logging with debug utility
                translation_debug = debug_translation_status(chinese_translation, optimized_text)
                
                logger.info(f"Translation debug info: {translation_debug}")
                
                if translation_debug["valid"]:
                    translation_status = "VALID"
                    logger.info(f"✓ Valid translation: {translation_debug['sample']}")
                    logger.info(f"  - Chinese characters: {translation_debug['chinese_char_count']}")
                    logger.info(f"  - Total length: {translation_debug['length']} chars")
                else:
                    translation_status = translation_debug["status"]
                    logger.warning(f"✗ Invalid translation: {translation_status}")
                    logger.warning(f"  - Reason: {translation_debug}")
                    chinese_translation = None  # Don't include invalid translations
                
            else:
                logger.info("Non-English text detected, skipping translation")
                logger.info(f"Detected language code: {optimized_language}")
                logger.info(f"Text sample: {optimized_text[:30]}...")
            
            response_data = {
                "original_text": original_text,
                "optimized_text": optimized_text,
                "template": template,
                "language": transcription_response.language if hasattr(transcription_response, 'language') else language
            }
            
            # Add Chinese translation if available
            if chinese_translation:
                response_data["chinese_translation"] = chinese_translation
                response_data["optimized_language"] = optimized_language
                logger.info(f"Chinese translation added to response: {chinese_translation[:50]}...")
            else:
                logger.warning("No Chinese translation to add to response")
            
            return response_data
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Voice processing error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Voice processing failed: {str(e)}")


@app.get("/templates")
async def get_templates():
    """Get available optimization templates"""
    templates = {}
    for template in OptimizationTemplate:
        config = OPTIMIZATION_PROMPTS[template]
        templates[template.value] = {
            "name": config["name"],
            "description": config["description"]
        }
    return templates


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        log_level="info"
    )