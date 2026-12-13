document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const appLayout = document.querySelector('.app-layout');
    const menuToggleBtn = document.getElementById('menuToggleBtn');
    const closeSidebarBtn = document.getElementById('closeSidebarBtn');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const newChatBtn = document.getElementById('newChatBtn');
    const historyList = document.getElementById('historyList');
    const chatContainer = document.getElementById('chatContainer');
    const welcomeScreen = document.getElementById('welcomeScreen');
    const messagesList = document.getElementById('messagesList');
    const chatInput = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendBtn');
    const currentChatTitle = document.getElementById('currentChatTitle');
    const apiKeyInput = document.getElementById('apiKeyInput');
    const saveApiKeyBtn = document.getElementById('saveApiKeyBtn');
    const errorBanner = document.getElementById('errorBanner');
    const errorMessage = document.getElementById('errorMessage');
    const dismissErrorBtn = document.getElementById('dismissErrorBtn');
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    const undoBtn = document.getElementById('undoBtn');

    // State Management
    let chats = JSON.parse(localStorage.getItem('gemini_chats')) || [];
    let currentChatId = JSON.parse(localStorage.getItem('gemini_current_chat_id')) || null;
    let apiKey = localStorage.getItem('gemini_api_key') || '';
    let deletedChatCache = null;
    let toastTimeout = null;

    // Initialize API Key input
    if (apiKey) {
        apiKeyInput.value = apiKey;
    }

    // Toggle Sidebar
    function toggleSidebar() {
        appLayout.classList.toggle('sidebar-open');
    }

    menuToggleBtn.addEventListener('click', toggleSidebar);
    closeSidebarBtn.addEventListener('click', toggleSidebar);
    sidebarOverlay.addEventListener('click', toggleSidebar);

    // Save API Key
    saveApiKeyBtn.addEventListener('click', () => {
        apiKey = apiKeyInput.value.trim();
        localStorage.setItem('gemini_api_key', apiKey);
        showError('API Key saved successfully!');
        errorBanner.style.background = '#d1fae5';
        errorBanner.style.color = '#065f46';
        setTimeout(() => {
            errorBanner.style.display = 'none';
            // Reset styles
            errorBanner.style.background = '';
            errorBanner.style.color = '';
        }, 3000);
    });

    // Auto-resize textarea
    chatInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
    });

    // Error handling banner
    function showError(msg) {
        errorMessage.textContent = msg;
        errorBanner.style.display = 'flex';
    }

    dismissErrorBtn.addEventListener('click', () => {
        errorBanner.style.display = 'none';
    });

    // Toast Undo Logic
    function showToast(message, onUndo) {
        toastMessage.textContent = message;
        toast.style.display = 'flex';
        
        if (toastTimeout) clearTimeout(toastTimeout);

        const handleUndo = () => {
            onUndo();
            toast.style.display = 'none';
            undoBtn.removeEventListener('click', handleUndo);
        };

        undoBtn.onclick = handleUndo;

        toastTimeout = setTimeout(() => {
            toast.style.display = 'none';
            undoBtn.onclick = null;
        }, 5000);
    }

    // Chat Management Functions
    function saveChatsToStorage() {
        localStorage.setItem('gemini_chats', JSON.stringify(chats));
        localStorage.setItem('gemini_current_chat_id', JSON.stringify(currentChatId));
    }

    function createNewChat() {
        const newChat = {
            id: 'chat_' + Date.now(),
            title: 'New Conversation',
            messages: []
        };
        chats.unshift(newChat);
        currentChatId = newChat.id;
        saveChatsToStorage();
        renderHistory();
        renderCurrentChat();
        if (window.innerWidth < 768) {
            appLayout.classList.remove('sidebar-open');
        }
    }

    newChatBtn.addEventListener('click', createNewChat);

    function deleteChat(chatId, e) {
        e.stopPropagation();
        const chatIndex = chats.findIndex(c => c.id === chatId);
        if (chatIndex === -1) return;

        deletedChatCache = {
            chat: chats[chatIndex],
            index: chatIndex
        };

        chats.splice(chatIndex, 1);

        if (currentChatId === chatId) {
            currentChatId = chats.length > 0 ? chats[0].id : null;
        }

        saveChatsToStorage();
        renderHistory();
        renderCurrentChat();

        showToast('Chat deleted', () => {
            if (deletedChatCache) {
                chats.splice(deletedChatCache.index, 0, deletedChatCache.chat);
                currentChatId = deletedChatCache.chat.id;
                deletedChatCache = null;
                saveChatsToStorage();
                renderHistory();
                renderCurrentChat();
            }
        });
    }

    function selectChat(chatId) {
        currentChatId = chatId;
        saveChatsToStorage();
        renderHistory();
        renderCurrentChat();
        if (window.innerWidth < 768) {
            appLayout.classList.remove('sidebar-open');
        }
    }

    function renderHistory() {
        historyList.innerHTML = '';
        if (chats.length === 0) {
            historyList.innerHTML = '<div style="padding: 1rem; color: var(--text-secondary); font-size: 0.85rem; text-align: center;">No history yet</div>';
            return;
        }

        chats.forEach(chat => {
            const item = document.createElement('div');
            item.className = `history-item ${chat.id === currentChatId ? 'active' : ''}`;
            
            const titleSpan = document.createElement('span');
            titleSpan.textContent = chat.title;
            titleSpan.style.flex = '1';
            titleSpan.style.overflow = 'hidden';
            titleSpan.style.textOverflow = 'ellipsis';
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-chat';
            deleteBtn.innerHTML = '&times;';
            deleteBtn.title = 'Delete chat';
            deleteBtn.addEventListener('click', (e) => deleteChat(chat.id, e));

            item.appendChild(titleSpan);
            item.appendChild(deleteBtn);
            item.addEventListener('click', () => selectChat(chat.id));

            historyList.appendChild(item);
        });
    }

    function renderCurrentChat() {
        messagesList.innerHTML = '';
        const currentChat = chats.find(c => c.id === currentChatId);

        if (!currentChat || currentChat.messages.length === 0) {
            welcomeScreen.style.display = 'block';
            currentChatTitle.textContent = 'New Conversation';
            return;
        }

        welcomeScreen.style.display = 'none';
        currentChatTitle.textContent = currentChat.title;

        currentChat.messages.forEach(msg => {
            appendMessageNode(msg.role, msg.text);
        });

        chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    function appendMessageNode(role, text) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;

        const bubble = document.createElement('div');
        bubble.className = 'message-bubble';
        bubble.textContent = text;

        messageDiv.appendChild(bubble);
        messagesList.appendChild(messageDiv);
    }

    // Gemini API Call Integration
    async function sendMessage() {
        const text = chatInput.value.trim();
        if (!text) return;

        if (!apiKey) {
            showError('Please enter and save your Gemini API Key first.');
            return;
        }

        if (!currentChatId) {
            createNewChat();
        }

        const currentChat = chats.find(c => c.id === currentChatId);
        
        // Update chat title if it's the first message
        if (currentChat.messages.length === 0) {
            currentChat.title = text.length > 30 ? text.substring(0, 30) + '...' : text;
        }

        // Add user message
        currentChat.messages.push({ role: 'user', text });
        chatInput.value = '';
        chatInput.style.height = 'auto';
        saveChatsToStorage();
        renderHistory();
        renderCurrentChat();

        // Call API
        try {
            const response = await callGeminiAPI(currentChat.messages);
            currentChat.messages.push({ role: 'assistant', text: response });
            saveChatsToStorage();
            renderCurrentChat();
        } catch (error) {
            showError(error.message);
        }
    }

    async function callGeminiAPI(messages, retries = 3, delay = 1000) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent`;
        
        const contents = messages.map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.text }]
        }));

        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': apiKey
                },
                body: JSON.stringify({ contents })
            });

            if (res.status === 429 || res.status === 503) {
                if (retries > 0) {
                    await new Promise(resolve => setTimeout(resolve, delay));
                    return callGeminiAPI(messages, retries - 1, delay * 2);
                } else {
                    throw new Error('Server is busy (429/503). Please wait a moment and try again.');
                }
            }

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error?.message || 'Failed to fetch response from Gemini API.');
            }

            const data = await res.json();
            return data.candidates[0].content.parts[0].text;
        } catch (err) {
            throw err;
        }
    }

    sendBtn.addEventListener('click', sendMessage);
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Initial Load
    if (chats.length === 0) {
        createNewChat();
    } else {
        if (!currentChatId || !chats.some(c => c.id === currentChatId)) {
            currentChatId = chats[0].id;
        }
        renderHistory();
        renderCurrentChat();
    }
});