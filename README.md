# JARVIS HUD Interface

A futuristic AI assistant website inspired by Iron Man's helmet HUD interface, featuring real-time webcam object detection, voice commands, and AI-powered chat.

## Features

### Visual Design
- **Dark Holographic Theme**: Neon cyan/blue glowing UI elements
- **Live Webcam Background**: Transparent video feed with sci-fi overlay
- **Animated Scanner Reticle**: Circular targeting system with rotating rings and pulse effects
- **Glass Morphism Panels**: Frosted glass effect with backdrop blur
- **Smooth Animations**: Fade, slide, pulse, and glow effects

### Core Functionality
- **Object Detection**: Real-time object recognition using TensorFlow.js COCO-SSD
- **Voice Commands**: Web Speech API for hands-free control
- **AI Chat**: OpenAI GPT-3.5-turbo integration for intelligent responses
- **Dynamic Status Display**: Real-time system status and AI responses
- **Command Console**: History of all commands and responses

### Voice Commands
- **"Open YouTube"** - Opens YouTube in new tab
- **"Tell time"** / **"What time"** - Announces current time
- **"Weather"** - Fetches weather information
- **"Play music"** - Opens music streaming
- **"System scan"** - Initiates animated system scan

## Setup Instructions

### 1. API Keys Configuration

Open `script.js` and configure your API keys:

```javascript
// Line 30 - OpenAI API Key (for AI chat)
this.openaiApiKey = 'YOUR_OPENAI_API_KEY_HERE';

// Line 280 - OpenWeatherMap API Key (for weather)
const apiKey = 'YOUR_OPENWEATHER_API_KEY_HERE';
```

### 2. Get API Keys

#### OpenAI API Key
1. Visit https://platform.openai.com/
2. Sign up or log in
3. Navigate to API Keys section
4. Create a new secret key
5. Copy and paste into `script.js` line 30

#### OpenWeatherMap API Key (Optional)
1. Visit https://openweathermap.org/api
2. Sign up for free account
3. Get API key from dashboard
4. Paste into `script.js` line 280

### 3. Browser Requirements

- **Chrome/Edge** (Recommended) - Full Web Speech API support
- **Firefox** - Limited voice recognition support
- **Safari** - Limited support

**Important**: Web Speech API requires HTTPS (or localhost for development)

## Usage

### Object Detection
- Point your camera at objects
- Objects detected in the center scanner area will be labeled
- Labels appear below the scanner circle

### Voice Commands
1. Click the microphone button (bottom center)
2. Speak your command clearly
3. JARVIS will process and respond

### Text Commands
1. Type your command in the input box
2. Press Enter or click Send button
3. AI will respond in the left panel

### Navigation
- **Left Panel**: AI response display with typing animation
- **Center Scanner**: Real-time object detection reticle
- **Bottom Console**: Command input and history

## File Structure

```
Camera Assistant/
├── index.html      # Main HTML structure
├── style.css       # All styling and animations
├── script.js       # Application logic
└── README.md       # This file
```

## Customization

### Colors
Edit CSS variables in `style.css`:
```css
:root {
    --neon-cyan: #00d1ff;
    --neon-blue: #0080ff;
    --neon-red: #ff0040;
    --neon-green: #00ff88;
}
```

### Scanner Size
Modify in `style.css`:
```css
.scanner-container {
    width: 400px;  /* Change size */
    height: 400px;
}
```

### AI Model
Change in `script.js`:
```javascript
model: 'gpt-3.5-turbo',  // or 'gpt-4' if available
```

## Browser Compatibility

| Feature | Chrome | Edge | Firefox | Safari |
|---------|--------|------|---------|--------|
| Web Speech API | ✅ | ✅ | ⚠️ | ⚠️ |
| Object Detection | ✅ | ✅ | ✅ | ✅ |
| Webcam | ✅ | ✅ | ✅ | ✅ |
| AI Chat | ✅ | ✅ | ✅ | ✅ |

## Troubleshooting

### Camera Not Working
- Check browser permissions
- Ensure HTTPS or localhost
- Try refreshing the page

### Voice Recognition Not Working
- Use Chrome or Edge browser
- Check microphone permissions
- Ensure HTTPS connection

### Object Detection Not Working
- Check browser console for errors
- Ensure TensorFlow.js loaded correctly
- Wait for model to fully load

### AI Chat Not Responding
- Verify OpenAI API key is correct
- Check API usage limits
- Ensure you have credits in OpenAI account

## Technical Details

### Technologies Used
- **HTML5**: Structure and canvas elements
- **CSS3**: Animations, glass morphism, neon effects
- **JavaScript ES6+**: Application logic
- **TensorFlow.js**: On-device object detection
- **COCO-SSD Model**: Pre-trained object detection
- **Web Speech API**: Voice recognition
- **OpenAI API**: GPT-3.5-turbo for AI responses
- **WebRTC**: Camera access via getUserMedia

### Performance
- Object detection runs at ~10-15 FPS
- Optimized for smooth 60 FPS UI animations
- Efficient canvas rendering
- Throttled API calls

## License

This project is open source and available for personal and educational use.

## Credits

- Inspired by Iron Man's JARVIS interface
- TensorFlow.js and COCO-SSD by Google
- OpenAI GPT-3.5-turbo
- Fonts: Orbitron and Exo 2 from Google Fonts
