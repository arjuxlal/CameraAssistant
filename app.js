// JARVIS AI Assistant Application
class JARVISAssistant {
    constructor() {
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.isListening = false;
        this.isProcessing = false;
        this.openaiApiKey = ''; // Set your OpenAI API key here
        this.weatherApiKey = 'YOUR_OPENWEATHER_API_KEY'; // Set your OpenWeatherMap API key
        
        this.initialize();
    }

    async initialize() {
        // Hide loading overlay
        setTimeout(() => {
            document.getElementById('loadingOverlay').classList.add('hidden');
        }, 1500);

        // Initialize Web Speech API
        this.initSpeechRecognition();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Initialize waveform
        this.initWaveform();
        
        // Setup navigation
        this.setupNavigation();
    }

    initSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            this.log('Speech recognition not supported in this browser', 'error');
            return;
        }

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-US';

        this.recognition.onstart = () => {
            this.isListening = true;
            this.updateMicButton(true);
            this.log('Voice recognition started', 'system');
        };

        this.recognition.onresult = (event) => {
            const transcript = Array.from(event.results)
                .map(result => result[0].transcript)
                .join('');
            
            this.handleVoiceCommand(transcript);
        };

        this.recognition.onerror = (event) => {
            this.log(`Recognition error: ${event.error}`, 'error');
            if (event.error === 'no-speech') {
                // Restart listening if no speech detected
                if (this.isListening) {
                    this.recognition.stop();
                    setTimeout(() => this.startListening(), 500);
                }
            }
        };

        this.recognition.onend = () => {
            if (this.isListening) {
                // Restart listening
                setTimeout(() => this.startListening(), 100);
            }
        };
    }

    setupEventListeners() {
        // Microphone button
        const micButton = document.getElementById('micButton');
        micButton.addEventListener('click', () => {
            if (this.isListening) {
                this.stopListening();
            } else {
                this.startListening();
            }
        });

        // Clear console
        document.getElementById('clearConsole').addEventListener('click', () => {
            document.getElementById('consoleContent').innerHTML = '';
            this.log('Console cleared', 'system');
        });

        // Chat panel
        document.getElementById('closeChat').addEventListener('click', () => {
            document.getElementById('chatPanel').classList.remove('active');
        });

        // Send chat message
        const sendChat = document.getElementById('sendChat');
        const chatInput = document.getElementById('chatInput');
        
        sendChat.addEventListener('click', () => this.sendChatMessage());
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendChatMessage();
            }
        });
    }

    setupNavigation() {
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', () => {
                navItems.forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');
                
                const page = item.dataset.page;
                this.switchPage(page);
            });
        });
    }

    switchPage(page) {
        const chatPanel = document.getElementById('chatPanel');
        
        switch(page) {
            case 'home':
                chatPanel.classList.remove('active');
                break;
            case 'chat':
                chatPanel.classList.add('active');
                break;
            case 'tasks':
                this.showResponse('Task management coming soon...');
                break;
            case 'settings':
                this.showResponse('Settings panel coming soon...');
                break;
        }
    }

    startListening() {
        if (this.recognition && !this.isListening) {
            this.recognition.start();
        }
    }

    stopListening() {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
            this.isListening = false;
            this.updateMicButton(false);
            this.log('Voice recognition stopped', 'system');
        }
    }

    updateMicButton(listening) {
        const micButton = document.getElementById('micButton');
        const micStatus = document.getElementById('micStatus');
        
        if (listening) {
            micButton.classList.add('listening');
            micStatus.textContent = 'Listening...';
            document.getElementById('systemMode').textContent = 'LISTENING';
        } else {
            micButton.classList.remove('listening');
            micStatus.textContent = 'Ready';
            document.getElementById('systemMode').textContent = 'STANDBY';
        }
    }

    handleVoiceCommand(transcript) {
        this.log(`User: ${transcript}`, 'user');
        this.updateWaveform(true);
        
        const command = transcript.toLowerCase().trim();
        
        // Check for activation phrase
        if (command.includes('hey jarvis') || command.includes('jarvis')) {
            this.speak('Yes, I am listening. How can I assist you?');
            return;
        }

        // Process commands
        if (command.includes('open youtube')) {
            this.openYouTube();
        } else if (command.includes('tell time') || command.includes('what time')) {
            this.tellTime();
        } else if (command.includes('weather') || command.includes('temperature')) {
            this.getWeather();
        } else if (command.includes('play music')) {
            this.playMusic();
        } else if (command.includes('system scan')) {
            this.systemScan();
        } else {
            // Send to OpenAI for general conversation
            this.processWithAI(transcript);
        }
    }

    openYouTube() {
        window.open('https://www.youtube.com', '_blank');
        this.showResponse('Opening YouTube...');
        this.speak('Opening YouTube for you');
        this.log('Opened YouTube', 'system');
    }

    tellTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString();
        const response = `The current time is ${timeString}`;
        this.showResponse(response);
        this.speak(response);
        this.log(`Time requested: ${timeString}`, 'system');
    }

    async getWeather() {
        this.showResponse('Fetching weather information...');
        
        // Using OpenWeatherMap API (free tier)
        const city = 'London'; // Default city, can be made dynamic
        const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${this.weatherApiKey}&units=metric`;
        
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error('Weather API error');
            
            const data = await response.json();
            const temp = Math.round(data.main.temp);
            const description = data.weather[0].description;
            const weatherText = `The temperature in ${city} is ${temp} degrees Celsius. ${description}`;
            
            this.showResponse(weatherText);
            this.speak(weatherText);
            this.log(`Weather: ${weatherText}`, 'system');
        } catch (error) {
            const errorMsg = 'Unable to fetch weather information. Please check your API key.';
            this.showResponse(errorMsg);
            this.speak(errorMsg);
            this.log('Weather fetch failed', 'error');
        }
    }

    playMusic() {
        // Open a music streaming service
        window.open('https://www.youtube.com/watch?v=jfKfPfyJRdk', '_blank');
        this.showResponse('Playing music...');
        this.speak('Playing music for you');
        this.log('Music playback started', 'system');
    }

    systemScan() {
        const overlay = document.getElementById('scanOverlay');
        overlay.classList.add('active');
        
        this.showResponse('Initiating system scan...');
        this.speak('System scan initiated');
        
        setTimeout(() => {
            overlay.classList.remove('active');
            this.showResponse('System scan complete. All systems operational.');
            this.speak('System scan complete. All systems are operational.');
            this.log('System scan completed', 'system');
        }, 2000);
    }

    async processWithAI(userMessage) {
        if (!this.openaiApiKey) {
            const response = "I'm sorry, but I need an OpenAI API key to process that request. Please configure it in the settings.";
            this.showResponse(response);
            this.speak(response);
            return;
        }

        this.isProcessing = true;
        this.showResponse('Processing...');
        
        try {
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.openaiApiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-3.5-turbo',
                    messages: [
                        {
                            role: 'system',
                            content: 'You are JARVIS, an AI assistant from Iron Man. Be helpful, concise, and futuristic in your responses.'
                        },
                        {
                            role: 'user',
                            content: userMessage
                        }
                    ],
                    max_tokens: 150
                })
            });

            if (!response.ok) throw new Error('OpenAI API error');

            const data = await response.json();
            const aiResponse = data.choices[0].message.content;
            
            this.showResponse(aiResponse);
            this.speak(aiResponse);
            this.log(`AI: ${aiResponse}`, 'ai');
        } catch (error) {
            const errorMsg = "I'm having trouble processing that request. Please try again.";
            this.showResponse(errorMsg);
            this.speak(errorMsg);
            this.log('AI processing failed', 'error');
        } finally {
            this.isProcessing = false;
        }
    }

    async sendChatMessage() {
        const input = document.getElementById('chatInput');
        const message = input.value.trim();
        
        if (!message) return;

        // Add user message to chat
        this.addChatMessage(message, 'user');
        input.value = '';

        // Process with AI
        await this.processChatWithAI(message);
    }

    async processChatWithAI(message) {
        if (!this.openaiApiKey) {
            this.addChatMessage("I need an OpenAI API key configured. Please add it in the code.", 'ai');
            return;
        }

        this.addChatMessage('Thinking...', 'ai');
        
        try {
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.openaiApiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-3.5-turbo',
                    messages: [
                        {
                            role: 'system',
                            content: 'You are JARVIS, an AI assistant from Iron Man. Be helpful, concise, and futuristic.'
                        },
                        {
                            role: 'user',
                            content: message
                        }
                    ],
                    max_tokens: 200
                })
            });

            if (!response.ok) throw new Error('OpenAI API error');

            const data = await response.json();
            const aiResponse = data.choices[0].message.content;
            
            // Remove "Thinking..." message and add actual response
            const messages = document.getElementById('chatMessages');
            messages.removeChild(messages.lastChild);
            this.addChatMessage(aiResponse, 'ai');
        } catch (error) {
            const messages = document.getElementById('chatMessages');
            if (messages.lastChild && messages.lastChild.querySelector('.message-content').textContent === 'Thinking...') {
                messages.removeChild(messages.lastChild);
            }
            this.addChatMessage("I'm having trouble processing that. Please try again.", 'ai');
        }
    }

    addChatMessage(message, type) {
        const messagesContainer = document.getElementById('chatMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${type}`;
        messageDiv.innerHTML = `<div class="message-content">${message}</div>`;
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    showResponse(text) {
        const responseDiv = document.getElementById('aiResponse');
        responseDiv.innerHTML = `
            <p class="response-text">${text}</p>
        `;
    }

    speak(text) {
        if (this.synthesis.speaking) {
            this.synthesis.cancel();
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
        this.synthesis.speak(utterance);
    }

    log(message, type = 'system') {
        const console = document.getElementById('consoleContent');
        const entry = document.createElement('div');
        entry.className = `console-entry ${type}`;
        
        const timestamp = new Date().toLocaleTimeString();
        entry.innerHTML = `
            <span class="timestamp">[${timestamp}]</span>
            <span class="message">${message}</span>
        `;
        
        console.appendChild(entry);
        console.scrollTop = console.scrollHeight;
    }

    initWaveform() {
        const canvas = document.getElementById('waveform');
        const ctx = canvas.getContext('2d');
        
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
        
        let animationFrame;
        let isActive = false;

        const drawWaveform = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            if (isActive) {
                const centerY = canvas.height / 2;
                const barWidth = 4;
                const barGap = 2;
                const maxHeight = canvas.height * 0.8;
                const barCount = Math.floor(canvas.width / (barWidth + barGap));
                
                ctx.fillStyle = '#00d1ff';
                ctx.shadowBlur = 10;
                ctx.shadowColor = '#00d1ff';
                
                for (let i = 0; i < barCount; i++) {
                    const height = Math.random() * maxHeight;
                    const x = i * (barWidth + barGap);
                    const y = centerY - height / 2;
                    
                    ctx.fillRect(x, y, barWidth, height);
                }
            }
            
            animationFrame = requestAnimationFrame(drawWaveform);
        };
        
        drawWaveform();
        
        this.updateWaveform = (active) => {
            isActive = active;
            if (!active) {
                setTimeout(() => {
                    isActive = false;
                }, 500);
            }
        };
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.jarvis = new JARVISAssistant();
});

