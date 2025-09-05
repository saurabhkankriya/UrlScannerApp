const urlList = document.getElementById('url-list');
const urlInput = document.getElementById('url-input');
const addUrlButton = document.getElementById('add-url');
let detectedUrls = new Set();
let urlHistory = [];
let isTestMode = false;

function isValidUrl(str) {
    const pattern = new RegExp('^(https?:\\/\\/)?'+ // protocol
        '((([a-z\\d]([a-z\\d-]*[a-z\\d])*)\\.)+[a-z]{2,}|'+ // domain name
        '((\\d{1,3}\\.){3}\\d{1,3}))'+ // OR ip (v4) address
        '(\\:\\d+)?(\\/[-a-z\\d%_.~+]*)*'+ // port and path
        '(\\?[;&a-z\\d%_.~+=-]*)?'+ // query string
        '(\\#[-a-z\\d_]*)?$','i'); // fragment locator
    return !!pattern.test(str);
}

function preProcessImage(imageData) {
    console.log('Pre-processing image...');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = imageData.width;
    canvas.height = imageData.height;
    ctx.putImageData(imageData, 0, 0);

    // Apply contrast
    ctx.filter = 'contrast(150%)';
    ctx.drawImage(canvas, 0, 0);

    // Apply sharpening
    ctx.filter = 'sharpen(1)';
    ctx.drawImage(canvas, 0, 0);

    return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function detectUrls() {
    console.log('Detecting URLs...');
    if (!overlay) {
        console.error('Overlay not available');
        return;
    }

    try {
        let imageData = ctx.getImageData(0, 0, overlay.width, overlay.height);
        imageData = preProcessImage(imageData);
        
        if (typeof OCRAD === 'undefined') {
            console.error('OCRAD library not loaded');
            fallbackUrlDetection();
            return;
        }

        console.log('Processing image with OCRAD...');
        const text = OCRAD(imageData);
        console.log('Detected text:', text);

        // Improved URL detection algorithm
        const urlRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)|([\w-]+\.[\w-]+(\.[^\s]+)+)/gi;
        const urls = text.match(urlRegex) || [];

        ctx.clearRect(0, 0, overlay.width, overlay.height);
        
        let detectedUrlsCount = 0;
        urls.forEach(url => {
            console.log('Potential URL detected:', url);
            if (isValidUrl(url)) {
                console.log('Valid URL confirmed:', url);
                const rect = getWordBoundingRect(url, text, overlay.width, overlay.height);
                if (rect) {
                    drawRectangle(rect);
                    addUrlToList(url);
                    detectedUrlsCount++;
                }
            }
        });

        if (detectedUrlsCount === 0) {
            console.log('No URLs detected in this frame');
        } else {
            console.log(`Detected ${detectedUrlsCount} URLs`);
        }

        if (isTestMode) {
            overlayTestUrls();
        }
    } catch (error) {
        console.error('Error in detectUrls:', error);
        fallbackUrlDetection();
    }
}

function getWordBoundingRect(word, text, width, height) {
    console.log('Getting bounding rect for:', word);
    const index = text.indexOf(word);
    if (index !== -1) {
        const x = (index % width) * (width / text.length);
        const y = Math.floor(index / width) * (height / text.length);
        const rect = {
            x: x,
            y: y,
            width: word.length * (width / text.length),
            height: height / text.length
        };
        console.log('Bounding rect:', rect);
        return rect;
    }
    console.log('Bounding rect not found');
    return null;
}

function drawRectangle(rect) {
    console.log('Drawing rectangle:', rect);
    ctx.strokeStyle = 'yellow';
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
}

function addUrlToList(url) {
    if (!detectedUrls.has(url)) {
        detectedUrls.add(url);
        urlHistory.push({url: url, timestamp: new Date().toISOString()});
        updateUrlList();
        console.log('Added URL to list:', url);
    }
}

function updateUrlList() {
    urlList.innerHTML = '';
    urlHistory.slice().reverse().forEach(item => {
        const urlItem = document.createElement('div');
        urlItem.className = 'url-item';
        urlItem.innerHTML = `
            <span class="url-text">${item.url}</span>
            <span class="url-timestamp">${new Date(item.timestamp).toLocaleString()}</span>
        `;
        urlItem.addEventListener('click', () => {
            window.open(item.url.startsWith('http') ? item.url : `http://${item.url}`, '_blank');
        });
        urlList.appendChild(urlItem);
    });
}

addUrlButton.addEventListener('click', () => {
    const url = urlInput.value.trim();
    if (isValidUrl(url)) {
        addUrlToList(url);
        urlInput.value = '';
        console.log('Manually added URL:', url);
    } else {
        alert('Please enter a valid URL');
    }
});

function startUrlDetection() {
    console.log('Starting URL detection...');
    if (!video) {
        console.error('Video element not found');
        fallbackUrlDetection();
        return;
    }

    video.addEventListener('play', function() {
        console.log('Video playback started');
        function step() {
            if (video.paused || video.ended) return;
            ctx.drawImage(video, 0, 0, overlay.width, overlay.height);
            detectUrls();
            requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    });
}

function fallbackUrlDetection() {
    console.log('Using fallback URL detection');
    const fallbackMessage = document.createElement('div');
    fallbackMessage.textContent = 'Automatic URL detection is not available. Please use the manual input below.';
    fallbackMessage.style.color = 'red';
    fallbackMessage.style.marginBottom = '10px';
    urlList.parentNode.insertBefore(fallbackMessage, urlList);
}

function testOCRAD() {
    console.log('Testing OCRAD functionality...');
    const testCanvas = document.createElement('canvas');
    const testCtx = testCanvas.getContext('2d');
    testCanvas.width = 200;
    testCanvas.height = 50;
    testCtx.font = '20px Arial';
    testCtx.fillText('Test URL: https://example.com', 10, 30);
    const imageData = testCtx.getImageData(0, 0, testCanvas.width, testCanvas.height);
    const detectedText = OCRAD(imageData);
    console.log('OCRAD test result:', detectedText);
    if (detectedText.includes('https://example.com')) {
        console.log('OCRAD test passed');
        return true;
    } else {
        console.error('OCRAD test failed');
        fallbackUrlDetection();
        return false;
    }
}

function overlayTestUrls() {
    console.log('Overlaying test URLs');
    const testUrls = [
        'https://example.com',
        'http://test.org',
        'www.replit.com'
    ];
    
    ctx.font = '20px Arial';
    ctx.fillStyle = 'white';
    
    testUrls.forEach((url, index) => {
        const x = 20;
        const y = 40 + (index * 30);
        ctx.fillText(url, x, y);
        console.log(`Test URL overlaid: ${url} at (${x}, ${y})`);
    });
}

function toggleTestMode() {
    isTestMode = !isTestMode;
    console.log(`Test mode ${isTestMode ? 'enabled' : 'disabled'}`);
    const testModeButton = document.getElementById('test-mode-button');
    testModeButton.textContent = isTestMode ? 'Disable Test Mode' : 'Enable Test Mode';
}

// Initialize
window.addEventListener('load', () => {
    if (testOCRAD()) {
        startUrlDetection();
    }
    
    // Add test mode button
    const testModeButton = document.createElement('button');
    testModeButton.id = 'test-mode-button';
    testModeButton.textContent = 'Enable Test Mode';
    testModeButton.addEventListener('click', toggleTestMode);
    document.body.appendChild(testModeButton);
});
