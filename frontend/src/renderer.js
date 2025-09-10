/**
 * Renderer Process
 * Handles UI interactions and voice processing
 */

class MindInputUI {
    constructor() {
        this.currentTemplate = 'concise_professional';
        this.isRecording = false;
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.apiBaseUrl = 'http://127.0.0.1:8000';
        
        this.templates = {
            'concise_professional': '简洁专业',
            'polite_formal': '礼貌正式',
            'natural_fluent': '自然流畅'
        };
        
        this.elements = {
            templateIndicator: document.getElementById('templateIndicator'),
            originalText: document.getElementById('originalText'),
            optimizedText: document.getElementById('optimizedText'),
            chineseTranslation: document.getElementById('chineseTranslation'),
            translationSection: document.getElementById('translationSection'),
            statusText: document.getElementById('statusText')
        };
        
        // Debug: Check if all elements are found
        console.log('Elements initialized:', this.elements);
        Object.keys(this.elements).forEach(key => {
            if (!this.elements[key]) {
                console.error(`Element not found: ${key}`);
            }
        });
        
        this.initializeEventListeners();
        this.loadCurrentTemplate();
    }
    
    async initializeEventListeners() {
        // Electron IPC event listeners
        window.electronAPI.onStartRecording(() => {
            this.startRecording();
        });
        
        window.electronAPI.onStopRecording(() => {
            this.stopRecording();
        });
        
        window.electronAPI.onSwitchTemplate((template) => {
            this.switchTemplate(template);
        });
        
        window.electronAPI.onConfirmText(() => {
            this.confirmText();
        });
        
        window.electronAPI.onCancelInput(() => {
            this.cancelInput();
        });
    }
    
    async loadCurrentTemplate() {
        try {
            this.currentTemplate = await window.electronAPI.getCurrentTemplate();
            this.updateTemplateIndicator();
        } catch (error) {
            console.error('Failed to load current template:', error);
        }
    }
    
    updateTemplateIndicator() {
        const templateName = this.templates[this.currentTemplate] || '未知模板';
        this.elements.templateIndicator.textContent = templateName;
    }
    
    updateStatus(status, className = '') {
        this.elements.statusText.textContent = status;
        this.elements.statusText.className = `status ${className}`;
    }
    
