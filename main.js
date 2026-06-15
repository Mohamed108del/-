/**
 * Puter AI Chat - Client Side Application Logic
 * Powered by Puter.js SDK
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // State Variables
    let conversations = [];
    let currentConversationId = null;
    let availableModels = [];
    let defaultModel = 'gpt-4o'; // fallback default
    let isGenerating = false;
    let attachedFiles = [];
    let reasoningModeEnabled = false;

    // DOM Elements
    const sidebar = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const newChatBtn = document.getElementById('new-chat-btn');
    
    // Auth elements
    const authOffline = document.getElementById('auth-offline');
    const authOnline = document.getElementById('auth-online');
    const loginBtn = document.getElementById('login-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const userAvatar = document.getElementById('user-avatar');
    const userName = document.getElementById('user-name');

    // Chat History elements
    const chatsList = document.getElementById('chats-list');
    const clearHistoryBtn = document.getElementById('clear-history-btn');

    // Configuration elements
    const modelSelectTrigger = document.getElementById('model-select-trigger');
    const selectedModelText = document.getElementById('selected-model-text');
    const modelSelectDropdown = document.getElementById('model-select-dropdown');
    const modelSearch = document.getElementById('model-search');
    const modelDropdownOptions = document.getElementById('model-dropdown-options');
    const tempSlider = document.getElementById('temp-slider');
    const tempVal = document.getElementById('temp-val');
    const systemPrompt = document.getElementById('system-prompt');

    // Main Chat elements
    const activeChatTitle = document.getElementById('active-chat-title');
    const activeModelName = document.getElementById('active-model-name');
    const welcomeContainer = document.getElementById('welcome-container');
    const messagesContainer = document.getElementById('messages-container');
    const messagesList = document.getElementById('messages-list');
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const charCounter = document.getElementById('char-counter');
    const sendBtn = document.getElementById('send-btn');
    const quickPromptBtns = document.querySelectorAll('.quick-prompt-btn');
    
    // New Media & Reasoning Elements
    const mediaInput = document.getElementById('media-input');
    const attachBtn = document.getElementById('attach-btn');
    const attachmentPreviewContainer = document.getElementById('attachment-preview-container');
    const reasoningToggle = document.getElementById('reasoning-toggle');

    // Quick Actions Elements
    const actionDraw = document.getElementById('action-draw');
    const actionThink = document.getElementById('action-think');
    const actionDeepSearch = document.getElementById('action-deep-search');
    const actionSearch = document.getElementById('action-search');
    const actionStudy = document.getElementById('action-study');
    const actionQuickModel = document.getElementById('action-quick-model');
    const quickModelsPopover = document.getElementById('quick-models-popover');

    // Quick Action States
    let isDrawModeActive = false;
    let isDeepSearchActive = false;
    let isWebSearchActive = false;
    let isStudyModeActive = false;

    // Initialize Application
    async function init() {
        setupEventListeners();
        checkAuthStatus();
        await loadModels();
        await loadConversations();
        
        // Load Reasoning Mode state
        reasoningModeEnabled = localStorage.getItem('puter-chat-reasoning') === 'true';
        reasoningToggle.checked = reasoningModeEnabled;
        if (reasoningModeEnabled) {
            actionThink.classList.add('active');
        }
        
        // Setup default system prompt
        systemPrompt.value = "You are a helpful, friendly, and knowledgeable AI assistant.";
        
        // Auto-focus input
        chatInput.focus();
    }

    // 1. Setup Event Listeners
    function setupEventListeners() {
        // Mobile Sidebar Toggle
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            const isOpen = sidebar.classList.contains('open');
            sidebarToggle.innerHTML = isOpen ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
        });

        // Close sidebar when clicking main chat on mobile
        document.querySelector('.chat-area').addEventListener('click', () => {
            if (sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                sidebarToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
            }
        });

        // Auth Buttons
        loginBtn.addEventListener('click', handleLogin);
        logoutBtn.addEventListener('click', handleLogout);

        // New Chat
        newChatBtn.addEventListener('click', () => startNewChat());

        // Clear History
        clearHistoryBtn.addEventListener('click', handleClearAllHistory);

        // Textarea height and Send button state
        chatInput.addEventListener('input', updateSendButtonState);

        // Textarea submit on Enter (Shift+Enter for newline)
        chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const textLength = chatInput.value.trim().length;
                if ((textLength > 0 || attachedFiles.length > 0) && !isGenerating) {
                    chatForm.dispatchEvent(new Event('submit'));
                }
            }
        });

        // Chat Form Submit
        chatForm.addEventListener('submit', handleSendMessage);

        // Temperature Slider
        tempSlider.addEventListener('input', () => {
            tempVal.textContent = tempSlider.value;
        });

        // Model Selector Dropdown toggles
        modelSelectTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            modelSelectDropdown.classList.toggle('hidden');
            if (!modelSelectDropdown.classList.contains('hidden')) {
                modelSearch.focus();
            }
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!modelSelectTrigger.contains(e.target) && !modelSelectDropdown.contains(e.target)) {
                modelSelectDropdown.classList.add('hidden');
            }
        });

        // Search models
        modelSearch.addEventListener('input', () => {
            filterModels(modelSearch.value);
        });

        // Quick prompt clicks
        quickPromptBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                chatInput.value = btn.textContent;
                chatInput.style.height = 'auto';
                chatInput.style.height = (chatInput.scrollHeight) + 'px';
                charCounter.textContent = chatInput.value.length;
                sendBtn.disabled = false;
                chatInput.focus();
            });
        });

        // Reasoning Mode Toggle
        reasoningToggle.addEventListener('change', () => {
            reasoningModeEnabled = reasoningToggle.checked;
            actionThink.classList.toggle('active', reasoningModeEnabled);
            localStorage.setItem('puter-chat-reasoning', reasoningModeEnabled);
        });

        // Quick Action: Draw Image
        actionDraw.addEventListener('click', () => {
            isDrawModeActive = !isDrawModeActive;
            actionDraw.classList.toggle('active', isDrawModeActive);
            
            if (isDrawModeActive) {
                isDeepSearchActive = false;
                isWebSearchActive = false;
                isStudyModeActive = false;
                actionDeepSearch.classList.remove('active');
                actionSearch.classList.remove('active');
                actionStudy.classList.remove('active');
                chatInput.placeholder = "Describe the image you want to generate (e.g. A flying car)...";
            } else {
                chatInput.placeholder = "Ask AI anything... (Press Enter to send, Shift+Enter for new line)";
            }
            chatInput.focus();
            updateSendButtonState();
        });

        // Quick Action: Think Toggle
        actionThink.addEventListener('click', () => {
            reasoningModeEnabled = !reasoningModeEnabled;
            reasoningToggle.checked = reasoningModeEnabled;
            actionThink.classList.toggle('active', reasoningModeEnabled);
            localStorage.setItem('puter-chat-reasoning', reasoningModeEnabled);
        });

        // Quick Action: Deep Search
        actionDeepSearch.addEventListener('click', () => {
            isDeepSearchActive = !isDeepSearchActive;
            actionDeepSearch.classList.toggle('active', isDeepSearchActive);
            
            if (isDeepSearchActive) {
                isDrawModeActive = false;
                isWebSearchActive = false;
                isStudyModeActive = false;
                actionDraw.classList.remove('active');
                actionSearch.classList.remove('active');
                actionStudy.classList.remove('active');
                chatInput.placeholder = "Explain what you want a deep-dive research analysis on...";
            } else {
                chatInput.placeholder = "Ask AI anything... (Press Enter to send, Shift+Enter for new line)";
            }
            chatInput.focus();
            updateSendButtonState();
        });

        // Quick Action: Web Search
        actionSearch.addEventListener('click', () => {
            isWebSearchActive = !isWebSearchActive;
            actionSearch.classList.toggle('active', isWebSearchActive);
            
            if (isWebSearchActive) {
                isDrawModeActive = false;
                isDeepSearchActive = false;
                isStudyModeActive = false;
                actionDraw.classList.remove('active');
                actionDeepSearch.classList.remove('active');
                actionStudy.classList.remove('active');
                chatInput.placeholder = "Type search terms or queries...";
            } else {
                chatInput.placeholder = "Ask AI anything... (Press Enter to send, Shift+Enter for new line)";
            }
            chatInput.focus();
            updateSendButtonState();
        });

        // Quick Action: Study Mode
        actionStudy.addEventListener('click', () => {
            isStudyModeActive = !isStudyModeActive;
            actionStudy.classList.toggle('active', isStudyModeActive);
            
            if (isStudyModeActive) {
                isDrawModeActive = false;
                isDeepSearchActive = false;
                isWebSearchActive = false;
                actionDraw.classList.remove('active');
                actionDeepSearch.classList.remove('active');
                actionSearch.classList.remove('active');
                chatInput.placeholder = "Type the topic you want to study & learn about...";
            } else {
                chatInput.placeholder = "Ask AI anything... (Press Enter to send, Shift+Enter for new line)";
            }
            chatInput.focus();
            updateSendButtonState();
        });

        // Quick Action: Quick Model Popover Toggle
        actionQuickModel.addEventListener('click', (e) => {
            e.stopPropagation();
            quickModelsPopover.classList.toggle('hidden');
            actionQuickModel.classList.toggle('active-models-shown', !quickModelsPopover.classList.contains('hidden'));
        });

        // Hide models popover when clicking anywhere else
        document.addEventListener('click', (e) => {
            if (!actionQuickModel.contains(e.target) && !quickModelsPopover.contains(e.target)) {
                quickModelsPopover.classList.add('hidden');
                actionQuickModel.classList.remove('active-models-shown');
            }
        });

        // Popover items model selection
        quickModelsPopover.querySelectorAll('.popover-item').forEach(item => {
            item.addEventListener('click', () => {
                const keyword = item.dataset.model;
                selectModelByKeyword(keyword);
                quickModelsPopover.classList.add('hidden');
                actionQuickModel.classList.remove('active-models-shown');
            });
        });

        // Attachment Button Click
        attachBtn.addEventListener('click', () => {
            mediaInput.click();
        });

        // Media Input Change
        mediaInput.addEventListener('change', handleFileSelection);

        // Code block copy buttons event delegation
        messagesList.addEventListener('click', handleCopyCode);
    }

    // Update Send Button State Helper
    function updateSendButtonState() {
        // Auto resize height
        chatInput.style.height = 'auto';
        chatInput.style.height = (chatInput.scrollHeight) + 'px';
        
        const length = chatInput.value.trim().length;
        charCounter.textContent = length;
        
        // Enable if there's text OR there are attachments (and we're not currently generating)
        sendBtn.disabled = (length === 0 && attachedFiles.length === 0) || isGenerating;
    }

    // File upload/attachment helpers
    async function handleFileSelection(e) {
        const files = Array.from(e.target.files);
        if (!files.length) return;

        for (const file of files) {
            // Check size (20MB limit)
            if (file.size > 20 * 1024 * 1024) {
                alert(`File ${file.name} is too large. Maximum size is 20MB.`);
                continue;
            }

            const fileId = 'file-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
            const isImage = file.type.startsWith('image/');
            const isVideo = file.type.startsWith('video/');
            const isAudio = file.type.startsWith('audio/');

            if (!isImage && !isVideo && !isAudio) {
                alert(`Unsupported file type: ${file.name}. Only images, videos, and audio are supported.`);
                continue;
            }

            const attachment = {
                id: fileId,
                name: file.name,
                type: file.type,
                url: null,
                isUploading: false
            };

            // Temporary URL for instant preview
            attachment.url = URL.createObjectURL(file);
            attachedFiles.push(attachment);
            renderAttachmentPreviews();
            updateSendButtonState();

            const isSignedIn = puter.auth.isSignedIn();
            if (isSignedIn) {
                uploadFileToPuter(file, attachment);
            } else {
                if (isImage) {
                    convertImageToBase64(file, attachment);
                } else {
                    alert(`To analyze audio or video files ("${file.name}"), please login to Puter Cloud. Offline mode only supports image analysis.`);
                    window.removeAttachment(fileId);
                }
            }
        }
        mediaInput.value = '';
    }

    function renderAttachmentPreviews() {
        if (attachedFiles.length === 0) {
            attachmentPreviewContainer.classList.add('hidden');
            attachmentPreviewContainer.innerHTML = '';
            return;
        }

        attachmentPreviewContainer.classList.remove('hidden');
        attachmentPreviewContainer.innerHTML = '';

        attachedFiles.forEach(file => {
            const el = document.createElement('div');
            el.className = 'attachment-preview';
            el.dataset.id = file.id;

            const isImage = file.type.startsWith('image/');
            let previewHtml = '';

            if (isImage) {
                previewHtml = `<img src="${file.url}" alt="${file.name}">`;
            } else if (file.type.startsWith('video/')) {
                previewHtml = `<i class="fa-solid fa-file-video file-icon"></i>`;
            } else if (file.type.startsWith('audio/')) {
                previewHtml = `<i class="fa-solid fa-file-audio file-icon"></i>`;
            }

            el.innerHTML = `
                ${previewHtml}
                <div class="file-name-tooltip">${file.name}</div>
                <button type="button" class="delete-btn">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            `;

            el.querySelector('.delete-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                window.removeAttachment(file.id);
            });

            if (file.isUploading) {
                const overlay = document.createElement('div');
                overlay.className = 'upload-overlay';
                overlay.innerHTML = `
                    <i class="fa-solid fa-spinner upload-spinner"></i>
                    <span class="upload-text">Uploading...</span>
                `;
                el.appendChild(overlay);
            }

            attachmentPreviewContainer.appendChild(el);
        });
    }

    window.removeAttachment = function(id) {
        const fileIndex = attachedFiles.findIndex(a => a.id === id);
        if (fileIndex !== -1) {
            const file = attachedFiles[fileIndex];
            if (file.url && file.url.startsWith('blob:')) {
                URL.revokeObjectURL(file.url);
            }
            attachedFiles.splice(fileIndex, 1);
            renderAttachmentPreviews();
            updateSendButtonState();
        }
    };

    async function convertImageToBase64(file, attachment) {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            attachment.url = reader.result;
            renderAttachmentPreviews();
        };
        reader.onerror = () => {
            console.error("Base64 reading failed");
            window.removeAttachment(attachment.id);
        };
    }

    async function uploadFileToPuter(fileObj, attachment) {
        attachment.isUploading = true;
        renderAttachmentPreviews();

        try {
            const directory = 'puter-chat-uploads';
            const filePath = `${directory}/${Date.now()}-${fileObj.name}`;
            
            // Write to Puter FS
            await puter.fs.write(filePath, fileObj);
            
            // Get public read URL (valid for 24 hours)
            const publicUrl = await puter.fs.getReadURL(filePath);
            
            attachment.url = publicUrl;
            attachment.isUploading = false;
            renderAttachmentPreviews();
        } catch (e) {
            console.error("Upload to Puter failed:", e);
            if (fileObj.type.startsWith('image/')) {
                // Image fallback to Base64
                convertImageToBase64(fileObj, attachment);
                attachment.isUploading = false;
            } else {
                alert(`Upload failed for ${fileObj.name}. Video/audio analysis requires cloud storage sync.`);
                window.removeAttachment(attachment.id);
            }
        }
    }

    // 2. Authentication Management
    async function checkAuthStatus() {
        try {
            const isSignedIn = puter.auth.isSignedIn();
            if (isSignedIn) {
                const user = await puter.auth.getUser();
                userName.textContent = user.username;
                userAvatar.src = user.avatar_url || 'https://js.puter.com/v2/img/default-avatar.png';
                
                authOffline.classList.add('hidden');
                authOnline.classList.remove('hidden');
            } else {
                authOffline.classList.remove('hidden');
                authOnline.classList.add('hidden');
            }
        } catch (error) {
            console.error("Auth check failed:", error);
        }
    }

    async function handleLogin() {
        try {
            loginBtn.disabled = true;
            loginBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Loading...';
            // Triggers Puter authentication modal popup
            await puter.auth.signIn();
            await checkAuthStatus();
            // Load cloud conversations after login
            await loadConversations();
        } catch (error) {
            console.error("Sign-in failed:", error);
            alert("Could not authenticate with Puter. Please try again.");
        } finally {
            loginBtn.disabled = false;
            loginBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Login';
        }
    }

    async function handleLogout() {
        if (confirm("Are you sure you want to log out from Puter Cloud? Your local chats will remain accessible, but cloud syncing will pause.")) {
            try {
                await puter.auth.signOut();
                await checkAuthStatus();
                // Load local conversations after logout
                await loadConversations();
            } catch (error) {
                console.error("Sign-out failed:", error);
            }
        }
    }

    // 3. Model Configurations & Listing
    async function loadModels() {
        try {
            // Get models from Puter.js
            const models = await puter.ai.listModels();
            // Ensure models is a valid array
            if (Array.isArray(models) && models.length > 0) {
                // Map the models and sort them by provider
                availableModels = models.map(m => {
                    // Normalize fields if they are simple strings
                    if (typeof m === 'string') {
                        return { id: m, name: m, provider: 'AI' };
                    }
                    return {
                        id: m.id,
                        name: m.name || m.id,
                        provider: m.provider || 'Puter'
                    };
                });
                
                // Sort: puter models or gpt-4o types first
                availableModels.sort((a, b) => a.provider.localeCompare(b.provider));
            } else {
                // Fallback models if API failed
                availableModels = [
                    { id: 'gpt-4o', name: 'GPT-4o', provider: 'OpenAI' },
                    { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'Anthropic' },
                    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', provider: 'Google' },
                    { id: 'meta-llama-3-1-70b-instruct', name: 'Llama 3.1 70B', provider: 'Meta' }
                ];
            }
            
            populateModelDropdown(availableModels);
            
            // Set default model
            const savedModel = localStorage.getItem('puter-chat-model');
            const defaultExists = availableModels.find(m => m.id === savedModel) || availableModels.find(m => m.id === defaultModel) || availableModels[0];
            selectModel(defaultExists.id);

        } catch (error) {
            console.error("Failed to load models:", error);
            selectedModelText.textContent = "Error loading models";
        }
    }

    function populateModelDropdown(models) {
        modelDropdownOptions.innerHTML = '';
        
        models.forEach(model => {
            const option = document.createElement('div');
            option.className = 'dropdown-option';
            option.dataset.id = model.id;
            option.innerHTML = `
                <span>${model.name}</span>
                <span class="dropdown-provider">${model.provider}</span>
            `;
            
            option.addEventListener('click', () => {
                selectModel(model.id);
                modelSelectDropdown.classList.add('hidden');
            });
            
            modelDropdownOptions.appendChild(option);
        });
    }

    function selectModel(modelId) {
        const model = availableModels.find(m => m.id === modelId);
        if (!model) return;
        
        selectedModelText.textContent = model.name;
        activeModelName.textContent = `${model.name} (${model.provider})`;
        localStorage.setItem('puter-chat-model', modelId);

        // Highlight in dropdown
        const options = modelDropdownOptions.querySelectorAll('.dropdown-option');
        options.forEach(opt => {
            if (opt.dataset.id === modelId) {
                opt.classList.add('selected');
            } else {
                opt.classList.remove('selected');
            }
        });
    }

    function selectModelByKeyword(keyword) {
        const lower = keyword.toLowerCase();
        // Try exact id matches first, then partial matches
        let found = availableModels.find(m => m.id.toLowerCase() === lower);
        if (!found) {
            found = availableModels.find(m => 
                m.id.toLowerCase().includes(lower) || 
                m.name.toLowerCase().includes(lower) ||
                m.provider.toLowerCase().includes(lower)
            );
        }
        if (found) {
            selectModel(found.id);
            return true;
        }
        // Direct fallbacks if models haven't finished loading yet
        const fallbacks = {
            'r1': 'deepseek-r1',
            'claude': 'claude-3-5-sonnet',
            'gpt-4o': 'gpt-4o',
            'gemini': 'gemini-1.5-pro',
            'gemini-3.5': 'google/gemini-3.5-flash',
            'gpt-5.5': 'openai/gpt-5.5'
        };
        if (fallbacks[lower]) {
            selectModel(fallbacks[lower]);
            return true;
        }
        return false;
    }

    function filterModels(query) {
        const options = modelDropdownOptions.querySelectorAll('.dropdown-option');
        const lowerQuery = query.toLowerCase();
        
        options.forEach(opt => {
            const text = opt.textContent.toLowerCase();
            if (text.includes(lowerQuery)) {
                opt.classList.remove('hidden');
            } else {
                opt.classList.add('hidden');
            }
        });
    }

    // 4. Data Storage: Local & Puter KV
    async function loadConversations() {
        try {
            const isSignedIn = puter.auth.isSignedIn();
            if (isSignedIn) {
                // Load from Puter KV
                const data = await puter.kv.get('puter-chat-conversations');
                conversations = data ? JSON.parse(data) : [];
            } else {
                // Fallback to localStorage
                const data = localStorage.getItem('puter-chat-conversations');
                conversations = data ? JSON.parse(data) : [];
            }
            
            renderConversationsList();
            
            // If there's an active chat that is still in the loaded list, select it
            if (currentConversationId && conversations.find(c => c.id === currentConversationId)) {
                selectConversation(currentConversationId);
            } else {
                startNewChat();
            }
        } catch (error) {
            console.error("Failed to load conversations:", error);
            // Default to empty state on failure
            conversations = [];
            renderConversationsList();
            startNewChat();
        }
    }

    async function saveConversations() {
        try {
            const isSignedIn = puter.auth.isSignedIn();
            const serialized = JSON.stringify(conversations);
            if (isSignedIn) {
                await puter.kv.set('puter-chat-conversations', serialized);
            } else {
                localStorage.setItem('puter-chat-conversations', serialized);
            }
            renderConversationsList();
        } catch (error) {
            console.error("Failed to save conversations:", error);
        }
    }

    // 5. Chat History UI Rendering
    function renderConversationsList() {
        chatsList.innerHTML = '';
        
        if (conversations.length === 0) {
            chatsList.innerHTML = '<div class="empty-chats">No recent chats</div>';
            return;
        }

        // Sort descending by timestamp
        const sorted = [...conversations].sort((a, b) => b.timestamp - a.timestamp);
        
        sorted.forEach(chat => {
            const item = document.createElement('div');
            item.className = `chat-item ${chat.id === currentConversationId ? 'active' : ''}`;
            item.dataset.id = chat.id;
            
            item.innerHTML = `
                <div class="chat-item-content">
                    <i class="fa-regular fa-message"></i>
                    <span class="chat-item-title">${escapeHTML(chat.title)}</span>
                </div>
                <button class="delete-chat-btn" title="Delete chat">
                    <i class="fa-regular fa-trash-can"></i>
                </button>
            `;
            
            // Select click
            item.addEventListener('click', (e) => {
                if (!e.target.closest('.delete-chat-btn')) {
                    selectConversation(chat.id);
                    // On mobile, close sidebar after selecting chat
                    if (window.innerWidth <= 768) {
                        sidebar.classList.remove('open');
                        sidebarToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
                    }
                }
            });
            
            // Delete click
            item.querySelector('.delete-chat-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                handleDeleteChat(chat.id);
            });
            
            chatsList.appendChild(item);
        });
    }

    function selectConversation(id) {
        const chat = conversations.find(c => c.id === id);
        if (!chat) return;
        
        currentConversationId = id;
        activeChatTitle.textContent = chat.title;
        
        // Restore settings if present
        if (chat.model) selectModel(chat.model);
        if (chat.temperature !== undefined) {
            tempSlider.value = chat.temperature;
            tempVal.textContent = chat.temperature;
        }
        if (chat.systemPrompt !== undefined) {
            systemPrompt.value = chat.systemPrompt;
        }
        
        // Render messages
        welcomeContainer.classList.add('hidden');
        messagesList.innerHTML = '';
        
        chat.messages.forEach(msg => {
            appendMessageToUI(msg.role, msg.content, false, msg.attachments || [], msg.reasoning || '');
        });
        
        renderConversationsList();
        scrollToBottom();
    }

    function startNewChat() {
        currentConversationId = null;
        activeChatTitle.textContent = "New Conversation";
        messagesList.innerHTML = '';
        welcomeContainer.classList.remove('hidden');
        chatInput.value = '';
        chatInput.style.height = 'auto';
        charCounter.textContent = '0';
        sendBtn.disabled = true;
        
        // Restore default model/temp
        const savedModel = localStorage.getItem('puter-chat-model') || defaultModel;
        selectModel(savedModel);
        
        renderConversationsList();
    }

    async function handleDeleteChat(id) {
        if (confirm("Are you sure you want to delete this chat? This action cannot be undone.")) {
            conversations = conversations.filter(c => c.id !== id);
            await saveConversations();
            if (currentConversationId === id) {
                startNewChat();
            }
        }
    }

    async function handleClearAllHistory() {
        if (conversations.length === 0) return;
        
        if (confirm("Are you sure you want to delete ALL chat history? This will clear all saved sessions.")) {
            conversations = [];
            await saveConversations();
            startNewChat();
        }
    }

    // Parse streaming text to extract reasoning blocks
    function parseStreamingText(rawText, reasoningMode) {
        if (!reasoningMode) {
            return { reasoning: '', text: rawText, showReasoning: false };
        }
        
        const thinkingStartTag = '<thinking>';
        const thinkingEndTag = '</thinking>';
        
        const startIndex = rawText.indexOf(thinkingStartTag);
        if (startIndex !== -1) {
            const endIndex = rawText.indexOf(thinkingEndTag, startIndex + thinkingStartTag.length);
            if (endIndex !== -1) {
                // Found both tags
                const reasoning = rawText.substring(startIndex + thinkingStartTag.length, endIndex);
                const text = rawText.substring(endIndex + thinkingEndTag.length);
                return { reasoning, text, showReasoning: true };
            } else {
                // Found start tag but not end tag yet
                const reasoning = rawText.substring(startIndex + thinkingStartTag.length);
                return { reasoning, text: '', showReasoning: true };
            }
        }
        
        // Fallback checks
        if (thinkingStartTag.startsWith(rawText.substring(0, Math.min(rawText.length, thinkingStartTag.length)))) {
            // Might be writing `<thinking>`, wait
            return { reasoning: '', text: '', showReasoning: false };
        }
        
        return { reasoning: '', text: rawText, showReasoning: false };
    }

    // 6. Message Dispatching and Streaming Logic
    async function handleSendMessage(e) {
        e.preventDefault();
        
        const text = chatInput.value.trim();
        // Allow sending if there's text OR there are attachments
        if ((!text && attachedFiles.length === 0) || isGenerating) return;

        // Detect Image Generation Commands (/image, /draw, /صورة, /ارسم)
        const isImageGeneration = isDrawModeActive || text.startsWith('/image ') || text.startsWith('/draw ') || text.startsWith('/صورة ') || text.startsWith('/ارسم ');
        
        if (isImageGeneration) {
            let prompt = text;
            if (!isDrawModeActive) {
                prompt = text.replace(/^\/(image|draw|صورة|ارسم)\s+/, '').trim();
            }
            if (!prompt) return;

            // Copy attachments if any
            const activeAttachments = [...attachedFiles];
            attachedFiles = [];
            renderAttachmentPreviews();

            isGenerating = true;
            chatInput.value = '';
            chatInput.style.height = 'auto';
            charCounter.textContent = '0';
            sendBtn.disabled = true;
            chatInput.disabled = true;
            attachBtn.disabled = true;

            welcomeContainer.classList.add('hidden');

            if (!currentConversationId) {
                currentConversationId = 'chat-' + Date.now();
                const newChat = {
                    id: currentConversationId,
                    title: text.substring(0, 30) + (text.length > 30 ? '...' : ''),
                    messages: [],
                    model: localStorage.getItem('puter-chat-model') || defaultModel,
                    temperature: parseFloat(tempSlider.value),
                    systemPrompt: systemPrompt.value.trim(),
                    timestamp: Date.now()
                };
                conversations.push(newChat);
            }

            const currentChat = conversations.find(c => c.id === currentConversationId);

            // Append User Message to history & UI
            currentChat.messages.push({
                role: 'user',
                content: text,
                attachments: activeAttachments
            });
            appendMessageToUI('user', text, false, activeAttachments);
            scrollToBottom();

            // Create AI placeholder
            const aiMsgWrapper = appendMessageToUI('ai', '', true);
            const aiBubble = aiMsgWrapper.querySelector('.message-bubble');
            scrollToBottom();

            try {
                aiBubble.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 8px; color: var(--text-secondary);">
                        <i class="fa-solid fa-spinner fa-spin" style="color: var(--primary);"></i>
                        <span>Generating image for: "${escapeHTML(prompt)}"...</span>
                    </div>
                `;

                // Call Puter AI chat for image generation
                const result = await puter.ai.chat(prompt, { model: "gemini-2.5-flash-image" });
                
                if (result.message.images && result.message.images.length > 0) {
                    const imgUrl = result.message.images[0].image_url.url;

                    aiBubble.innerHTML = '';
                    
                    // Render Media Container
                    const mediaContainer = document.createElement('div');
                    mediaContainer.className = 'bubble-media-container';
                    const mediaItem = document.createElement('div');
                    mediaItem.className = 'bubble-media-item';
                    mediaItem.innerHTML = `<img src="${imgUrl}" alt="${escapeHTML(prompt)}" title="${escapeHTML(prompt)}" onclick="window.open('${imgUrl}', '_blank')">`;
                    mediaContainer.appendChild(mediaItem);
                    aiBubble.appendChild(mediaContainer);

                    // Render text content
                    const textContainer = document.createElement('div');
                    textContainer.className = 'text-content';
                    textContainer.innerHTML = `<p>${renderMarkdown(result.message.content || "")}</p><p>Here is your generated image for: <strong>${escapeHTML(prompt)}</strong></p>`;
                    aiBubble.appendChild(textContainer);
                    scrollToBottom();

                    // Save to history
                    currentChat.messages.push({
                        role: 'assistant',
                        content: result.message.content || `Here is your generated image for: **${prompt}**`,
                        attachments: [{ type: 'image/png', url: imgUrl, name: `${prompt.substring(0, 20)}.png` }]
                    });
                    currentChat.timestamp = Date.now();
                    await saveConversations();
                } else {
                    throw new Error("No image was returned by the model.");
                }

            } catch (error) {
                console.error("Image generation failed:", error);
                aiBubble.innerHTML = `
                    <div style="color: #ef4444; font-weight: 600;">
                        <i class="fa-solid fa-circle-exclamation"></i> Image Generation Failed
                    </div>
                    <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">
                        ${error.message || "An unexpected error occurred during image generation."}
                    </p>
                `;
            } finally {
                isGenerating = false;
                chatInput.disabled = false;
                attachBtn.disabled = false;
                chatInput.focus();
                
                if (isDrawModeActive) {
                    isDrawModeActive = false;
                    actionDraw.classList.remove('active');
                    chatInput.placeholder = "Ask AI anything... (Press Enter to send, Shift+Enter for new line)";
                }
                
                updateSendButtonState();
            }
            return;
        }

        // Check if any attached files are still uploading
        if (attachedFiles.some(f => f.isUploading)) {
            alert("Please wait for all attachments to finish uploading.");
            return;
        }

        // Copy attachments to freeze them for this message
        const activeAttachments = [...attachedFiles];
        attachedFiles = [];
        renderAttachmentPreviews();
        
        // Disable inputs
        isGenerating = true;
        chatInput.value = '';
        chatInput.style.height = 'auto';
        charCounter.textContent = '0';
        sendBtn.disabled = true;
        chatInput.disabled = true;
        attachBtn.disabled = true;
        
        // Hide welcome if showing
        welcomeContainer.classList.add('hidden');
        
        // Define active settings
        const activeModel = localStorage.getItem('puter-chat-model') || defaultModel;
        const activeTemp = parseFloat(tempSlider.value);
        let activeSysPrompt = systemPrompt.value.trim();

        // Inject reasoning instructions if Reasoning Mode is active and it's not a native reasoning model
        if (reasoningModeEnabled) {
            const isNativeReasoningModel = activeModel.includes('r1') || activeModel.includes('reasoner') || activeModel.includes('o1') || activeModel.includes('o3');
            if (!isNativeReasoningModel) {
                activeSysPrompt = (activeSysPrompt ? activeSysPrompt + "\n\n" : "") + 
                    "Please think step-by-step before answering. Write your thinking process inside <thinking>...</thinking> tags at the very beginning of your response. Do not include these tags in the final answer itself.";
            }
        }
        
        // Inject search mode instructions
        if (isWebSearchActive) {
            activeSysPrompt = (activeSysPrompt ? activeSysPrompt + "\n\n" : "") + 
                "WEB SEARCH ANALYTICS MODE: Structure your response like a factual search engine synthesis page. Start with a direct summary answer, followed by clear bulleted facts, list sources/cites as placeholder references, and focus purely on verified, retrieval-style information.";
        }

        // Inject deep search mode instructions
        if (isDeepSearchActive) {
            activeSysPrompt = (activeSysPrompt ? activeSysPrompt + "\n\n" : "") + 
                "RESEARCH & DEEP INVESTIGATION MODE: Provide a comprehensive, detailed, well-structured deep-dive response. Break down the topic into multiple logical sections, analyze implications, verify facts, and provide comparative tables if applicable. Act as a senior domain expert conducting thorough research.";
        }

        // Inject study mode instructions
        if (isStudyModeActive) {
            activeSysPrompt = (activeSysPrompt ? activeSysPrompt + "\n\n" : "") + 
                "PERSONAL TUTOR & LEARN MODE: You are a friendly, expert tutor. Explain the concepts using simple metaphors and step-by-step logic. At the end of your answer, write a short quiz containing 2 multiple-choice questions to test the user's understanding of what you just taught them.";
        }
        
        // If it's a new conversation, initialize it
        if (!currentConversationId) {
            currentConversationId = 'chat-' + Date.now();
            const newChat = {
                id: currentConversationId,
                title: text ? (text.substring(0, 30) + (text.length > 30 ? '...' : '')) : (activeAttachments[0] ? activeAttachments[0].name.substring(0, 30) : "New Conversation"),
                messages: [],
                model: activeModel,
                temperature: activeTemp,
                systemPrompt: systemPrompt.value.trim(),
                timestamp: Date.now()
            };
            conversations.push(newChat);
        }
        
        const currentChat = conversations.find(c => c.id === currentConversationId);
        
        // Append User Message to history & UI
        currentChat.messages.push({ 
            role: 'user', 
            content: text,
            attachments: activeAttachments
        });
        appendMessageToUI('user', text, false, activeAttachments);
        scrollToBottom();
        
        // Prepare Full Message Array for Puter SDK (including system prompt)
        const puterMessages = [];
        if (activeSysPrompt) {
            puterMessages.push({ role: 'system', content: activeSysPrompt });
        }
        
        // Append all prior dialog in this session
        currentChat.messages.forEach(m => {
            if (m.role === 'user' && m.attachments && m.attachments.length > 0) {
                const contentList = [{ type: 'text', text: m.content || "Analyze the attached media." }];
                m.attachments.forEach(att => {
                    if (att.type.startsWith('image/')) {
                        contentList.push({
                            type: 'image_url',
                            image_url: { url: att.url }
                        });
                    } else {
                        // For audio and video, add reference to text content
                        contentList[0].text += `\n[Attached File: ${att.name} (${att.url})]`;
                    }
                });
                puterMessages.push({ role: m.role, content: contentList });
            } else {
                puterMessages.push({ role: m.role, content: m.content });
            }
        });
        
        // Create AI message placeholder in UI & skeleton
        const aiMsgWrapper = appendMessageToUI('ai', '', true);
        const aiBubble = aiMsgWrapper.querySelector('.message-bubble');
        scrollToBottom();

        let rawTextAccumulator = "";
        let fullReasoningText = "";
        let fullAiText = "";
        
        try {
            // Initiate Puter SDK Streaming request
            const stream = await puter.ai.chat(puterMessages, {
                model: activeModel,
                temperature: activeTemp,
                stream: true
            });
            
            // Remove skeleton loader once streaming starts
            aiBubble.innerHTML = '';
            aiBubble.classList.add('streaming-active');
            
            // Create DOM structure inside AI bubble for real-time streaming
            const thinkingContainer = document.createElement('div');
            thinkingContainer.className = 'thinking-container hidden';
            thinkingContainer.innerHTML = `
                <details open>
                    <summary><i class="fa-solid fa-brain"></i> Thinking Process</summary>
                    <div class="thinking-content"></div>
                </details>
            `;
            aiBubble.appendChild(thinkingContainer);
            
            const textContainer = document.createElement('div');
            textContainer.className = 'text-content';
            aiBubble.appendChild(textContainer);
            
            const thinkingContentEl = thinkingContainer.querySelector('.thinking-content');
            
            // Iterate over the async generator returned by Puter.js
            for await (const chunk of stream) {
                // 1. Check for native reasoning tokens
                const nativeReasoning = chunk?.reasoning || chunk?.reasoning_content || (chunk?.message && (chunk.message.reasoning || chunk.message.reasoning_content));
                if (nativeReasoning) {
                    fullReasoningText += nativeReasoning;
                    thinkingContainer.classList.remove('hidden');
                    thinkingContentEl.textContent = fullReasoningText;
                    scrollToBottom();
                    continue;
                }
                
                // 2. Regular text tokens
                if (chunk?.text) {
                    rawTextAccumulator += chunk.text;
                    
                    const parsed = parseStreamingText(rawTextAccumulator, reasoningModeEnabled);
                    
                    if (parsed.showReasoning) {
                        thinkingContainer.classList.remove('hidden');
                        thinkingContentEl.textContent = parsed.reasoning;
                    }
                    
                    fullAiText = parsed.text;
                    textContainer.innerHTML = renderMarkdown(fullAiText);
                    Prism.highlightAllUnder(textContainer);
                    scrollToBottom();
                }
            }
            
            // Finalize results
            let finalReasoning = fullReasoningText;
            let finalAnswer = fullAiText;
            
            if (reasoningModeEnabled && !finalReasoning) {
                const parsed = parseStreamingText(rawTextAccumulator, reasoningModeEnabled);
                finalReasoning = parsed.reasoning;
                finalAnswer = parsed.text;
            }
            
            // Render final message output
            aiBubble.innerHTML = '';
            aiBubble.classList.remove('streaming-active');
            
            if (finalReasoning) {
                aiBubble.classList.add('has-thinking');
                const finalThinkingContainer = document.createElement('div');
                finalThinkingContainer.className = 'thinking-container';
                finalThinkingContainer.innerHTML = `
                    <details>
                        <summary><i class="fa-solid fa-brain"></i> Thinking Process</summary>
                        <div class="thinking-content"></div>
                    </details>
                `;
                finalThinkingContainer.querySelector('.thinking-content').textContent = finalReasoning;
                aiBubble.appendChild(finalThinkingContainer);
            }
            
            const finalTextContainer = document.createElement('div');
            finalTextContainer.className = 'text-content';
            finalTextContainer.innerHTML = renderMarkdown(finalAnswer || rawTextAccumulator);
            aiBubble.appendChild(finalTextContainer);
            Prism.highlightAllUnder(aiBubble);
            scrollToBottom();
            
            // Save AI reply to history
            currentChat.messages.push({ 
                role: 'assistant', 
                content: finalAnswer || rawTextAccumulator,
                reasoning: finalReasoning
            });
            currentChat.timestamp = Date.now();
            await saveConversations();
            
        } catch (error) {
            console.error("AI Request failed:", error);
            aiBubble.innerHTML = `
                <div style="color: #ef4444; font-weight: 600;">
                    <i class="fa-solid fa-circle-exclamation"></i> API Request Failed
                </div>
                <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">
                    ${error.message || "An unexpected error occurred while contacting Puter AI."}
                </p>
            `;
            aiBubble.classList.remove('streaming-active');
        } finally {
            isGenerating = false;
            chatInput.disabled = false;
            attachBtn.disabled = false;
            chatInput.focus();
            
            // Re-evaluate inputs
            updateSendButtonState();
        }
    }

    // 7. Message DOM Generation and Markdown Parsing
    function appendMessageToUI(role, content, isPlaceholder = false, attachments = [], reasoning = '') {
        const wrapper = document.createElement('div');
        wrapper.className = `message-wrapper ${role}`;
        
        const avatar = document.createElement('div');
        avatar.className = 'msg-avatar';
        
        if (role === 'user') {
            avatar.innerHTML = '<i class="fa-solid fa-user"></i>';
        } else {
            // Customize AI avatar based on model/provider if possible
            const activeModel = localStorage.getItem('puter-chat-model') || defaultModel;
            const modelObj = availableModels.find(m => m.id === activeModel);
            const provider = modelObj ? modelObj.provider.toLowerCase() : '';
            
            if (provider.includes('openai') || activeModel.includes('gpt')) {
                avatar.innerHTML = '<i class="fa-solid fa-bolt"></i>';
            } else if (provider.includes('google') || activeModel.includes('gemini')) {
                avatar.innerHTML = '<i class="fa-solid fa-sparkles"></i>';
            } else if (provider.includes('anthropic') || activeModel.includes('claude')) {
                avatar.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i>';
            } else {
                avatar.innerHTML = '<i class="fa-solid fa-robot"></i>';
            }
        }
        
        const bubble = document.createElement('div');
        bubble.className = 'message-bubble';
        
        if (isPlaceholder) {
            bubble.innerHTML = `
                <div class="skeleton-loading">
                    <div class="skeleton-line w-90"></div>
                    <div class="skeleton-line w-80"></div>
                    <div class="skeleton-line w-70"></div>
                </div>
            `;
        } else {
            bubble.innerHTML = '';
            
            // 1. Thinking Process Block (for AI responses with reasoning text)
            if (role === 'ai' && reasoning) {
                bubble.classList.add('has-thinking');
                const thinkingContainer = document.createElement('div');
                thinkingContainer.className = 'thinking-container';
                thinkingContainer.innerHTML = `
                    <details>
                        <summary><i class="fa-solid fa-brain"></i> Thinking Process</summary>
                        <div class="thinking-content"></div>
                    </details>
                `;
                thinkingContainer.querySelector('.thinking-content').textContent = reasoning;
                bubble.appendChild(thinkingContainer);
            }
            
            // 2. Media Attachments Block
            if (attachments && attachments.length > 0) {
                const mediaContainer = document.createElement('div');
                mediaContainer.className = 'bubble-media-container';
                attachments.forEach(file => {
                    const mediaItem = document.createElement('div');
                    mediaItem.className = 'bubble-media-item';
                    if (file.type.startsWith('image/')) {
                        mediaItem.innerHTML = `<img src="${file.url}" alt="${file.name}" title="${file.name}" onclick="window.open('${file.url}', '_blank')">`;
                    } else if (file.type.startsWith('video/')) {
                        mediaItem.innerHTML = `<video src="${file.url}" controls></video>`;
                    } else if (file.type.startsWith('audio/')) {
                        mediaItem.innerHTML = `<audio src="${file.url}" controls></audio>`;
                    }
                    mediaContainer.appendChild(mediaItem);
                });
                bubble.appendChild(mediaContainer);
            }
            
            // 3. Text Content Block
            const textContainer = document.createElement('div');
            textContainer.className = 'text-content';
            textContainer.innerHTML = renderMarkdown(content);
            bubble.appendChild(textContainer);
            
            // Highlight Prism elements
            Prism.highlightAllUnder(bubble);
        }
        
        wrapper.appendChild(avatar);
        wrapper.appendChild(bubble);
        messagesList.appendChild(wrapper);
        
        return wrapper;
    }

    // Render markdown securely and wrap code blocks with Prism headers
    function renderMarkdown(text) {
        try {
            // Configure marked parsing
            const rawHtml = marked.parse(text);
            
            // Put inside a temporary element to manipulate the HTML DOM elements
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = rawHtml;
            
            // Format fenced code blocks with custom headers containing a copy button
            const preElements = tempDiv.querySelectorAll('pre');
            preElements.forEach(pre => {
                const codeEl = pre.querySelector('code');
                if (!codeEl) return;
                
                // Extract language class name
                let lang = 'code';
                const classes = codeEl.className.split(' ');
                const langClass = classes.find(c => c.startsWith('language-'));
                if (langClass) {
                    lang = langClass.replace('language-', '');
                }
                
                // Add header toolbar
                const header = document.createElement('div');
                header.className = 'code-block-header';
                header.innerHTML = `
                    <span class="code-lang-label">${lang}</span>
                    <button class="copy-code-btn" type="button">
                        <i class="fa-regular fa-copy"></i> Copy
                    </button>
                `;
                
                pre.prepend(header);
            });
            
            return tempDiv.innerHTML;
        } catch (e) {
            console.error("Markdown rendering error:", e);
            return escapeHTML(text).replace(/\n/g, '<br>');
        }
    }

    // Code copy implementation
    function handleCopyCode(e) {
        const copyBtn = e.target.closest('.copy-code-btn');
        if (!copyBtn) return;
        
        const pre = copyBtn.closest('pre');
        const code = pre.querySelector('code');
        if (!code) return;
        
        // We get the raw text content without the toolbar header
        const textToCopy = code.innerText;
        
        navigator.clipboard.writeText(textToCopy).then(() => {
            copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
            copyBtn.classList.add('copied');
            
            setTimeout(() => {
                copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
                copyBtn.classList.remove('copied');
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
        });
    }

    // Helper functions
    function scrollToBottom() {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    function escapeHTML(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // Execute app init
    init();
});
