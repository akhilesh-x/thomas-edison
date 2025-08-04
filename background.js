// Background script for Thomas Edison extension

// Listen for messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Background received message:', message.command);
    
    if (message.command === 'download') {
        handleDownload(message.data, message.username)
            .then(() => {
                sendResponse({ success: true });
            })
            .catch((error) => {
                console.error('Download failed:', error);
                sendResponse({ success: false, error: error.message });
            });
        
        // Return true to indicate we will send a response asynchronously
        return true;
    }
    
    if (message.type === 'error') {
        console.error('Content script error:', message.message);
        sendResponse({ received: true });
        return true;
    }
    
    if (message.command === 'ping') {
        console.log('Background script ping received');
        sendResponse({ pong: true });
        return true;
    }
});

// Handle the download of scraped data
async function handleDownload(scrapedTweets, username) {
    try {
        // Generate timestamp
        const timestamp = Math.floor(Date.now() / 1000); // Unix timestamp
        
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
        
        // Create data URL (works in service workers, unlike URL.createObjectURL)
        const dataUrl = 'data:application/json;charset=utf-8,' + encodeURIComponent(jsonString);
        
        // Download the file
        await chrome.downloads.download({
            url: dataUrl,
            filename: filename,
            saveAs: false // Auto-download without dialog
        });
        
        console.log(`Successfully downloaded ${scrapedTweets.length} tweets for @${username}`);
        
    } catch (error) {
        console.error('Error downloading file:', error);
        
        // Re-throw the error so the content script can catch it and use fallback
        throw error;
    }
}

// Handle extension installation
chrome.runtime.onInstalled.addListener(() => {
    console.log('Thomas Edison extension installed successfully');
});

// Handle keyboard commands
chrome.commands.onCommand.addListener(async (command) => {
    if (command === 'stop-scraping') {
        try {
            // Get the active tab
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            // Send stop message to content script
            await chrome.tabs.sendMessage(tab.id, { command: 'stop' });
            console.log('Stop scraping command sent via keyboard shortcut');
        } catch (error) {
            console.error('Error handling keyboard command:', error);
        }
    }
});

// Keep background script alive
chrome.runtime.onStartup.addListener(() => {
    console.log('Thomas Edison background script started');
});

chrome.runtime.onSuspend.addListener(() => {
    console.log('Thomas Edison background script suspended');
});