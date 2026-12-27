
const API_BASE = "https://careerpilot-ioxt.onrender.com";

const token = sessionStorage.getItem("careerpilot_token");

if (!token) {
    window.location.href = "login.html";
}

const interviewForm = document.getElementById("interviewForm");
const answerForm = document.getElementById("answerForm");

const targetRole = document.getElementById("targetRole");
const difficulty = document.getElementById("difficulty");
const answerInput = document.getElementById("answerInput");

const generateBtn = document.getElementById("generateBtn");
const submitAnswerBtn = document.getElementById("submitAnswerBtn");
const nextQuestionBtn = document.getElementById("nextQuestionBtn");

const questionContainer = document.getElementById("questionContainer");
const feedbackSection = document.getElementById("feedbackSection");
const statusMessage = document.getElementById("statusMessage");

let currentQuestion = "";

// Authentication headers
function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
}

// Display status messages
function showStatus(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("error", isError);
}

// Handle authentication errors
function handleAuthError(response) {
    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("careerpilot_token");
        sessionStorage.removeItem("careerpilot_user");

        alert("Your session has expired. Please log in again.");
        window.location.href = "login.html";
        return true;
    }

    return false;
}

// Read API response safely
async function readResponse(response) {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        if (handleAuthError(response)) {
            throw new Error("Session expired. Please log in again.");
        }

        throw new Error(
            data.detail || "Something went wrong. Please try again."
        );
    }

    return data;
}

// Generate interview question
async function generateQuestion() {
    const role = targetRole.value;
    const level = difficulty.value;

    if (!role) {
        showStatus("Please select a target job role.", true);
        return;
    }

    generateBtn.disabled = true;
    generateBtn.textContent = "Generating Question...";

    submitAnswerBtn.disabled = true;
    answerInput.disabled = true;
    answerInput.value = "";

    feedbackSection.hidden = true;

    questionContainer.textContent = "Generating your interview question...";
    showStatus("");

    try {
        const response = await fetch(
            `${API_BASE}/api/interview/question`,
            {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    target_role: role,
                    difficulty: level
                })
            }
        );

        const data = await readResponse(response);

        currentQuestion = data.question || "";

        if (!currentQuestion) {
            throw new Error("The server did not return an interview question.");
        }

        questionContainer.replaceChildren();

        const questionElement = document.createElement("p");
        questionElement.className = "question-text";
        questionElement.textContent = currentQuestion;

        questionContainer.appendChild(questionElement);

        answerInput.disabled = false;
        submitAnswerBtn.disabled = false;

        showStatus("Your question is ready. Good luck!");

    } catch (error) {
        questionContainer.textContent = "Could not generate a question.";
        showStatus(error.message, true);

    } finally {
        generateBtn.disabled = false;
        generateBtn.textContent = "Generate Interview Question";
    }
}

// Generate question when setup form is submitted
interviewForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    await generateQuestion();
});

// Display feedback lists safely
function displayList(elementId, items) {
    const list = document.getElementById(elementId);
    list.replaceChildren();

    const values = Array.isArray(items)
        ? items
        : items
            ? [items]
            : [];

    if (values.length === 0) {
        const item = document.createElement("li");
        item.textContent = "No information provided.";
        list.appendChild(item);
        return;
    }

    values.forEach(value => {
        const item = document.createElement("li");
        item.textContent = String(value);
        list.appendChild(item);
    });
}

