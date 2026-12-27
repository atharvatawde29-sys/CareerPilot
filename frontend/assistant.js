
const API_BASE = "https://careerpilot-ioxt.onrender.com";

// Authentication
const token = sessionStorage.getItem("careerpilot_token");

if (!token) {
    window.location.href = "login.html";
}

// DOM elements
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const chatMessages = document.getElementById("chatMessages");
const sendBtn = document.getElementById("sendBtn");
const statusMessage = document.getElementById("statusMessage");

let conversationHistory = [];
let isSending = false;

// Display a chat message safely
function addMessage(text, sender) {
    const message = document.createElement("div");
    message.className = `message ${sender}-message`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = sender === "assistant" ? "✦" : "You";

    const content = document.createElement("div");
    content.className = "message-content";

    // Preserve line breaks without inserting HTML
    content.textContent = text;

    message.append(avatar, content);
    chatMessages.appendChild(message);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return message;
}

// Show status
function showStatus(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("error", isError);
}

// Display loading indicator
function showLoading() {
    const loading = document.createElement("div");
    loading.className = "message assistant-message";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = "✦";

    const content = document.createElement("div");
    content.className = "message-content";
    content.textContent = "CareerPilot AI is thinking...";

    loading.append(avatar, content);
    chatMessages.appendChild(loading);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return loading;
}

// Send message to Groq through FastAPI
async function sendMessage(message) {
    if (isSending || !message.trim()) return;

    isSending = true;
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending...";
    messageInput.disabled = true;

    showStatus("");

    addMessage(message, "user");

    // Keep recent conversation context in this browser session
    conversationHistory.push({
        role: "user",
        content: message
    });

    const loadingMessage = showLoading();

    try {
        const response = await fetch(`${API_BASE}/api/ai/chat`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: buildPrompt(message)
            })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.detail || "Unable to get an AI response."
            );
        }

        if (!data.response) {
            throw new Error("The AI returned an empty response.");
        }

        loadingMessage.remove();

        addMessage(data.response, "assistant");

        conversationHistory.push({
            role: "assistant",
            content: data.response
        });

    } catch (error) {
        loadingMessage.remove();

        showStatus(error.message, true);

        // Remove the failed message from local conversation context
        conversationHistory.pop();

    } finally {
        isSending = false;
        sendBtn.disabled = false;
        sendBtn.textContent = "Send";
        messageInput.disabled = false;
        messageInput.focus();
    }
}

// Include recent conversation context in the next request.
// The backend currently accepts one message, so context is
// included in the message text.

function buildPrompt(currentMessage) {
    const previousMessages = conversationHistory.slice(-6);

    const context = previousMessages.map(item => {
        const speaker = item.role === "user" ? "Student" : "CareerPilot AI";
        return `${speaker}: ${item.content}`;
    }).join("\n\n");

    return `You are CareerPilot, a friendly and practical AI career assistant for college students.

Follow these response formatting rules:
1. Use simple, easy-to-understand English.
2. Start with a short, direct answer.
3. Use clear headings when discussing multiple topics.
4. Use bullet points for lists and steps.
5. Keep paragraphs short, ideally 2-3 sentences.
6. Highlight important terms using plain text, not excessive symbols.
7. Give practical examples wherever useful.
8. Avoid unnecessary long explanations.
9. End with a useful next step when appropriate.

Previous conversation:
${context || "This is the beginning of the conversation."}

Student's latest question:
${currentMessage}`;
}


// Submit chat form
chatForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message) return;

    messageInput.value = "";
    messageInput.style.height = "auto";

    await sendMessage(message);
});

// Suggested questions
document.querySelectorAll(".suggestion-btn").forEach(button => {
    button.addEventListener("click", async function () {
        if (isSending) return;

        const question = this.textContent.trim();

        await sendMessage(question);
    });
});

// Automatically adjust textarea height
messageInput.addEventListener("input", function () {
    this.style.height = "auto";
    this.style.height = `${Math.min(this.scrollHeight, 120)}px`;
});

// Enter to send, Shift + Enter for a new line
messageInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        chatForm.requestSubmit();
    }
});

// Mobile sidebar
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");

menuToggle.addEventListener("click", function () {
    sidebar.classList.toggle("open");
});

document.querySelectorAll(".navigation a").forEach(link => {
    link.addEventListener("click", function () {
        sidebar.classList.remove("open");
    });
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", function () {
    sessionStorage.removeItem("careerpilot_token");
    sessionStorage.removeItem("careerpilot_user");

    window.location.href = "login.html";
});
