// Thomas Edison - Twitter/X Tweet Scraper Content Script

// State management
let isScraping = false;
let scrapedTweets = [];
let processedTweetIds = new Set();
let scrapingInterval = null;
let mutationObserver = null;
let currentMode = null;
let statusPopup = null;

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.command === 'start') {
        startScraping(message.mode);
        sendResponse({ success: true });
    } else if (message.command === 'stop') {
        stopScraping();
        sendResponse({ success: true });
    }
});

// Start scraping function
function startScraping(mode) {
    if (isScraping) return;
    
    console.log(`Starting ${mode} scraping...`);
    isScraping = true;
    currentMode = mode;
    scrapedTweets = [];
    processedTweetIds.clear();
    
    // Show status popup
    showStatusPopup(mode);
    
    // Initial scrape
    scrapeVisibleTweets();
    
    if (mode === 'auto-scroll') {
        startAutoScroll();
    } else if (mode === 'manual') {
        startManualMode();
    }
}

// Stop scraping function
function stopScraping() {
    if (!isScraping) return;
    
    console.log(`Stopping scraping. Collected ${scrapedTweets.length} tweets.`);
    isScraping = false;
    
    // Hide status popup
    hideStatusPopup();
    
    // Clear intervals and observers
    if (scrapingInterval) {
        clearInterval(scrapingInterval);
        scrapingInterval = null;
    }
    
    if (mutationObserver) {
        mutationObserver.disconnect();
        mutationObserver = null;
    }
    
    // Send data to background script for download
    if (scrapedTweets.length > 0) {
        const username = extractUsername();
        
        // Try background script first, then fallback to direct download
        console.log(`Attempting to download ${scrapedTweets.length} tweets...`);
        
        try {
            chrome.runtime.sendMessage({
                command: 'download',
                data: scrapedTweets,
                username: username
            }, (response) => {
                if (chrome.runtime.lastError) {
                    console.warn('Background script unavailable, using fallback download:', chrome.runtime.lastError.message);
                    downloadDataDirectly(scrapedTweets, username);
                } else if (response && !response.success) {
                    console.warn('Background script download failed, using fallback:', response.error);
                    downloadDataDirectly(scrapedTweets, username);
                } else {
                    console.log('Download completed via background script');
                }
            });
        } catch (error) {
            console.warn('Error communicating with background script, using fallback:', error.message);
            downloadDataDirectly(scrapedTweets, username);
        }
    } else {
        alert('No tweets were scraped. Make sure you\'re on a user profile page with tweets.');
    }
}

// Extract username from the page
function extractUsername() {
    // Try to get username from URL first
    const urlMatch = window.location.pathname.match(/\/([^\/]+)/);
    if (urlMatch && urlMatch[1] && urlMatch[1] !== 'home' && urlMatch[1] !== 'explore') {
        return urlMatch[1];
    }
    
    // Fallback: try to find username in the page
    const usernameElement = document.querySelector('[data-testid="UserName"] a[role="link"]');
    if (usernameElement) {
        const href = usernameElement.getAttribute('href');
        const match = href.match(/\/([^\/]+)/);
        if (match && match[1]) {
            return match[1];
        }
    }
    
    return 'unknown_user';
}

// Start auto-scroll mode
function startAutoScroll() {
    let lastScrollHeight = 0;
    let noNewContentCount = 0;
    
    scrapingInterval = setInterval(() => {
        if (!isScraping) return;
        
        // Scrape visible tweets first
        scrapeVisibleTweets();
        
        // Check if we've reached the bottom or no new content is loading
        const currentScrollHeight = document.body.scrollHeight;
        if (currentScrollHeight === lastScrollHeight) {
            noNewContentCount++;
            if (noNewContentCount >= 3) {
                console.log('Reached end of content, stopping auto-scroll');
                stopScraping();
                return;
            }
        } else {
            noNewContentCount = 0;
        }
        lastScrollHeight = currentScrollHeight;
        
        // Use requestAnimationFrame for smoother scrolling
        requestAnimationFrame(() => {
            window.scrollTo({
                top: document.body.scrollHeight,
                behavior: 'smooth'
            });
        });
        
    }, 3000); // Increased to 3 seconds to reduce performance impact
}

// Start manual mode with mutation observer
function startManualMode() {
    // Initial scrape
    scrapeVisibleTweets();
    
    // Set up mutation observer to detect new tweets
    mutationObserver = new MutationObserver((mutations) => {
        if (!isScraping) return;
        
        let shouldScrape = false;
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    // Check if new tweet elements were added
                    if (node.matches && node.matches('[data-testid="tweet"]')) {
                        shouldScrape = true;
                    } else if (node.querySelector && node.querySelector('[data-testid="tweet"]')) {
                        shouldScrape = true;
                    }
                }
            });
        });
        
        if (shouldScrape) {
            setTimeout(scrapeVisibleTweets, 500); // Small delay to let content settle
        }
    });
    
    // Start observing
    mutationObserver.observe(document.body, {
        childList: true,
        subtree: true
    });
}

