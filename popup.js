// DOM elements
const autoScrollBtn = document.getElementById('autoScrollBtn');
const manualBtn = document.getElementById('manualBtn');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');

// State
let selectedMode = 'auto-scroll'; // Default mode

// Initialize popup
document.addEventListener('DOMContentLoaded', function() {
    // Set up mode button event listeners
    autoScrollBtn.addEventListener('click', () => selectMode('auto-scroll'));
    manualBtn.addEventListener('click', () => selectMode('manual'));
    
    // Set up action button event listeners
    startBtn.addEventListener('click', startScraping);
    stopBtn.addEventListener('click', stopScraping);
});

// Mode selection handler
function selectMode(mode) {
    selectedMode = mode;
    
    // Update button states
    if (mode === 'auto-scroll') {
        autoScrollBtn.classList.add('active');
        manualBtn.classList.remove('active');
    } else {
        manualBtn.classList.add('active');
        autoScrollBtn.classList.remove('active');
    }
}

// Start scraping handler
async function startScraping() {
    try {
        // Get the active tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        // Check if we're on a valid X/Twitter page
        if (!tab.url.includes('x.com') && !tab.url.includes('twitter.com')) {
            alert('Please navigate to an X (Twitter) profile page first.');
            return;
        }
        
        // Send message to content script
        await chrome.tabs.sendMessage(tab.id, {
            command: 'start',
            mode: selectedMode
        });
        
        // Close the popup
        window.close();
        
    } catch (error) {
        console.error('Error starting scraping:', error);
        alert('Error starting scraping. Please make sure you\'re on an X (Twitter) page.');
    }
}

// Stop scraping handler
async function stopScraping() {
    try {
        // Get the active tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        // Send message to content script
        await chrome.tabs.sendMessage(tab.id, {
            command: 'stop'
        });
        
        // Close the popup
        window.close();
        
    } catch (error) {
        console.error('Error stopping scraping:', error);
        alert('Error stopping scraping.');
    }
}

// Handle any runtime errors
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'error') {
        alert(message.message);
    }
});

// Test background script connectivity on popup open
document.addEventListener('DOMContentLoaded', function() {
    // Test if background script is responsive
    chrome.runtime.sendMessage({ command: 'ping' }, (response) => {
        if (chrome.runtime.lastError) {
            console.warn('Background script not responding:', chrome.runtime.lastError);
        } else {
            console.log('Background script is responsive');
        }
    });
});