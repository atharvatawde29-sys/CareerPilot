
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatMessages = document.getElementById("chatMessages");
const sendButton = document.getElementById("sendButton");

const API_URL = "http://127.0.0.1:8000/api/ai/chat";


function addMessage(message, sender) {
    const messageElement = document.createElement("div");

    messageElement.classList.add("message");

    if (sender === "user") {
        messageElement.classList.add("user-message");
    } else {
        messageElement.classList.add("ai-message");
    }

    // textContent safely displays text without interpreting HTML
    messageElement.textContent = message;

    chatMessages.appendChild(messageElement);

    messageElement.scrollIntoView({
        behavior: "smooth",
        block: "end"
    });

    return messageElement;
}


async function sendMessage(message) {

    addMessage(message, "user");

    const loadingMessage = addMessage(
        "CareerPilot is thinking...",
        "ai"
    );

    sendButton.disabled = true;
    sendButton.textContent = "Thinking...";

    try {

        const response = await fetch(API_URL, {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: message
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "Something went wrong."
            );
        }

        loadingMessage.textContent = data.response;

    } catch (error) {

        loadingMessage.textContent =
            "Sorry, I couldn't connect to CareerPilot. " +
            error.message;

        console.error("CareerPilot error:", error);

    } finally {

        sendButton.disabled = false;
        sendButton.textContent = "Send ↑";
        userInput.focus();

    }
}


// Handle form submission
chatForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const message = userInput.value.trim();

    if (!message) {
        return;
    }

    const welcomeMessage =
        document.querySelector(".welcome-message");

    welcomeMessage.style.display = "none";

    userInput.value = "";

    await sendMessage(message);

});


// Enter sends the message; Shift + Enter adds a new line
userInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        chatForm.requestSubmit();

    }

});
