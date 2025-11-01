// Global State
let uploadedFile = null;
let placeholders = {};
let filledData = {};
let currentPlaceholderIndex = 0;
let docContent = '';
let originalDocumentBuffer = null;
let validationErrors = {};

// Constants
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_EXTENSIONS = ['.docx'];

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    setupKeyboardShortcuts();
});

// Event Listeners
let eventListenersSetup = false;
function setupEventListeners() {
    if (eventListenersSetup) return; // Prevent duplicate listeners
    eventListenersSetup = true;
    
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');

    uploadArea.addEventListener('click', (e) => {
        // Don't trigger if clicking the button directly
        if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
            return;
        }
        fileInput.click();
    });
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    fileInput.addEventListener('change', handleFileSelect);
}

// Drag and Drop Handlers
function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    document.getElementById('uploadArea').classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    document.getElementById('uploadArea').classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    document.getElementById('uploadArea').classList.remove('dragover');
    
    const file = e.dataTransfer.files[0];
    if (file) {
        handleFileUpload(file);
    }
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleFileUpload(file);
    }
}

// File Upload Handler with Validation
let isProcessingFile = false;
function handleFileUpload(file) {
    // Prevent duplicate processing
    if (isProcessingFile) {
        return;
    }
    
    clearMessages('uploadError', 'uploadSuccess');

    // Validate file
    const validation = validateFile(file);
    if (!validation.valid) {
        showError('uploadError', validation.message);
        return;
    }

    isProcessingFile = true;
    uploadedFile = file;
    showFileInfo(file);
    showSuccess('uploadSuccess', 'File uploaded successfully!');
    showLoading(true);

    const reader = new FileReader();
    reader.onload = function(e) {
        originalDocumentBuffer = e.target.result;
        mammoth.extractRawText({ arrayBuffer: originalDocumentBuffer })
            .then(result => {
                docContent = result.value;
                identifyPlaceholders(docContent);
                showLoading(false);
                updateStep(2);
                document.getElementById('uploadCard').classList.add('hidden');
                showCard('chatCard');
                isProcessingFile = false;
                // Reset file input to allow selecting the same file again
                const fileInput = document.getElementById('fileInput');
                if (fileInput) {
                    fileInput.value = '';
                }
            })
            .catch(err => {
                showError('uploadError', 'Error reading document: ' + err.message);
                showLoading(false);
                isProcessingFile = false;
                // Reset file input on error
                const fileInput = document.getElementById('fileInput');
                if (fileInput) {
                    fileInput.value = '';
                }
            });
    };
    reader.onerror = function() {
        showError('uploadError', 'Error reading file. Please try again.');
        showLoading(false);
        isProcessingFile = false;
        // Reset file input on error
        const fileInput = document.getElementById('fileInput');
        if (fileInput) {
            fileInput.value = '';
        }
    };
    reader.readAsArrayBuffer(file);
}

// File Validation
function validateFile(file) {
    if (!file) {
        return { valid: false, message: 'Please select a file.' };
    }

    // Check file extension
    const fileName = file.name.toLowerCase();
    const isValidExtension = ALLOWED_EXTENSIONS.some(ext => fileName.endsWith(ext));
    if (!isValidExtension) {
        return { valid: false, message: 'Invalid file type. Please upload a .docx file.' };
    }

    // Check file size
    if (file.size > MAX_FILE_SIZE) {
        return { valid: false, message: `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit.` };
    }

    // Check if file is empty
    if (file.size === 0) {
        return { valid: false, message: 'File is empty. Please upload a valid document.' };
    }

    return { valid: true };
}