// Main scraping function with throttling
let lastScrapeTime = 0;
function scrapeVisibleTweets() {
    if (!isScraping) return;
    
    // Throttle scraping to prevent performance issues
    const now = Date.now();
    if (now - lastScrapeTime < 1000) return; // Don't scrape more than once per second
    lastScrapeTime = now;
    
    const tweetElements = document.querySelectorAll('[data-testid="tweet"]');
    let newTweetsCount = 0;
    
    // Process tweets in batches to avoid blocking the main thread
    const batchSize = 10;
    let processed = 0;
    
    const processBatch = () => {
        const end = Math.min(processed + batchSize, tweetElements.length);
        
        for (let i = processed; i < end; i++) {
            try {
                const tweetData = extractTweetData(tweetElements[i]);
                if (tweetData && !processedTweetIds.has(tweetData.id)) {
                    scrapedTweets.push(tweetData);
                    processedTweetIds.add(tweetData.id);
                    newTweetsCount++;
                }
            } catch (error) {
                console.error('Error processing tweet:', error);
            }
        }
        
        processed = end;
        
        if (processed < tweetElements.length) {
            // Continue processing in next frame
            requestAnimationFrame(processBatch);
        } else if (newTweetsCount > 0) {
            console.log(`Scraped ${newTweetsCount} new tweets. Total: ${scrapedTweets.length}`);
            // Update status popup with new count
            updateStatusPopup(scrapedTweets.length);
        }
    };
    
    processBatch();
}

// Extract data from a tweet element
function extractTweetData(tweetElement) {
    try {
        // Generate unique ID for this tweet (using text + timestamp as fallback)
        const timeElement = tweetElement.querySelector('time');
        const tweetText = tweetElement.querySelector('[data-testid="tweetText"]');
        const tweetId = timeElement ? timeElement.getAttribute('datetime') + '_' + (tweetText ? tweetText.textContent.substring(0, 50) : Math.random()) : 'tweet_' + Date.now() + '_' + Math.random();
        
        // Extract username (from the profile being viewed)
        const username = extractUsername();
        
        // Extract tweet text
        const text = extractTweetText(tweetElement);
        
        // Extract engagement metrics
        const replies = extractMetric(tweetElement, 'reply');
        const reposts = extractMetric(tweetElement, 'retweet');
        const likes = extractMetric(tweetElement, 'like');
        const views = extractViews(tweetElement);
        
        return {
            id: tweetId,
            username: username,
            text: text,
            replies: replies,
            reposts: reposts,
            likes: likes,
            views: views
        };
    } catch (error) {
        console.error('Error extracting tweet data:', error);
        return null;
    }
}

// Extract tweet text content
function extractTweetText(tweetElement) {
    const textElement = tweetElement.querySelector('[data-testid="tweetText"]');
    if (textElement) {
        return textElement.textContent.trim();
    }
    return '';
}

// Extract engagement metrics (replies, reposts, likes)
function extractMetric(tweetElement, metricType) {
    try {
        const button = tweetElement.querySelector(`[data-testid="${metricType}"]`);
        if (!button) return '0';
        
        // Look for the number in the button's text content
        const buttonText = button.textContent.trim();
        
        // Extract number from the text
        const numberMatch = buttonText.match(/[\d,]+[KMB]?/);
        if (numberMatch) {
            return parseTwitterNumber(numberMatch[0]);
        }
        
        // Fallback: look for aria-label
        const ariaLabel = button.getAttribute('aria-label');
        if (ariaLabel) {
            const labelMatch = ariaLabel.match(/(\d+(?:[.,]\d+)?[KMB]?)/);
            if (labelMatch) {
                return parseTwitterNumber(labelMatch[1]);
            }
        }
        
        return '0';
    } catch (error) {
        return '0';
    }
}

// Extract view count
function extractViews(tweetElement) {
    try {
        // Look for analytics link with view count
        const analyticsLink = tweetElement.querySelector('a[href*="/analytics"]');
        if (analyticsLink) {
            const ariaLabel = analyticsLink.getAttribute('aria-label');
            if (ariaLabel && ariaLabel.includes('view')) {
                const viewMatch = ariaLabel.match(/(\d+(?:[.,]\d+)?[KMB]?)\s*view/i);
                if (viewMatch) {
                    return parseTwitterNumber(viewMatch[1]);
                }
            }
            
            // Also try the text content
            const linkText = analyticsLink.textContent.trim();
            const numberMatch = linkText.match(/(\d+(?:[.,]\d+)?[KMB]?)/);
            if (numberMatch) {
                return parseTwitterNumber(numberMatch[0]);
            }
        }
        
        // Alternative: look for any element with view-related aria-label
        const viewElements = tweetElement.querySelectorAll('[aria-label*="view" i]');
        for (const element of viewElements) {
            const ariaLabel = element.getAttribute('aria-label');
            const viewMatch = ariaLabel.match(/(\d+(?:[.,]\d+)?[KMB]?)\s*view/i);
            if (viewMatch) {
                return parseTwitterNumber(viewMatch[1]);
            }
        }
        
        return '0';
    } catch (error) {
        return '0';
    }
}

