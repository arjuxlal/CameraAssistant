/**
 * JARVIS HUD Interface - Main Application
 * Features: Webcam feed, Object detection, Voice commands, AI chat
 */

class JARVISHUD {
    constructor() {
        // Core elements
        this.video = document.getElementById('videoFeed');
        this.canvas = document.getElementById('detectionCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // UI elements
        this.scanningText = document.getElementById('scanningText');
        this.objectLabel = document.getElementById('objectLabel');
        this.aiResponse = document.getElementById('aiResponse');
        this.aiStatus = document.getElementById('aiStatus');
        this.commandInput = document.getElementById('commandInput');
        this.commandHistory = document.getElementById('commandHistory');
        this.micButton = document.getElementById('micButton');
        this.sendButton = document.getElementById('sendButton');
        
        // State management
        this.isListening = false;
        this.isProcessing = false;
        this.detectionModel = null;
        this.recognition = null;
        this.lastDetection = null;
        this.detectionInterval = null;
        this.currentStream = null;
        this.currentFacingMode = 'user'; // 'user' for front, 'environment' for back
        
        // API configuration
        this.openaiApiKey = ''; // Set your OpenAI API key here
        
        // Initialize application
        this.initialize();
    }

    /**
     * Initialize all systems
     */
    async initialize() {
        try {
            // Update loading status
            this.updateLoadingStatus('Loading AI models...');
            
            // Load object detection model
            await this.loadDetectionModel();
            
            // Initialize camera
            await this.initCamera();
            
            // Setup canvas
            this.setupCanvas();
            
            // Initialize voice recognition
            this.initVoiceRecognition();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Start detection loop
            this.startDetection();
            
            // Hide loading overlay
            setTimeout(() => {
                document.getElementById('loadingOverlay').classList.add('hidden');
                this.updateAIResponse(['System online.', 'Camera active.', 'Object detection ready.', 'Voice commands enabled.']);
            }, 2000);
            
        } catch (error) {
            console.error('Initialization error:', error);
            this.updateLoadingStatus(`Error: ${error.message}`);
            this.updateAIResponse(['System initialization failed.', error.message]);
        }
    }

    /**
     * Load TensorFlow.js COCO-SSD model for object detection
     */
    async loadDetectionModel() {
        try {
            this.updateLoadingStatus('Loading object detection model...');
            const model = await cocoSsd.load();
            this.detectionModel = model;
            this.log('Object detection model loaded', 'system');
        } catch (error) {
            console.error('Model loading error:', error);
            this.log('Object detection unavailable', 'error');
        }
    }

    /**
     * Initialize camera using getUserMedia
     */
    async initCamera(facingMode = 'user') {
        try {
            this.updateLoadingStatus('Accessing camera...');
            
            // Stop existing stream if any
            if (this.currentStream) {
                this.currentStream.getTracks().forEach(track => track.stop());
            }
            
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: facingMode
                }
            });
            