// Show File Info
function showFileInfo(file) {
    const fileInfo = document.getElementById('fileInfo');
    const fileNameDisplay = document.getElementById('fileNameDisplay');
    const fileSize = document.getElementById('fileSize');

    fileNameDisplay.textContent = file.name;
    fileSize.textContent = formatFileSize(file.size);
    fileInfo.classList.add('show');
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Placeholder Detection
function identifyPlaceholders(text) {
    const patterns = [
        /\{([^\}]+)\}/g,
        /\[\[([^\]]+)\]\]/g,
        /\[([^\]]+)\]/g,
        /«([^»]+)»/g,
        /\$\{([^\}]+)\}/g
    ];

    placeholders = {};
    filledData = {};
    validationErrors = {};

    patterns.forEach(pattern => {
        let match;
        while ((match = pattern.exec(text)) !== null) {
            const placeholder = match[1].trim();
            if (!placeholders[placeholder]) {
                placeholders[placeholder] = {
                    name: placeholder,
                    value: '',
                    type: detectInputType(placeholder),
                    required: true
                };
            }
        }
    });

    if (Object.keys(placeholders).length === 0) {
        showError('uploadError', 'No placeholders found. Use {PLACEHOLDER}, [[PLACEHOLDER]], [PLACEHOLDER], «PLACEHOLDER», or ${PLACEHOLDER}');
        return;
    }

    displayPlaceholders();
    updateStats();
    startChat();
}

// Detect Input Type
function detectInputType(placeholder) {
    const lower = placeholder.toLowerCase();
    if (lower.includes('email')) return 'email';
    if (lower.includes('date') || lower.includes('dob')) return 'date';
    if (lower.includes('phone') || lower.includes('mobile')) return 'tel';
    if (lower.includes('number') || lower.includes('amount')) return 'number';
    return 'text';
}

// Display Placeholders (no longer displays form, just updates stats)
function displayPlaceholders() {
    // No form rendering - all handled through chat interface
    updatePlaceholderCount();
    updateStats();
}

// Update Placeholder
function updatePlaceholder(key, value) {
    if (placeholders[key]) {
        placeholders[key].value = value.trim();
        filledData[key] = value.trim();
        updateStats();
    }
}

// Validate All Fields (backend validation through chat)
function validateAllFields() {
    const requiredFields = Object.keys(placeholders).filter(k => placeholders[k].required);
    const unfilled = requiredFields.filter(k => !filledData[k] || !filledData[k].trim());
    
    if (unfilled.length > 0) {
        return false;
    }
    
    // Type validation
    for (const key in placeholders) {
        const value = filledData[key];
        if (!value || !value.trim()) continue;
        
        const placeholder = placeholders[key];
        
        if (placeholder.type === 'email') {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                return false;
            }
        }
        
        if (placeholder.type === 'tel') {
            const phoneRegex = /^[\d\s\-\+\(\)]+$/;
            if (!phoneRegex.test(value) || value.replace(/\D/g, '').length < 10) {
                return false;
            }
        }
        
        if (placeholder.type === 'number') {
            if (isNaN(value) || value === '') {
                return false;
            }
        }
    }
    
    return true;
}

// Validate and Generate
function validateAndGenerate() {
    // Check if all required fields are filled
    const requiredFields = Object.keys(placeholders).filter(k => placeholders[k].required);
    const unfilled = requiredFields.filter(k => !filledData[k] || !filledData[k].trim());
    
    if (unfilled.length > 0) {
        showError('uploadError', `Please fill all required fields through the chat interface: ${unfilled.join(', ')}`);
        addChatMessage(`Please complete all required fields: ${unfilled.join(', ')}`, 'bot');
        return;
    }

    if (!validateAllFields()) {
        showError('uploadError', 'Please fix validation errors. Some fields have invalid formats.');
        addChatMessage('Some fields have invalid formats. Please check and correct them.', 'bot');
        return;
    }

    generateDocument();
}

// Generate Document
function generateDocument() {
    showLoading(true);
    updateStep(3);

    setTimeout(() => {
        let txt = docContent;

        Object.keys(filledData).forEach(k => {
            const patterns = [
                ['\\[\\[', '\\]\\]'],
                ['\\{', '\\}'],
                ['\\[', '\\]'],
                ['«', '»'],
                ['\\$\\{', '\\}']
            ];

            patterns.forEach(([open, close]) => {
                const regex = new RegExp(`${open}${escapeRegex(k)}${close}`, 'g');
                txt = txt.replace(regex, filledData[k]);
            });
        });

        document.getElementById('documentPreview').textContent = txt;
        document.getElementById('chatCard').classList.add('hidden');
        document.getElementById('previewCard').classList.remove('hidden');
        showLoading(false);
    }, 600);
}

