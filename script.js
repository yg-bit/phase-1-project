class ChatBuddy {
    constructor() {
        this.chatWindow = document.getElementById('chatWindow');
        this.questionInput = document.getElementById('questionInput');
        this.sendButton = document.getElementById('sendButton');
        this.data = null;
        
        this.init();
    }
    
    async init() {
        // Load the JSON data
        await this.loadData();
        
        // Set up event listeners
        this.sendButton.addEventListener('click', () => this.sendMessage());
        this.questionInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });
        
        // Focus on input
        this.questionInput.focus();
    }
    
    async loadData() {
        try {
            const response = await fetch('db.json');
            if (!response.ok) throw new Error('Failed to load db.json');
            this.data = await response.json();
        } catch (error) {
            console.error('Error loading data:', error);
            this.addMessage('bot', 'Sorry, I\'m having trouble loading my knowledge base. Please try again later.');
        }
    }
    
    async sendMessage() {
        const question = this.questionInput.value.trim();
        
        if (!question) return;
        
        // Disable input while processing
        this.setLoadingState(true);
        
        // Add user message to chat
        this.addMessage('user', question);
        
        // Clear input
        this.questionInput.value = '';
        
        // Get bot response
        const response = await this.getBotResponse(question);
        
        // Add bot message to chat
        this.addMessage('bot', response);
        
        // Re-enable input
        this.setLoadingState(false);
    }
    
    async getBotResponse(question) {
        if (!this.data) {
            return 'Sorry, I\'m having trouble accessing my knowledge base. Please try again later.';
        }
        
        // Normalize the question for comparison
        const normalizedQuestion = question.toLowerCase().trim();
        
        // Check greetings
        for (const greeting of this.data.greetings) {
            const regex = new RegExp(`\\b(${greeting.pattern})\\b`, 'i');
            if (regex.test(normalizedQuestion)) {
                return greeting.responses[Math.floor(Math.random() * greeting.responses.length)];
            }
        }
        
        // Check general conversational patterns
        for (const general of this.data.general) {
            const regex = new RegExp(`\\b(${general.pattern})\\b`, 'i');
            if (regex.test(normalizedQuestion)) {
                return general.responses[Math.floor(Math.random() * general.responses.length)];
            }
        }
        
        // Check code-related questions
        for (const codeQuestion of this.data.code_questions) {
            const regex = new RegExp(`\\b(${codeQuestion.pattern})\\b`, 'i');
            if (regex.test(normalizedQuestion)) {
                return codeQuestion.answer;
            }
        }
        
        // Check specific questions
        let matchingQuestion = this.data.questions.find(
            q => q.question.toLowerCase().trim() === normalizedQuestion
        );
        
        // If no exact match, try partial matching
        if (!matchingQuestion) {
            matchingQuestion = this.data.questions.find(q => {
                const normalizedQ = q.question.toLowerCase();
                const questionWords = normalizedQuestion.split(' ');
                return questionWords.some(word => 
                    word.length > 3 && normalizedQ.includes(word)
                );
            });
        }
        
        return matchingQuestion ? matchingQuestion.answer : this.data.default;
    }
    
    addMessage(sender, text) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        const avatar = document.createElement('div');
        avatar.className = 'avatar';
        avatar.textContent = sender === 'user' ? '👤' : '🤖';
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        
        // Process text to handle code blocks
        const messageText = document.createElement('div');
        if (sender === 'bot' && text.includes('```')) {
            // Split text into parts to handle code blocks
            const parts = text.split(/(```[\s\S]*?```)/g);
            parts.forEach(part => {
                if (part.startsWith('```') && part.endsWith('```')) {
                    // Extract language and code
                    const lines = part.split('\n');
                    const language = lines[0].replace('```', '').trim() || 'text';
                    const codeContent = lines.slice(1, -1).join('\n');
                    const pre = document.createElement('pre');
                    const code = document.createElement('code');
                    code.className = `language-${language}`;
                    code.textContent = codeContent;
                    pre.appendChild(code);
                    messageText.appendChild(pre);
                } else {
                    const p = document.createElement('p');
                    p.textContent = part;
                    messageText.appendChild(p);
                }
            });
        } else {
            const p = document.createElement('p');
            p.textContent = text;
            messageText.appendChild(p);
        }
        
        const timestamp = document.createElement('span');
        timestamp.className = 'timestamp';
        timestamp.textContent = this.getCurrentTime();
        
        messageContent.appendChild(messageText);
        messageContent.appendChild(timestamp);
        
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(messageContent);
        
        this.chatWindow.appendChild(messageDiv);
        
        // Scroll to bottom
        this.chatWindow.scrollTop = this.chatWindow.scrollHeight;
    }
    
    setLoadingState(loading) {
        this.sendButton.disabled = loading;
        this.questionInput.disabled = loading;
        
        if (loading) {
            this.sendButton.innerHTML = '<div class="loading"></div>';
        } else {
            this.sendButton.textContent = 'Send';
            this.questionInput.focus();
        }
    }
    
    getCurrentTime() {
        const now = new Date();
        return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
}

// Initialize the chat when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ChatBuddy();
});