// Parse Twitter number format (handle K, M abbreviations)
function parseTwitterNumber(numberStr) {
    if (!numberStr) return '0';
    
    const cleanStr = numberStr.replace(/,/g, '').trim();
    
    if (cleanStr.includes('K')) {
        const num = parseFloat(cleanStr.replace('K', ''));
        return Math.round(num * 1000).toString();
    } else if (cleanStr.includes('M')) {
        const num = parseFloat(cleanStr.replace('M', ''));
        return Math.round(num * 1000000).toString();
    } else if (cleanStr.includes('B')) {
        const num = parseFloat(cleanStr.replace('B', ''));
        return Math.round(num * 1000000000).toString();
    } else {
        const num = parseInt(cleanStr);
        return isNaN(num) ? '0' : num.toString();
    }
}

// Status popup management
function showStatusPopup(mode) {
    // Remove existing popup if any
    hideStatusPopup();
    
    // Create status popup element
    statusPopup = document.createElement('div');
    statusPopup.id = 'thomas-edison-status';
    statusPopup.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <div class="te-spinner"></div>
            <div>
                <div class="te-title">🔬 Thomas Edison Scraping</div>
                <div class="te-mode">Mode: ${mode === 'auto-scroll' ? 'Auto-Scroll' : 'Manual'}</div>
                <div class="te-count">Tweets: <span id="te-tweet-count">0</span></div>
                <div class="te-shortcut">Press Ctrl+Shift+S to stop</div>
            </div>
        </div>
    `;
    
    // Add styles
    const styles = `
        #thomas-edison-status {
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #282828 0%, #3a3a3a 100%);
            color: #E7E9EA;
            padding: 16px;
            border-radius: 12px;
            font-family: 'Inter', Arial, sans-serif;
            font-size: 13px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
            border: 2px solid #FFD900;
            z-index: 10000;
            min-width: 250px;
            backdrop-filter: blur(10px);
            animation: te-slide-in 0.3s ease-out;
        }
        
        .te-title {
            font-weight: bold;
            font-size: 14px;
            color: #FFD900;
            margin-bottom: 4px;
        }
        
        .te-mode, .te-count {
            color: #E7E9EA;
            margin-bottom: 2px;
        }
        
        .te-shortcut {
            color: #71767B;
            font-size: 11px;
            margin-top: 4px;
        }
        
        .te-spinner {
            width: 20px;
            height: 20px;
            border: 2px solid #404040;
            border-top: 2px solid #FFD900;
            border-radius: 50%;
            animation: te-spin 1s linear infinite;
            flex-shrink: 0;
        }
        
        @keyframes te-spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        
        @keyframes te-slide-in {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        @keyframes te-slide-out {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    
    // Add styles to page if not already added
    if (!document.getElementById('thomas-edison-styles')) {
        const styleElement = document.createElement('style');
        styleElement.id = 'thomas-edison-styles';
        styleElement.textContent = styles;
        document.head.appendChild(styleElement);
    }
    
    // Add popup to page
    document.body.appendChild(statusPopup);
}

function hideStatusPopup() {
    if (statusPopup) {
        statusPopup.style.animation = 'te-slide-out 0.3s ease-out forwards';
        setTimeout(() => {
            if (statusPopup && statusPopup.parentNode) {
                statusPopup.parentNode.removeChild(statusPopup);
            }
            statusPopup = null;
        }, 300);
    }
}

function updateStatusPopup(tweetCount) {
    if (statusPopup) {
        const countElement = statusPopup.querySelector('#te-tweet-count');
        if (countElement) {
            countElement.textContent = tweetCount;
        }
    }
}

// Add keyboard shortcut listener
document.addEventListener('keydown', (event) => {
    // Ctrl+Shift+S to stop scraping
    if (event.ctrlKey && event.shiftKey && event.key === 'S') {
        event.preventDefault();
        if (isScraping) {
            console.log('Keyboard shortcut triggered: stopping scraping');
            stopScraping();
        }
    }
});

// Clean up when page unloads
window.addEventListener('beforeunload', () => {
    if (isScraping) {
        stopScraping();
    }
    hideStatusPopup();
});

// Fallback download function for when background script is unavailable
function downloadDataDirectly(scrapedTweets, username) {
    try {
        console.log('Using fallback download method...');
        
        // Generate timestamp
        const timestamp = Math.floor(Date.now() / 1000);
        
        // Create filename
        const filename = `tweets_${username}_${timestamp}.json`;
        
        // Prepare the data object
        const downloadData = {
            username: username,
            scrapeDate: new Date().toISOString(),
            totalTweets: scrapedTweets.length,
            tweets: scrapedTweets
        };
        
        // Convert to JSON string with pretty printing
        const jsonString = JSON.stringify(downloadData, null, 2);
        
        // Create blob and download link
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        // Create temporary anchor element for download
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.style.display = 'none';
        
        // Add to DOM, click, and remove
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        // Clean up the object URL
        setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 1000);
        
        console.log(`Successfully downloaded ${scrapedTweets.length} tweets for @${username} using fallback method`);
        
    } catch (error) {
        console.error('Error in fallback download:', error);
        alert('Failed to download file. Please try again.');
    }
}

console.log('Thomas Edison content script loaded');