// Download Document
function downloadDocument() {
    if (!originalDocumentBuffer) {
        showError('uploadError', 'No document loaded');
        return;
    }

    showLoading(true);
    updateStep(4);

    try {
        const zip = new JSZip(originalDocumentBuffer);
        const docXml = zip.file('word/document.xml');
        if (!docXml) throw new Error('word/document.xml not found');

        const newXml = docXml.asText();
        const convertedXml = convertPlaceholdersToCurlyBraces(newXml);
        zip.file('word/document.xml', convertedXml);

        const doc = new window.docxtemplater().loadZip(zip);
        doc.setData(filledData);
        doc.render();

        const blob = doc.getZip().generate({ 
            type: 'blob', 
            mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
        });
        
        saveAs(blob, 'completed_document.docx');
        showSuccess('uploadSuccess', 'Document downloaded successfully!');
        showLoading(false);
        
        // Redirect to upload step after successful download
        setTimeout(() => {
            location.reload();
        }, 1500);
    } catch (e) {
        console.error(e);
        showError('uploadError', 'Download error: ' + e.message);
        showLoading(false);
    }
}

function convertPlaceholdersToCurlyBraces(text) {
    return text.replace(/\$\{([^\}]+)\}/g, '{$1}')
               .replace(/«([^»]+)»/g, '{$1}')
               .replace(/\[\[([^\]]+)\]\]/g, '{$1}')
               .replace(/\[([^\]]+)\]/g, '{$1}');
}

// Chat Functions
function startChat() {
    showTypingIndicator();
    setTimeout(() => {
        hideTypingIndicator();
        addChatMessage("👋 Hi! I'm here to help you fill out the document placeholders. Let's start!", 'bot');
        currentPlaceholderIndex = 0;
        
        // Auto-focus on chat input
        setTimeout(() => {
            const chatInput = document.getElementById('chatInput');
            if (chatInput) {
                chatInput.focus();
            }
            askNext();
        }, 500);
    }, 800);
}

// Keyboard Shortcuts
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + Enter to generate document (when all fields filled)
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            const submitWrapper = document.getElementById('submitWrapper');
            if (submitWrapper && submitWrapper.style.display === 'block') {
                validateAndGenerate();
            }
        }
    });
}

function askNext() {
    const keys = Object.keys(placeholders);
    if (currentPlaceholderIndex < keys.length) {
        const key = keys[currentPlaceholderIndex];
        const placeholder = placeholders[key];
        
        let prompt = `Please provide the value for **"${key}"**:`;
        if (placeholder.type === 'email') {
            prompt += ' (Email address)';
        } else if (placeholder.type === 'tel') {
            prompt += ' (Phone number)';
        } else if (placeholder.type === 'date') {
            prompt += ' (Date in MM/DD/YYYY format, e.g., 12/25/2024)';
        } else if (placeholder.type === 'number') {
            prompt += ' (Number)';
        }
        
        showTypingIndicator();
        setTimeout(() => {
            hideTypingIndicator();
            addChatMessage(prompt, 'bot');
            
            // Auto-focus chat input
            setTimeout(() => {
                const chatInput = document.getElementById('chatInput');
                if (chatInput) {
                    chatInput.focus();
                }
            }, 100);
        }, 600);
    } else {
        // All fields filled - show submit button instead
        showTypingIndicator();
        setTimeout(() => {
            hideTypingIndicator();
            addChatMessage("🎉 Great! All placeholders have been filled. Click the Submit button below to generate your document!", 'bot');
            
            // Hide chat input and show submit button
            const chatInputWrapper = document.querySelector('.chat-input-wrapper:not(#submitWrapper)');
            const submitWrapper = document.getElementById('submitWrapper');
            if (chatInputWrapper && submitWrapper) {
                chatInputWrapper.style.display = 'none';
                submitWrapper.style.display = 'block';
            }
        }, 600);
    }
}

