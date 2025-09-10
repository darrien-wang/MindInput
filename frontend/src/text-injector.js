/**
 * Text Injection Module for Windows
 * Handles inserting optimized text into active applications
 */

const { clipboard, Notification } = require('electron');
const { spawn } = require('child_process');

class TextInjector {
  constructor() {
    this.originalClipboard = '';
  }

  /**
   * Save current clipboard content
   */
  saveClipboard() {
    try {
      this.originalClipboard = clipboard.readText();
    } catch (error) {
      console.warn('Failed to save clipboard:', error);
      this.originalClipboard = '';
    }
  }

  /**
   * Restore original clipboard content
   */
  restoreClipboard() {
    try {
      if (this.originalClipboard !== undefined) {
        clipboard.writeText(this.originalClipboard);
      }
    } catch (error) {
      console.warn('Failed to restore clipboard:', error);
    }
  }

  /**
   * Copy text to clipboard and show notification
   * @param {string} text - Text to copy
   */
  async copyToClipboard(text) {
    if (!text || text.trim() === '') {
      console.warn('No text to copy');
      return false;
    }

    try {
      // Save current clipboard
      this.saveClipboard();

      // Copy text to clipboard
      clipboard.writeText(text);

      // Show notification
      this.showNotification('Text copied to clipboard', 
        `"${text.substring(0, 50)}${text.length > 50 ? '...' : ''}" - Press Ctrl+V to paste`);

      // Restore original clipboard after a delay
      setTimeout(() => {
        this.restoreClipboard();
      }, 30000); // 30 seconds should be enough time to paste

      console.log('Text copied to clipboard:', text.substring(0, 50) + '...');
      return true;

    } catch (error) {
      console.error('Failed to copy text:', error);
      this.restoreClipboard(); // Try to restore clipboard on error
      return false;
    }
  }

  /**
   * Show system notification
   * @param {string} title - Notification title
   * @param {string} body - Notification body
   */
  showNotification(title, body) {
    try {
      new Notification({
        title: title,
        body: body,
        icon: null, // You can add an icon path here later
        silent: false,
        timeoutType: 'default'
      }).show();
    } catch (error) {
      console.warn('Failed to show notification:', error);
    }
  }

  /**
   * Send Ctrl+V using PowerShell SendKeys
   * @returns {Promise<boolean>}
   */
  async sendCtrlV() {
    return new Promise((resolve) => {
      const powershellScript = `
        Add-Type -AssemblyName System.Windows.Forms
        [System.Windows.Forms.SendKeys]::SendWait("^v")
      `;
      
      const child = spawn('powershell', ['-Command', powershellScript], {
        windowsHide: true
      });
      
      child.on('close', (code) => {
        resolve(code === 0);
      });
      
      child.on('error', (error) => {
        console.error('PowerShell SendKeys error:', error);
        resolve(false);
      });
    });
  }

  /**
   * Insert text directly into active window using clipboard + paste
   * @param {string} text - Text to insert
   */
  async insertTextDirect(text) {
    if (!text || text.trim() === '') {
      console.warn('No text to insert');
      return false;
    }

    try {
      // Save current clipboard
      this.saveClipboard();

      // Copy text to clipboard
      clipboard.writeText(text);

      // Small delay to ensure clipboard is updated
      await new Promise(resolve => setTimeout(resolve, 100));

      // Send Ctrl+V to paste
      const success = await this.sendCtrlV();

      if (success) {
        // Show success notification
        this.showNotification('Text inserted successfully', 
          `"${text.substring(0, 50)}${text.length > 50 ? '...' : ''}" has been inserted`);

        // Restore original clipboard after a delay
        setTimeout(() => {
          this.restoreClipboard();
        }, 5000); // 5 seconds should be enough

        console.log('Text inserted directly:', text.substring(0, 50) + '...');
        return true;
      } else {
        throw new Error('Failed to send Ctrl+V');
      }

    } catch (error) {
      console.error('Failed to insert text directly:', error);
      // Fallback to clipboard method
      return await this.copyToClipboard(text);
    }
  }

  /**
   * Main text insertion method - tries direct insertion first
   * @param {string} text - Text to insert
   */
  async insertText(text) {
    return await this.insertTextDirect(text);
  }

  /**
   * Smart text insertion (same as copyToClipboard for now)
   * @param {string} text - Text to insert
   * @param {string} method - Method (ignored for now)
   */
  async smartInsert(text, method = 'clipboard') {
    return await this.copyToClipboard(text);
  }
}

module.exports = TextInjector;