// Display evaluation results
function displayFeedback(data) {
    const score = Number(data.score);

    document.getElementById("scoreValue").textContent =
        Number.isFinite(score) ? score : 0;

    document.getElementById("feedbackSummary").textContent =
        data.feedback || "Your answer has been evaluated.";

    displayList("strengthsList", data.strengths);
    displayList("improvementsList", data.improvements);

    document.getElementById("suggestedAnswer").textContent =
        data.suggested_answer || "No suggested answer was provided.";

    feedbackSection.hidden = false;

    feedbackSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// Submit answer for AI evaluation
answerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const answer = answerInput.value.trim();

    if (!currentQuestion) {
        showStatus("Generate an interview question first.", true);
        return;
    }

    if (!answer) {
        showStatus("Please write your answer first.", true);
        return;
    }

    submitAnswerBtn.disabled = true;
    submitAnswerBtn.textContent = "Evaluating Your Answer...";

    showStatus("AI is reviewing your answer. Please wait.");

    try {
        const response = await fetch(
            `${API_BASE}/api/interview/evaluate`,
            {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    target_role: targetRole.value,
                    difficulty: difficulty.value,
                    question: currentQuestion,
                    answer: answer
                })
            }
        );

        const data = await readResponse(response);

        displayFeedback(data);
        showStatus("Your interview feedback is ready!");

    } catch (error) {
        showStatus(error.message, true);

    } finally {
        submitAnswerBtn.disabled = false;
        submitAnswerBtn.textContent = "Submit Answer for Feedback";
    }
});

// Practice another question
nextQuestionBtn.addEventListener("click", async function () {
    await generateQuestion();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});

// Mobile sidebar
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");

menuToggle.addEventListener("click", function () {
    sidebar.classList.toggle("open");
});

// Close mobile sidebar after navigation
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

// =====================================
// INTERVIEW HISTORY
// =====================================

const historyList = document.getElementById("historyList");
const historyCount = document.getElementById("historyCount");
const refreshHistoryBtn = document.getElementById("refreshHistoryBtn");

async function loadInterviewHistory() {
    refreshHistoryBtn.disabled = true;
    refreshHistoryBtn.textContent = "Loading...";

    historyCount.textContent = "Loading your interview history...";
    historyList.replaceChildren();

    try {
        const response = await fetch(
            `${API_BASE}/api/interview/history`,
            {
                method: "GET",
                headers: getAuthHeaders()
            }
        );

        const data = await readResponse(response);

        const sessions = Array.isArray(data.sessions)
            ? data.sessions
            : [];

        historyCount.textContent =
            `${sessions.length} previous interview attempt(s)`;

        if (sessions.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "history-empty";
            emptyMessage.textContent =
                "No interview attempts found. Complete your first mock interview to see it here.";

            historyList.appendChild(emptyMessage);
            return;
        }

        sessions.forEach(session => {
            const card = document.createElement("div");
            card.className = "history-item";

            const details = document.createElement("div");

            const heading = document.createElement("h3");
            heading.textContent = session.target_role || "Interview Practice";

            const information = document.createElement("p");
            information.textContent =
                `${session.difficulty || "N/A"} Level`;

            const date = document.createElement("p");

            if (session.created_at) {
                const parsedDate = new Date(session.created_at);
                date.textContent = Number.isNaN(parsedDate.getTime())
                    ? String(session.created_at)
                    : parsedDate.toLocaleString();
            } else {
                date.textContent = "Date unavailable";
            }

            details.append(heading, information, date);

            const scoreElement = document.createElement("div");
            scoreElement.className = "history-score";

            let evaluation = session.evaluation;

            if (typeof evaluation === "string") {
                try {
                    evaluation = JSON.parse(evaluation);
                } catch {
                    evaluation = {};
                }
            }

            const score =
                session.score ?? evaluation?.score;

            scoreElement.textContent =
                score !== undefined && score !== null
                    ? String(score)
                    : "—";

            const scoreLabel = document.createElement("small");
            scoreLabel.textContent = "Score / 100";
            scoreElement.appendChild(scoreLabel);

            card.append(details, scoreElement);
            historyList.appendChild(card);
        });

    } catch (error) {
        historyCount.textContent = "Could not load interview history.";

        const errorMessage = document.createElement("p");
        errorMessage.className = "history-empty";
        errorMessage.textContent = error.message;

        historyList.appendChild(errorMessage);

    } finally {
        refreshHistoryBtn.disabled = false;
        refreshHistoryBtn.textContent = "Refresh History";
    }
}

// Refresh history manually
refreshHistoryBtn.addEventListener("click", loadInterviewHistory);

// Load history when the page opens
loadInterviewHistory();