function addChatMessage(msg, sender, showIcon = false) {
    const box = document.getElementById('chatContainer');
    
    hideTypingIndicator();
    
    const div = document.createElement('div');
    div.className = `chat-message ${sender}`;
    
    // Add icons for better UX
    if (sender === 'bot') {
        if (msg.includes('✓') || msg.includes('Saved')) {
            div.innerHTML = '<span class="message-icon">✓</span>' + escapeHtml(msg);
        } else if (msg.includes('⚠') || msg.includes('Invalid')) {
            div.innerHTML = '<span class="message-icon">⚠</span>' + escapeHtml(msg);
        } else {
            div.innerHTML = escapeHtml(msg);
        }
    } else {
        div.innerHTML = escapeHtml(msg);
    }
    
    box.appendChild(div);
    
    // Smooth scroll
    setTimeout(() => {
        box.scrollTo({
            top: box.scrollHeight,
            behavior: 'smooth'
        });
    }, 100);
}

function showTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.classList.add('show');
        const box = document.getElementById('chatContainer');
        setTimeout(() => {
            box.scrollTo({
                top: box.scrollHeight,
                behavior: 'smooth'
            });
        }, 100);
    }
}

function hideTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.classList.remove('show');
    }
}

function handleChatKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

function sendMessage() {
    const input = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendBtn');
    const val = input.value.trim();
    
    if (!val) {
        // Shake animation for empty input
        input.style.animation = 'shake 0.3s ease';
        setTimeout(() => {
            input.style.animation = '';
        }, 300);
        return;
    }

    // Disable input while processing
    input.disabled = true;
    sendBtn.disabled = true;

    addChatMessage(val, 'user');
    input.value = '';
    
    // Show typing indicator
    showTypingIndicator();

    const keys = Object.keys(placeholders);
    
    // Simulate thinking time
    setTimeout(() => {
        if (currentPlaceholderIndex < keys.length) {
            const k = keys[currentPlaceholderIndex++];
            updatePlaceholder(k, val);
            
            displayPlaceholders();
            
            // Validate the entered value
            const placeholder = placeholders[k];
            let isValid = true;
            let errorMsg = '';
            let correctedValue = val;
            
            if (placeholder.type === 'email') {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                const emailLower = val.toLowerCase().trim();
                if (!emailRegex.test(emailLower)) {
                    isValid = false;
                    errorMsg = `"${val}" is not a valid email address. Please enter a valid email (e.g., example@domain.com).`;
                } else {
                    correctedValue = emailLower;
                }
            } else if (placeholder.type === 'tel') {
                const phoneDigits = val.replace(/\D/g, '');
                if (phoneDigits.length < 10) {
                    isValid = false;
                    errorMsg = `"${val}" is not a valid phone number. Please enter at least 10 digits.`;
                } else {
                    // Format phone number
                    if (phoneDigits.length === 10) {
                        correctedValue = `(${phoneDigits.slice(0,3)}) ${phoneDigits.slice(3,6)}-${phoneDigits.slice(6)}`;
                    } else if (phoneDigits.length === 11 && phoneDigits[0] === '1') {
                        correctedValue = `+1 (${phoneDigits.slice(1,4)}) ${phoneDigits.slice(4,7)}-${phoneDigits.slice(7)}`;
                    } else {
                        correctedValue = val; // Keep original if can't format
                    }
                }
            } else if (placeholder.type === 'number') {
                const numValue = val.replace(/[^\d.-]/g, '');
                if (numValue === '' || isNaN(numValue)) {
                    isValid = false;
                    errorMsg = `"${val}" is not a valid number. Please enter a numeric value.`;
                } else {
                    correctedValue = numValue;
                }
            } else if (placeholder.type === 'date') {
                // Try to parse various date formats
                let dateObj = null;
                
                // Try standard formats
                dateObj = new Date(val);
                
                // Try MM/DD/YYYY or DD/MM/YYYY
                if (isNaN(dateObj.getTime())) {
                    const dateParts = val.split(/[\/\-\.]/);
                    if (dateParts.length === 3) {
                        // Try MM/DD/YYYY first (US format)
                        dateObj = new Date(dateParts[0] + '/' + dateParts[1] + '/' + dateParts[2]);
                        if (isNaN(dateObj.getTime())) {
                            // Try DD/MM/YYYY (European format)
                            dateObj = new Date(dateParts[1] + '/' + dateParts[0] + '/' + dateParts[2]);
                        }
                    }
                }
                
                if (isNaN(dateObj.getTime()) || !dateObj) {
                    isValid = false;
                    errorMsg = `"${val}" is not a valid date. Please enter a date in MM/DD/YYYY format (e.g., 12/25/2024).`;
                } else {
                    // Format date as MM/DD/YYYY
                    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
                    const day = String(dateObj.getDate()).padStart(2, '0');
                    const year = dateObj.getFullYear();
                    correctedValue = `${month}/${day}/${year}`;
                }
            } else {
                // Text validation - check for minimum length
                if (val.length < 2) {
                    isValid = false;
                    errorMsg = `Please enter at least 2 characters for "${k}".`;
                }
            }
            
            hideTypingIndicator();
            
            if (isValid) {
                // Update with corrected value if different (silently)
                if (correctedValue !== val) {
                    updatePlaceholder(k, correctedValue);
                }
                // No confirmation message - just proceed silently
                // Success animation
                const statCards = document.querySelectorAll('.stat-card');
                statCards.forEach(card => card.classList.add('success-animation'));
                setTimeout(() => {
                    statCards.forEach(card => card.classList.remove('success-animation'));
                }, 500);
            } else {
                addChatMessage(`⚠ ${errorMsg}`, 'bot');
                currentPlaceholderIndex--; // Go back to ask again
            }
            
            // Re-enable input and focus
            input.disabled = false;
            sendBtn.disabled = false;
            input.focus();
            
            askNext();
        } else {
            hideTypingIndicator();
            input.disabled = false;
            sendBtn.disabled = false;
        }
    }, 800); // Simulate response delay
}

