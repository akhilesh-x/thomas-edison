# 🔬 Thomas Edison - Twitter/X Tweet Scraper

A powerful and elegant Chrome extension for scraping tweets from Twitter/X user profiles with real-time status updates and keyboard shortcuts.

## ⚠️ **IMPORTANT WARNING**

**🚨 USE AT YOUR OWN RISK: This extension may violate X/Twitter's Terms of Service. Using automated tools to scrape data from X/Twitter could result in account suspension or other penalties. The developers are not responsible for any consequences arising from the use of this extension.**

**📋 Terms of Service Considerations:**
- **Account Suspension Risk**: X/Twitter actively monitors for automated scraping
- **Rate Limiting**: Excessive requests may trigger account restrictions  
- **Legal Compliance**: Ensure your use complies with local laws and X/Twitter's ToS
- **Personal Use Only**: This tool is for educational and personal use
- **No Warranty**: Use at your own discretion and risk

## 🙏 Credits

**Original Idea & Name**: [@haildhruv](https://x.com/haildhruv) on X/Twitter

This extension was inspired by and named after the concept shared by @haildhruv. The "Thomas Edison" branding and lightbulb theme were taken directly from their original idea.

![Thomas Edison Extension](icons/icon128.png)

## ✨ Features

- **🔄 Dual Scraping Modes**: Auto-scroll or manual scrolling
- **📊 Real-time Status Popup**: Live tweet counter with elegant UI
- **⌨️ Keyboard Shortcut**: `Ctrl + Shift + S` to instantly stop and download
- **📁 Automatic JSON Export**: Clean, structured data with engagement metrics
- **🎯 Smart Data Extraction**: Handles Twitter's abbreviated numbers (13.7K → 13700)
- **🛡️ Robust Fallback System**: Dual download methods ensure 100% reliability
- **⚡ Performance Optimized**: Throttled scraping, batch processing, smooth scrolling
- **🎨 Beautiful Dark Theme**: Consistent with modern UI standards

## 🚀 Installation

### Method 1: Load as Unpacked Extension (Development)

1. **Download/Clone** this repository to your local machine
2. **Open Chrome** and navigate to `chrome://extensions/`
3. **Enable Developer Mode** (toggle in top-right corner)
4. **Click "Load unpacked"** and select the extension folder
5. **Pin the extension** by clicking the puzzle icon and pinning Thomas Edison

### Method 2: From Chrome Web Store
*Coming soon - extension will be published to the Chrome Web Store*

## 📖 How to Use

### Quick Start
1. **Navigate** to any Twitter/X profile page (e.g., `https://x.com/username`)
2. **Click** the lightbulb icon in your Chrome toolbar
3. **Select scraping mode**:
   - **Auto-Scroll**: Automatically scrolls and collects all tweets
   - **Manual**: Scrapes as you manually scroll through the feed
4. **Click "Start Scraping"**
5. **Monitor progress** via the floating status popup
6. **Stop scraping**:
   - Press `Ctrl + Shift + S` (recommended)
   - Or click the extension icon → "Stop Scraping"
7. **JSON file downloads automatically** 📥

### Scraping Modes

#### 🤖 Auto-Scroll Mode
- Automatically scrolls to the bottom of the profile
- Collects all available tweets from the user
- Stops automatically when no new content loads
- Ideal for complete profile archival

#### 👆 Manual Mode  
- Scrapes tweets as you manually scroll
- Uses MutationObserver to detect new content
- Perfect for selective scraping
- More control over what gets scraped

## 📊 Data Structure

The extension exports a JSON file with the following structure:

```json
{
  "username": "example_user",
  "scrapeDate": "2025-01-31T15:30:45.123Z",
  "totalTweets": 150,
  "tweets": [
    {
      "id": "unique_tweet_identifier",
      "username": "example_user",
      "text": "Tweet content here...",
      "replies": "42",
      "reposts": "17", 
      "likes": "156",
      "views": "2847"
    }
    // ... more tweets
  ]
}
```

### 📈 Engagement Metrics
- **Replies**: Number of replies to the tweet
- **Reposts**: Retweets and quote tweets combined
- **Likes**: Heart reactions
- **Views**: Total view count (if available)
- **Smart Number Parsing**: Converts "13.7K" → "13700", "2.1M" → "2100000"

## 🎨 Status Popup

The floating status popup appears in the top-right corner during scraping:

```
🔬 Thomas Edison Scraping
Mode: Auto-Scroll
Tweets: 97
Press Ctrl+Shift+S to stop
```

**Features:**
- Real-time tweet counter updates
- Animated spinning loader
- Smooth slide-in/out animations
- Dark theme with yellow accents
- Non-intrusive positioning

## ⌨️ Keyboard Shortcuts

| Shortcut | Action | Context |
|----------|--------|---------|
| `Ctrl + Shift + S` | Stop scraping & download | While scraping is active |

*Note: Keyboard shortcuts work globally on any Twitter/X page*

## 🏗️ Technical Architecture

### File Structure
```
thomas-edison/
├── manifest.json          # Extension configuration
├── popup.html             # Extension popup UI
├── popup.css              # Popup styling  
├── popup.js               # Popup logic & messaging
├── content_script.js      # Main scraping engine
├── background.js          # Download handler & commands
├── icons/                 # Extension icons
│   ├── icon.svg          # Vector lightbulb icon
│   ├── icon16.png        # 16x16 toolbar icon
│   ├── icon48.png        # 48x48 extension page
│   └── icon128.png       # 128x128 Chrome store
└── README.md             # This file
```

### Key Components

#### 🎯 Content Script (`content_script.js`)
- **Tweet Detection**: Uses `[data-testid="tweet"]` selectors
- **Data Extraction**: Parses text, engagement metrics, timestamps
- **Status Management**: Shows/hides floating status popup
- **Performance**: Throttled scraping, batch processing
- **Keyboard Handling**: Global `Ctrl + Shift + S` listener

#### 🖱️ Popup Interface (`popup.html/css/js`)
- **Mode Selection**: Toggle between Auto-Scroll and Manual
- **Action Buttons**: Start/Stop scraping controls
- **Shortcut Display**: Shows keyboard shortcut info
- **Messaging**: Communicates with content script

#### 📥 Background Script (`background.js`)
- **Download Handling**: Chrome Downloads API integration
- **Command Processing**: Keyboard shortcut command handling
- **Fallback Support**: Data URL generation for service workers
- **Error Handling**: Graceful failure management

### 🔧 Permissions

The extension requires minimal permissions:
- **`activeTab`**: Access current tab content
- **`scripting`**: Inject content script
- **`downloads`**: Save JSON files

## 🚨 Troubleshooting

### Download Issues
If downloads fail, the extension automatically uses a fallback method:
1. **Primary**: Chrome Downloads API (preferred)
2. **Fallback**: Direct blob download via content script

### Performance Issues
The extension includes several optimizations:
- **Throttling**: Max 1 scrape operation per second
- **Batch Processing**: Processes 10 tweets per frame
- **Smart Scrolling**: Uses `requestAnimationFrame` for smooth scrolling
- **Auto-stop**: Detects when no new content is available

### Common Issues

**❌ "Could not establish connection" errors**
- Reload the extension at `chrome://extensions/`
- The fallback download method will activate automatically

**❌ No tweets being scraped**
- Ensure you're on a Twitter/X profile page (not home feed)
- Try refreshing the page and restarting scraping

**❌ Status popup not appearing**
- Check if the page has other extensions conflicting
- Try incognito mode to test without other extensions

## 🔒 Privacy & Security

- **No Data Collection**: All scraping happens locally in your browser
- **No External Servers**: No data is sent to external services
- **Local Storage Only**: Scraped data stays on your machine
- **Minimal Permissions**: Only requests necessary browser permissions

## 🛠️ Development

### Setup
1. Clone the repository
2. Load as unpacked extension in Chrome
3. Make changes to the code
4. Click reload button in `chrome://extensions/`

### Testing
- Test on various Twitter/X profiles
- Verify keyboard shortcuts work
- Check console for errors in DevTools
- Test both Auto-Scroll and Manual modes

### Building
No build process required - this is a vanilla JavaScript extension.

## 🎨 Design Philosophy

**Thomas Edison** embodies the spirit of invention and experimentation:
- **⚡ Fast & Efficient**: Like Edison's approach to innovation
- **💡 Intuitive**: Simple lightbulb icon represents bright ideas
- **🔬 Scientific**: Methodical data collection and export
- **🎯 Reliable**: Multiple fallback systems ensure success

## 📄 License

MIT License - Feel free to modify and distribute

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 🔮 Future Features

- [ ] Export to CSV format
- [ ] Tweet filtering and search
- [ ] Bulk profile scraping
- [ ] Advanced analytics
- [ ] Custom export templates
- [ ] Scheduled scraping

---

**Made with ⚡ by Edison's digital descendants**

*"Genius is one percent inspiration and ninety-nine percent perspiration."* - Thomas Edison

---

## 📞 Support

If you encounter any issues or have feature requests, please:
1. Check the troubleshooting section above
2. Open an issue on GitHub
3. Include browser version, OS, and steps to reproduce

**Happy Scraping!** 🔬✨