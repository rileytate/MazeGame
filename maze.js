const URL = "./tmModel/";

let model, webcam, labelContainer, maxPredictions;

//let model, webcam, maxPredictions;
let currentGesture = "Neutral";
let isRunning = false;
let gameWon = false;

let usingKeys = false;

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
    document.getElementById("keys-button").style.display = "none";
    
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
    if(!usingKeys) {
        webcam.stop()
    }

    // Select the target element
    const container = document.getElementById("webcam-container");

    // Clear webcam display
    container.innerHTML = "";

    // Create a new image element
    const gifImage = document.createElement("img");

    gifImage.src = "./completedMaze.gif"; 
    
    // Add alt text for accessibility
    gifImage.alt = "Yayy you won!!!";

    gifImage.width = 400;

    // Append the image to the target element
    container.appendChild(gifImage);

    // Update Status
    document.getElementById("status").textContent = "🎉 You Won! Refresh to play again.";
}


document.addEventListener("keydown", (event) => {
    // Access the 'key' property to get the character/name of the key pressed
    const key = event.key;
    
    // Make we are using the keys
    if(isRunning && usingKeys) {
        // Example of handling a specific key, like the "Enter" key
        if (key === "w") {
            document.getElementById("status").textContent = `Current Direction: Up`;
            movePlayer("PointUp");
        } else if(key === "a") {
            document.getElementById("status").textContent = `Current Direction: Left`;
            movePlayer("PointLeft");
        } else if(key === "s") {
            document.getElementById("status").textContent = `Current Direction: Down`;
            movePlayer("PointDown");
        } else if(key === "d") {
            document.getElementById("status").textContent = `Current Direction: Right`;
            movePlayer("PointRight");
        }

        if(gameWon) {
            endGame();
        }
    }
   
})

// We will switch mode from the video to the keys
function  keysMode() {
    isRunning = true;
    usingKeys = true;

    document.getElementById("keys-button").style.display = "none";
    document.getElementById("start-button").style.display = "none";

    // Draw initial maze
    drawMaze();


}