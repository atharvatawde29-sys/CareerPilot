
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
// ===================================
// RESUME ANALYZER - FRONTEND
// ===================================

const resumeFile = document.getElementById("resumeFile");
const analyzeResumeButton = document.getElementById("analyzeResumeButton");
const resumeStatus = document.getElementById("resumeStatus");
const resumeResults = document.getElementById("resumeResults");

const RESUME_API_URL = "http://127.0.0.1:8000/api/resume/analyze";

function createResultCard(title, content) {
    const card = document.createElement("div");
    card.className = "resume-result-card";

    const heading = document.createElement("h3");
    heading.textContent = title;
    card.appendChild(heading);

    if (Array.isArray(content)) {
        const list = document.createElement("ul");

        content.forEach(item => {
            const listItem = document.createElement("li");
            listItem.textContent = item;
            list.appendChild(listItem);
        });

        if (content.length === 0) {
            const item = document.createElement("li");
            item.textContent = "Not provided in the resume.";
            list.appendChild(item);
        }

        card.appendChild(list);
    } else {
        const paragraph = document.createElement("p");
        paragraph.textContent = content || "Not provided in the resume.";
        card.appendChild(paragraph);
    }

    return card;
}

function displayResumeAnalysis(data) {
    resumeResults.replaceChildren();

    resumeResults.appendChild(
        createResultCard("Candidate Summary", data.candidate_summary)
    );

    resumeResults.appendChild(
        createResultCard("Education", data.education)
    );

    resumeResults.appendChild(
        createResultCard("Technical Skills", data.technical_skills)
    );

    resumeResults.appendChild(
        createResultCard("Soft Skills", data.soft_skills)
    );

    resumeResults.appendChild(
        createResultCard("Experience", data.experience)
    );

    resumeResults.appendChild(
        createResultCard("Projects", data.projects)
    );

    resumeResults.appendChild(
        createResultCard("Strengths", data.strengths)
    );

    resumeResults.appendChild(
        createResultCard("Areas for Improvement", data.improvements)
    );

    resumeResults.appendChild(
        createResultCard("Recommended Actions", data.recommended_actions)
    );
}

analyzeResumeButton.addEventListener("click", async function () {

    const file = resumeFile.files[0];

    // Check whether a file is selected
    if (!file) {
        resumeStatus.textContent = "Please select a PDF resume first.";
        return;
    }

    // Check file type
    if (file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")) {
        resumeStatus.textContent = "Please select a PDF file.";
        return;
    }

    // Check file size (10 MB)
    if (file.size > 10 * 1024 * 1024) {
        resumeStatus.textContent = "File size must not exceed 10 MB.";
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    analyzeResumeButton.disabled = true;
    analyzeResumeButton.textContent = "Analyzing...";
    resumeStatus.textContent = "CareerPilot is analyzing your resume...";
    resumeResults.replaceChildren();

    try {
        const response = await fetch(RESUME_API_URL, {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Resume analysis failed.");
        }

        displayResumeAnalysis(data);

        resumeStatus.textContent =
            "Resume analysis completed successfully!";

    } catch (error) {
        console.error("Resume analysis error:", error);

        resumeStatus.textContent =
            "Error: " + error.message;

    } finally {
        analyzeResumeButton.disabled = false;
        analyzeResumeButton.textContent = "Analyze Resume";
    }
});