// UI Helpers
function updateStep(stepNumber) {
    for (let i = 1; i <= 4; i++) {
        const step = document.getElementById(`step${i}`);
        step.classList.remove('active', 'completed');
        if (i < stepNumber) {
            step.classList.add('completed');
        } else if (i === stepNumber) {
            step.classList.add('active');
        }
    }
}

function showCard(cardId) {
    document.getElementById(cardId).classList.remove('hidden');
}

function showLoading(show) {
    document.getElementById('loadingOverlay').classList.toggle('show', show);
}

function showError(elementId, message) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.classList.add('show');
    setTimeout(() => element.classList.remove('show'), 5000);
}

function showSuccess(elementId, message) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.classList.add('show');
    setTimeout(() => element.classList.remove('show'), 5000);
}

function clearMessages(...elementIds) {
    elementIds.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.classList.remove('show');
            element.textContent = '';
        }
    });
}

function updatePlaceholderCount() {
    const count = Object.keys(placeholders).length;
    document.getElementById('placeholderCount').textContent = `${count} Field${count !== 1 ? 's' : ''}`;
}

function updateStats() {
    const total = Object.keys(placeholders).length;
    const filled = Object.values(placeholders).filter(p => p.value && p.value.trim()).length;
    const remaining = total - filled;
    const percentage = total > 0 ? Math.round((filled / total) * 100) : 0;

    const statsGrid = document.getElementById('statsGrid');
    statsGrid.innerHTML = `
        <div class="stat-card">
            <div class="stat-value">${total}</div>
            <div class="stat-label">Total</div>
        </div>
        <div class="stat-card">
            <div class="stat-value" style="color: #28a745;">${filled}</div>
            <div class="stat-label">Filled</div>
        </div>
        <div class="stat-card">
            <div class="stat-value" style="color: #dc3545;">${remaining}</div>
            <div class="stat-label">Remaining</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${percentage}%</div>
            <div class="stat-label">Complete</div>
        </div>
    `;
}

function goBackToEdit() {
    location.reload();
}

function goBackToUpload() {
    if (confirm('Going back will clear all your data. Do you want to continue?')) {
        location.reload();
    }
}

// Utility Functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
