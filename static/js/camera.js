const video = document.getElementById('camera-feed');
const overlay = document.getElementById('overlay');
const ctx = overlay.getContext('2d');
const cameraContainer = document.getElementById('camera-container');

async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        video.srcObject = stream;
        video.addEventListener('loadedmetadata', () => {
            overlay.width = video.videoWidth;
            overlay.height = video.videoHeight;
        });
    } catch (error) {
        console.error('Error accessing camera:', error);
        displayCameraErrorMessage();
    }
}

function displayCameraErrorMessage() {
    const errorMessage = document.createElement('div');
    errorMessage.textContent = 'Unable to access the camera. You can still manually enter URLs below.';
    errorMessage.style.color = 'red';
    errorMessage.style.padding = '20px';
    errorMessage.style.textAlign = 'center';
    cameraContainer.innerHTML = '';
    cameraContainer.appendChild(errorMessage);
}

initCamera();