    async startRecording() {
        if (this.isRecording) return;
        
        try {
            this.updateStatus('正在录音...', 'recording');
            this.elements.originalText.textContent = '正在录音，请说话...';
            this.elements.optimizedText.textContent = '等待录音完成...';
            
            // Request microphone access
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    sampleRate: 16000,
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true
                }
            });
            
            this.audioChunks = [];
            this.mediaRecorder = new MediaRecorder(stream, {
                mimeType: 'audio/webm;codecs=opus'
            });
            
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };
            
            this.mediaRecorder.onstop = () => {
                this.processAudioData();
                stream.getTracks().forEach(track => track.stop());
            };
            
            this.mediaRecorder.start();
            this.isRecording = true;
            
        } catch (error) {
            console.error('Failed to start recording:', error);
            this.updateStatus('录音失败', 'error');
            this.elements.originalText.textContent = '录音失败，请检查麦克风权限';
        }
    }
    
    stopRecording() {
        if (!this.isRecording || !this.mediaRecorder) return;
        
        this.updateStatus('处理中...', 'processing');
        this.mediaRecorder.stop();
        this.isRecording = false;
    }
    
    async processAudioData() {
        try {
            // Create audio blob
            const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
            
            if (audioBlob.size === 0) {
                throw new Error('No audio data recorded');
            }
            
            // Send to backend for processing
            await this.sendAudioToBackend(audioBlob);
            
        } catch (error) {
            console.error('Failed to process audio:', error);
            this.updateStatus('处理失败', 'error');
            this.elements.originalText.textContent = '音频处理失败';
            this.elements.optimizedText.textContent = '请重试';
        }
    }
    
    async sendAudioToBackend(audioBlob) {
        try {
            const formData = new FormData();
            formData.append('audio', audioBlob, 'recording.webm');
            formData.append('template', this.currentTemplate);
            formData.append('language', 'auto');
            
            const response = await fetch(`${this.apiBaseUrl}/process-voice`, {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error(`API request failed: ${response.status}`);
            }
            
            const result = await response.json();
            
            // Enhanced debugging for translation status
            console.log('=== TRANSLATION DEBUG INFO ===');
            console.log('API Response keys:', Object.keys(result));
            console.log('Has chinese_translation field:', 'chinese_translation' in result);
            console.log('chinese_translation value:', result.chinese_translation);
            console.log('chinese_translation type:', typeof result.chinese_translation);
            console.log('chinese_translation length:', result.chinese_translation ? result.chinese_translation.length : 0);
            console.log('Has optimized_language field:', 'optimized_language' in result);
            console.log('optimized_language value:', result.optimized_language);
            
            // Check if translation contains Chinese characters
            if (result.chinese_translation) {
                const chineseCharPattern = /[\u4e00-\u9fff]/g;
                const chineseChars = result.chinese_translation.match(chineseCharPattern);
                const chineseCharCount = chineseChars ? chineseChars.length : 0;
                console.log('Chinese characters in translation:', chineseCharCount);
                console.log('Translation contains Chinese:', chineseCharCount > 0);
            }
            console.log('=============================');
            
            // Update UI with results
            this.elements.originalText.textContent = result.original_text || '未识别到语音';
            this.elements.optimizedText.textContent = result.optimized_text || '优化失败';
            
            // Handle Chinese translation if available
            const hasValidTranslation = result.chinese_translation && 
                                     result.chinese_translation.trim().length > 0 &&
                                     /[\u4e00-\u9fff]/.test(result.chinese_translation);
            
            console.log('Translation section visibility check:');
            console.log('- Has translation:', !!result.chinese_translation);
            console.log('- Translation not empty:', result.chinese_translation ? result.chinese_translation.trim().length > 0 : false);
            console.log('- Contains Chinese characters:', result.chinese_translation ? /[\u4e00-\u9fff]/.test(result.chinese_translation) : false);
            console.log('- Final decision - show translation:', hasValidTranslation);
            
            if (hasValidTranslation) {
                console.log('✓ Showing valid Chinese translation');
                this.elements.chineseTranslation.textContent = result.chinese_translation;
                this.elements.translationSection.classList.remove('hidden');
                this.updateStatus('就绪 - Enter输入英文，可选择中文翻译', 'ready');
            } else {
                console.log('✗ No valid Chinese translation available');
                if (result.chinese_translation) {
                    console.log('Translation exists but is invalid:', result.chinese_translation);
                }
                this.elements.translationSection.classList.add('hidden');
                this.updateStatus('就绪 - 按Enter确认', 'ready');
            }
            
        } catch (error) {
            console.error('Backend request failed:', error);
            this.updateStatus('服务连接失败', 'error');
            this.elements.originalText.textContent = '无法连接到后端服务';
            this.elements.optimizedText.textContent = '请确保后端服务正在运行';
        }
    }
    
    async switchTemplate(template) {
        try {
            this.currentTemplate = template;
            await window.electronAPI.setTemplate(template);
            this.updateTemplateIndicator();
            
            // Show template change feedback
            const originalStatus = this.elements.statusText.textContent;
            this.updateStatus(`已切换到: ${this.templates[template]}`, 'ready');
            
            setTimeout(() => {
                if (this.elements.statusText.textContent.includes('已切换到')) {
                    this.updateStatus('就绪', '');
                }
            }, 1500);
            
        } catch (error) {
            console.error('Failed to switch template:', error);
        }
    }
    
    async confirmText() {
        // Prioritize optimized text (English) over Chinese translation
        const chineseTranslation = this.elements.chineseTranslation.textContent;
        const optimizedText = this.elements.optimizedText.textContent;
        const isTranslationVisible = !this.elements.translationSection.classList.contains('hidden');
        
        // Choose text to insert: optimized text > Chinese translation
        const textToInsert = (optimizedText && optimizedText !== 'AI优化后的文本将在此显示' && optimizedText !== '优化失败')
            ? optimizedText
            : (isTranslationVisible && chineseTranslation && chineseTranslation !== '中文翻译将在此显示') 
                ? chineseTranslation 
                : optimizedText;
        
        if (textToInsert && textToInsert !== 'AI优化后的文本将在此显示' && textToInsert !== '优化失败') {
            try {
                // Use text insertion API
                const insertSuccess = await window.electronAPI.insertText(textToInsert);
                
                // Immediately hide window to prevent duplicate input
                await window.electronAPI.hideWindow();
                this.resetUI();
                
                if (insertSuccess) {
                    console.log('Text inserted successfully');
                } else {
                    // Fallback to manual clipboard copy
                    await navigator.clipboard.writeText(textToInsert);
                    console.log('Text copied to clipboard');
                }
                
            } catch (error) {
                console.error('Failed to insert text:', error);
                
                // Hide window first, then handle fallback
                await window.electronAPI.hideWindow();
                this.resetUI();
                
                // Fallback to clipboard
                try {
                    await navigator.clipboard.writeText(textToInsert);
                    console.log('Text copied to clipboard as fallback');
                } catch (clipboardError) {
                    console.error('Failed to copy to clipboard:', clipboardError);
                }
            }
        }
    }
    
    async cancelInput() {
        this.resetUI();
        await window.electronAPI.hideWindow();
    }
    
    resetUI() {
        this.elements.originalText.textContent = '按 Ctrl+Space 开始语音输入...';
        this.elements.optimizedText.textContent = 'AI优化后的文本将在此显示';
        this.elements.chineseTranslation.textContent = '中文翻译将在此显示';
        this.elements.translationSection.classList.add('hidden');
        this.updateStatus('就绪', '');
        
        // Stop any ongoing recording
        if (this.isRecording && this.mediaRecorder) {
            this.mediaRecorder.stop();
            this.isRecording = false;
        }
    }
}

// Initialize the UI when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new MindInputUI();
});