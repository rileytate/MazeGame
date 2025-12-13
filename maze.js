const URL = "./tmModel/";

let model, webcam, labelContainer, maxPredictions;

// Load the image model and setup the webcam
// async function init() {

//     const feedbackElement = document.getElementById("feedback");
//     if (feedbackElement) {
//         feedbackElement.innerHTML = "we are in init()!!!";
//     }

//     const modelURL = URL + "model.json";
//     const metadataURL = URL + "metadata.json";

//     // load the model and metadata
//     // Refer to tmImage.loadFromFiles() in the API to support files from a file picker
//     // or files from your local hard drive
//     // Note: the pose library adds "tmImage" object to your window (window.tmImage)
//     model = await tmImage.load(modelURL, metadataURL);
//     maxPredictions = model.getTotalClasses();

//     // Convenience function to setup a webcam
//     const flip = true; // whether to flip the webcam
//     webcam = new tmImage.Webcam(400, 400, flip); // width, height, flip
//     await webcam.setup(); // request access to the webcam
//     await webcam.play();
//     window.requestAnimationFrame(loop);

//     // append elements to the DOM
//     document.getElementById("webcam-container").appendChild(webcam.canvas);
//     labelContainer = document.getElementById("label-container");
//     for (let i = 0; i < maxPredictions; i++) { // and class labels
//         labelContainer.appendChild(document.createElement("div"));
//     }

//     // Change the button that is displayed
//     const buttonElement = document.getElementById("button-container");
//     if (buttonElement) {
//         buttonElement.innerHTML = "we are in init()!!!";
//     }
// }

// async function loop() {
//     webcam.update(); // update the webcam frame
//     await predict();
//     window.requestAnimationFrame(loop);
// }

// // run the webcam image through the image model
// async function predict() {
//     // predict can take in an image, video or canvas html element
//     const prediction = await model.predict(webcam.canvas);
//     for (let i = 0; i < maxPredictions; i++) {
//         const classPrediction =
//             prediction[i].className + ": " + prediction[i].probability.toFixed(2);
//         labelContainer.childNodes[i].innerHTML = classPrediction;
//     }
// }





// Replace this URL with your Teachable Machine model URL
//const MODEL_URL = "https://teachablemachine.withgoogle.com/models/YOUR_MODEL_ID/";

//let model, webcam, maxPredictions;
let currentGesture = "Neutral";
let isRunning = false;
let gameWon = false;

// Maze configuration
const canvas = document.getElementById('maze-container');
const ctx = canvas.getContext('2d');
const cellSize = 40;
const cols = 10;
const rows = 10;

// Player position
let player = {
    x: 0,
    y: 0,
    size: 30
};

// Maze walls (1 = wall, 0 = path)
const maze = [
    [0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
    [0, 1, 0, 1, 0, 1, 0, 1, 1, 0],
    [0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    [1, 1, 0, 1, 1, 1, 1, 1, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
    [0, 1, 1, 1, 1, 0, 1, 0, 1, 0],
    [0, 0, 0, 0, 1, 0, 1, 0, 0, 0],
    [1, 1, 1, 0, 1, 0, 1, 1, 1, 1],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 3]
];

// Goal position (3 in the maze array)
const goal = { x: 9, y: 9 };

// Initialize the model and webcam
async function init() {
    const modelURL = URL + "model.json";
    const metadataURL = URL + "metadata.json";

    // Load the model and metadata
    model = await tmImage.load(modelURL, metadataURL);
    maxPredictions = model.getTotalClasses();

    // Setup webcam
    const flip = true;
    webcam = new tmImage.Webcam(400, 400, flip);
    await webcam.setup();
    await webcam.play();
    
    // Append webcam canvas to the container
    document.getElementById("webcam-container").appendChild(webcam.canvas);
    
    isRunning = true;
    document.getElementById("status").textContent = "Game Running - Use hand gestures to move!";
    document.getElementById("start-button").style.display = "none";
    
    // Start the prediction loop
    window.requestAnimationFrame(loop);
    
    // Draw initial maze
    drawMaze();
}

// Main game loop
async function loop() {
    webcam.update();
    await predict();
    
    if (isRunning) {
        window.requestAnimationFrame(loop);
    }
}

// Predict hand gesture and update game
async function predict() {
    const prediction = await model.predict(webcam.canvas);
    
    // Find the gesture with highest probability
    let maxProb = 0;
    let detectedGesture = "Neutral";
    
    for (let i = 0; i < maxPredictions; i++) {
        if (prediction[i].probability > maxProb) {
            maxProb = prediction[i].probability;
            detectedGesture = prediction[i].className;
        }
    }
    
    // Only act on gestures with high confidence (threshold)
    if (maxProb > 0.7) {
        currentGesture = detectedGesture;
        movePlayer(detectedGesture);
    }
    
    document.getElementById("status").textContent = `Current Gesture: ${currentGesture}`;

    if(gameWon) {
        endGame();
    }
}

// Move player based on detected gesture
function movePlayer(gesture) {
    let newX = player.x;
    let newY = player.y;
    
    switch(gesture) {
        case "PointRight":
            newX = player.x + 1;
            break;
        case "PointLeft":
            newX = player.x - 1;
            break;
        case "PointUp":
            newY = player.y - 1;
            break;
        case "PointDown":
            newY = player.y + 1;
            break;
        case "Neutral":
            return; // Don't move
    }
    
    // Check boundaries and walls
    if (newX >= 0 && newX < cols && newY >= 0 && newY < rows) {
        if (maze[newY][newX] !== 1) {
            player.x = newX;
            player.y = newY;
            drawMaze();
            
            // Check if player reached the goal
            if (player.x === goal.x && player.y === goal.y) {
                document.getElementById("status").textContent = "🎉 You Won! Refresh to play again.";
                isRunning = false;
                gameWon = true;
            }
        }
    }
}

// Draw the maze and player
function drawMaze() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw maze cells
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            if (maze[y][x] === 1) {
                // Wall
                ctx.fillStyle = "#333";
                ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
            } else if (maze[y][x] === 3) {
                // Goal
                ctx.fillStyle = "#4CAF50";
                ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
            } else {
                // Path
                ctx.fillStyle = "#fff";
                ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
            }
            
            // Draw grid lines
            ctx.strokeStyle = "#ddd";
            ctx.strokeRect(x * cellSize, y * cellSize, cellSize, cellSize);
        }
    }
    
    // Draw player
    ctx.fillStyle = "#2196F3";
    ctx.beginPath();
    ctx.arc(
        player.x * cellSize + cellSize / 2,
        player.y * cellSize + cellSize / 2,
        player.size / 2,
        0,
        2 * Math.PI
    );
    ctx.fill();
}

// End the game
function endGame() {

    // Turn off the webcam
    webcam.stop()

    // Select the target element
    const container = document.getElementById("webcam-container");

    // Clear webcam display
    container.innerHTML = "";

    // Create a new image element
    const gifImage = document.createElement("img");

    gifImage.src = "./completedMaze.gif"; 
    
    // Add alt text for accessibility
    gifImage.alt = "Yayy you won!!!";

    // Append the image to the target element
    container.appendChild(gifImage);

    // Update Status
    document.getElementById("status").textContent = "🎉 You Won! Refresh to play again.";
}