            this.currentStream = stream;
            this.currentFacingMode = facingMode;
            this.video.srcObject = stream;
            this.log(`Camera access granted (${facingMode === 'user' ? 'Front' : 'Back'})`, 'system');
        } catch (error) {
            console.error('Camera error:', error);
            this.log(`Camera access denied: ${error.message}`, 'error');
            throw error;
        }
    }

    /**
     * Switch between front and back camera
     */
    async switchCamera() {
        try {
            const cameraSwitch = document.getElementById('cameraSwitch');
            const toggleIcon = cameraSwitch.querySelector('.toggle-icon');
            
            // Add rotation animation
            toggleIcon.style.animation = 'rotateIcon 0.5s ease-in-out';
            setTimeout(() => {
                toggleIcon.style.animation = '';
            }, 500);
            
            const newFacingMode = this.currentFacingMode === 'user' ? 'environment' : 'user';
            this.log(`Switching to ${newFacingMode === 'user' ? 'front' : 'back'} camera...`, 'system');
            await this.initCamera(newFacingMode);
            
            // Update icon based on camera mode
            toggleIcon.textContent = newFacingMode === 'user' ? '📷' : '📹';
            
            this.updateAIResponse([
                `Camera switched to ${newFacingMode === 'user' ? 'front' : 'back'} view.`,
                'System recalibrated.'
            ]);
        } catch (error) {
            console.error('Camera switch error:', error);
            this.log('Camera switch failed', 'error');
            this.updateAIResponse([
                'Unable to switch camera.',
                'Please check device permissions.'
            ]);
        }
    }

    /**
     * Setup canvas for object detection overlay
     */
    setupCanvas() {
        const resizeCanvas = () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        };
        
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
    }

    /**
     * Initialize Web Speech API for voice recognition
     */
    initVoiceRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            this.log('Voice recognition not supported', 'error');
            return;
        }

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-US';

        this.recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            this.handleVoiceCommand(transcript);
        };

        this.recognition.onerror = (event) => {
            console.error('Recognition error:', event.error);
            this.stopListening();
        };

        this.recognition.onend = () => {
            if (this.isListening) {
                // Restart listening after a short delay
                setTimeout(() => {
                    if (this.isListening) {
                        this.recognition.start();
                    }
                }, 500);
            }
        };
    }

    /**
     * Setup all event listeners
     */
    setupEventListeners() {
        // Microphone button
        this.micButton.addEventListener('click', () => {
            if (this.isListening) {
                this.stopListening();
            } else {
                this.startListening();
            }
        });

        // Send button
        this.sendButton.addEventListener('click', () => {
            this.processCommand();
        });

        // Enter key in input
        this.commandInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.processCommand();
            }
        });

        // Panel toggle buttons
        const aiPanelToggle = document.getElementById('aiPanelToggle');
        const aiPanel = document.getElementById('aiPanel');
        const consoleToggle = document.getElementById('consoleToggle');
        const commandConsole = document.getElementById('commandConsole');

        // Toggle JARVIS AI Panel
        aiPanelToggle.addEventListener('click', () => {
            aiPanel.classList.toggle('hidden');
            aiPanelToggle.classList.toggle('active');
        });

        // Toggle Command Console
        consoleToggle.addEventListener('click', () => {
            commandConsole.classList.toggle('hidden');
            consoleToggle.classList.toggle('active');
        });

        // Camera switch button
        const cameraSwitch = document.getElementById('cameraSwitch');
        cameraSwitch.addEventListener('click', () => {
            this.switchCamera();
        });
    }

    /**
     * Start voice recognition
     */
    startListening() {
        if (!this.recognition) {
            this.log('Voice recognition not available', 'error');
            return;
        }

        try {
            this.recognition.start();
            this.isListening = true;
            this.micButton.classList.add('listening');
            this.scanningText.textContent = 'LISTENING...';
            this.log('Voice recognition started', 'system');
        } catch (error) {
            console.error('Recognition start error:', error);
        }
    }

    /**
     * Stop voice recognition
     */
    stopListening() {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
            this.isListening = false;
            this.micButton.classList.remove('listening');
            this.scanningText.textContent = 'SCANNING...';
            this.log('Voice recognition stopped', 'system');
        }
    }

    /**
     * Handle voice command
     */
    handleVoiceCommand(transcript) {
        this.log(`Voice: ${transcript}`, 'user');
        this.commandInput.value = transcript;
        this.processCommand(transcript);
    }

    /**
     * Process command (text or voice)
     */
    async processCommand(command = null) {
        const input = command || this.commandInput.value.trim();
        
        if (!input) return;

        this.log(`Command: ${input}`, 'user');
        this.commandInput.value = '';
        this.isProcessing = true;
        
        // Update scanning text
        this.scanningText.textContent = 'PROCESSING...';

        // Process command
        const lowerInput = input.toLowerCase();
        
        if (lowerInput.includes('open youtube')) {
            this.openYouTube();
        } else if (lowerInput.includes('time') || lowerInput.includes('what time')) {
            this.tellTime();
        } else if (lowerInput.includes('weather')) {
            await this.getWeather();
        } else if (lowerInput.includes('play music')) {
            this.playMusic();
        } else if (lowerInput.includes('scan') || lowerInput.includes('system scan')) {
            this.systemScan();
        } else {
            // Send to AI for general conversation
            await this.processWithAI(input);
        }

        this.isProcessing = false;
        this.scanningText.textContent = 'SCANNING...';
    }

    /**
     * Open YouTube
     */
    openYouTube() {
        window.open('https://www.youtube.com', '_blank');
        this.updateAIResponse(['Opening YouTube...', 'New tab launched.']);
        this.log('Opened YouTube', 'system');
    }

    /**
     * Tell current time
     */
    tellTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString();
        const dateString = now.toLocaleDateString();
        this.updateAIResponse([
            `Current time: ${timeString}`,
            `Date: ${dateString}`,
            'All systems synchronized.'
        ]);
        this.log(`Time requested: ${timeString}`, 'system');
    }

    /**
     * Get weather information (requires OpenWeatherMap API key)
     */
    async getWeather() {
        this.updateAIResponse(['Fetching weather data...']);
        
        // Note: You need to add your OpenWeatherMap API key
        const apiKey = 'YOUR_OPENWEATHER_API_KEY';
        const city = 'London'; // Default city
        
        if (apiKey === 'YOUR_OPENWEATHER_API_KEY') {
            this.updateAIResponse([
                'Weather API not configured.',
                'Please add your OpenWeatherMap API key in script.js'
            ]);
            return;
        }

        try {
            const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`;
            const response = await fetch(url);
            
            if (!response.ok) throw new Error('Weather API error');
            
            const data = await response.json();
            const temp = Math.round(data.main.temp);
            const description = data.weather[0].description;
            const humidity = data.main.humidity;
            
            this.updateAIResponse([
                `Weather in ${city}:`,
                `Temperature: ${temp}°C`,
                `Condition: ${description}`,
                `Humidity: ${humidity}%`
            ]);
            this.log(`Weather fetched: ${temp}°C`, 'system');
        } catch (error) {
            this.updateAIResponse([
                'Unable to fetch weather data.',
                'Please check your API key.'
            ]);
            this.log('Weather fetch failed', 'error');
        }
    }

    /**
     * Play music (opens online music source)
     */
    playMusic() {
        window.open('https://www.youtube.com/watch?v=jfKfPfyJRdk', '_blank');
        this.updateAIResponse([
            'Initiating music playback...',
            'Streaming service opened.'
        ]);
        this.log('Music playback started', 'system');
    }

    /**
     * System scan animation
     */
    systemScan() {
        this.updateAIResponse([
            'Initiating system scan...',
            'Analyzing all systems...',
            'Checking components...'
        ]);
        
        // Add visual scan effect
        const scanOverlay = document.createElement('div');
        scanOverlay.className = 'scan-overlay';
        scanOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(
                to bottom,
                transparent 0%,
                rgba(0, 209, 255, 0.1) 50%,
                transparent 100%
            );
            pointer-events: none;
            z-index: 5;
            animation: scanFade 2s ease-out;
        `;
        document.body.appendChild(scanOverlay);
        
        setTimeout(() => {
            scanOverlay.remove();
            this.updateAIResponse([
                'System scan complete.',
                'All systems operational.',
                'No issues detected.'
            ]);
            this.log('System scan completed', 'system');
        }, 2000);
    }

    /**
     * Process command with OpenAI API
     */
    async processWithAI(userMessage) {
        if (!this.openaiApiKey) {
            this.updateAIResponse([
                'AI chat requires OpenAI API key.',
                'Please configure it in script.js',
                'Line 30: this.openaiApiKey = "your-key-here";'
            ]);
            return;
        }

        this.updateAIResponse(['Processing with AI...', 'Analyzing request...']);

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
                            content: 'You are JARVIS, an advanced AI assistant from Iron Man. Be helpful, concise, and maintain a professional yet friendly tone. Keep responses brief and technical when appropriate.'
                        },
                        {
                            role: 'user',
                            content: userMessage
                        }
                    ],
                    max_tokens: 150,
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error?.message || 'API error');
            }

            const data = await response.json();
            const aiResponse = data.choices[0].message.content;
            
            // Split response into lines for typing animation
            const lines = aiResponse.split('\n').filter(line => line.trim());
            this.updateAIResponse(lines.length > 0 ? lines : [aiResponse]);
            this.log(`AI: ${aiResponse}`, 'ai');
            
        } catch (error) {
            console.error('AI processing error:', error);
            this.updateAIResponse([
                'Unable to process request.',
                error.message || 'Please try again.'
            ]);
            this.log('AI processing failed', 'error');
        }
    }

    /**
     * Update AI response panel with typing animation
     */
    updateAIResponse(lines) {
        this.aiResponse.innerHTML = '';
        
        lines.forEach((line, index) => {
            const p = document.createElement('p');
            p.className = 'response-line';
            p.textContent = line;
            p.style.animationDelay = `${index * 0.2}s`;
            this.aiResponse.appendChild(p);
        });
        
        // Scroll to bottom
        setTimeout(() => {
            const panelContent = this.aiResponse.parentElement;
            panelContent.scrollTop = panelContent.scrollHeight;
        }, 100);
    }

    /**
     * Start object detection loop
     */
    startDetection() {
        if (!this.detectionModel) {
            return;
        }

        const detect = async () => {
            if (this.video.readyState === this.video.HAVE_ENOUGH_DATA && !this.isProcessing) {
                try {
                    const predictions = await this.detectionModel.detect(this.video);
                    this.drawDetections(predictions);
                } catch (error) {
                    console.error('Detection error:', error);
                }
            }
            requestAnimationFrame(detect);
        };

        detect();
    }

    /**
     * Draw object detection results on canvas
     */
    drawDetections(predictions) {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (predictions.length === 0) {
            this.objectLabel.classList.remove('active');
            this.lastDetection = null;
            return;
        }

        // Get center of screen (scanner position)
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const scannerRadius = 200; // Approximate scanner radius

        // Find objects near the center scanner
        let closestObject = null;
        let closestDistance = Infinity;

        predictions.forEach(prediction => {
            const [x, y, width, height] = prediction.bbox;
            const objCenterX = x + width / 2;
            const objCenterY = y + height / 2;
            
            // Calculate distance from scanner center
            const distance = Math.sqrt(
                Math.pow(objCenterX - centerX, 2) + 
                Math.pow(objCenterY - centerY, 2)
            );

            // Check if object is within scanner range
            if (distance < scannerRadius && distance < closestDistance) {
                closestDistance = distance;
                closestObject = prediction;
            }

            // Draw bounding box
            this.ctx.strokeStyle = '#00d1ff';
            this.ctx.lineWidth = 2;
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = '#00d1ff';
            this.ctx.strokeRect(x, y, width, height);

            // Draw label
            const label = `${prediction.class} ${Math.round(prediction.score * 100)}%`;
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(x, y - 20, label.length * 8, 20);
            this.ctx.fillStyle = '#00d1ff';
            this.ctx.font = '12px Orbitron';
            this.ctx.shadowBlur = 0;
            this.ctx.fillText(label, x + 5, y - 5);
        });

        // Update object label if something is detected in center
        if (closestObject) {
            const labelText = closestObject.class.toUpperCase();
            if (this.lastDetection !== labelText) {
                this.objectLabel.textContent = labelText;
                this.objectLabel.classList.add('active');
                this.lastDetection = labelText;
            }
        } else {
            this.objectLabel.classList.remove('active');
            this.lastDetection = null;
        }
    }

    /**
     * Log message to command history
     */
    log(message, type = 'system') {
        const entry = document.createElement('div');
        entry.className = `command-entry ${type}`;
        
        const timestamp = new Date().toLocaleTimeString();
        entry.innerHTML = `<span>[${timestamp}]</span> ${message}`;
        
        this.commandHistory.appendChild(entry);
        this.commandHistory.scrollTop = this.commandHistory.scrollHeight;
    }

    /**
     * Update loading status
     */
    updateLoadingStatus(text) {
        const statusEl = document.getElementById('loadingStatus');
        if (statusEl) {
            statusEl.textContent = text;
        }
    }
}

// Initialize application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.jarvis = new JARVISHUD();
    });
} else {
    window.jarvis = new JARVISHUD();
}

