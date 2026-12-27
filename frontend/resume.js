// ===================================
// CAREERPILOT - RESUME ANALYZER
// ===================================

const API_BASE_URL = "https://careerpilot-ioxt.onrender.com";
const RESUME_API_URL = `${API_BASE_URL}/api/resume/analyze`;

const resumeFile = document.getElementById("resumeFile");
const analyzeResumeButton = document.getElementById("analyzeResumeButton");
const resumeStatus = document.getElementById("resumeStatus");
const resumeResults = document.getElementById("resumeResults");
const fileName = document.getElementById("fileName");
const fileHint = document.getElementById("fileHint");

function getAuthHeaders(extraHeaders = {}) {
    const token = sessionStorage.getItem("careerpilot_token");

    if (!token) {
        window.location.href = "login.html";
        throw new Error("Please log in to continue.");
    }

    return {
        ...extraHeaders,
        "Authorization": `Bearer ${token}`
    };
}

function handleAuthError(response) {
    if (response.status === 401) {
        sessionStorage.removeItem("careerpilot_token");
        sessionStorage.removeItem("careerpilot_user");
        window.location.href = "login.html";
        throw new Error("Your session has expired. Please log in again.");
    }
}

// Protect this page: only signed-in users can use the analyzer.
if (!sessionStorage.getItem("careerpilot_token")) {
    window.location.href = "login.html";
}

// Show the user's name when it is available in session storage.
try {
    const storedUser = JSON.parse(sessionStorage.getItem("careerpilot_user") || "null");
    const displayName = storedUser?.full_name || storedUser?.name || storedUser?.email || "Student";
    const profileName = document.getElementById("profileName");
    const profileAvatar = document.getElementById("profileAvatar");

    if (profileName) profileName.textContent = displayName;
    if (profileAvatar) profileAvatar.textContent = displayName.charAt(0).toUpperCase();
} catch (error) {
    console.warn("Could not read the saved profile information.", error);
}

// Mobile navigation
const sidebar = document.getElementById("sidebar");
const menuButton = document.getElementById("menuButton");
const mobileOverlay = document.getElementById("mobileOverlay");

function closeSidebar() {
    sidebar?.classList.remove("open");
    mobileOverlay?.classList.remove("visible");
    menuButton?.setAttribute("aria-expanded", "false");
}

menuButton?.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("open");
    mobileOverlay?.classList.toggle("visible", isOpen);
    menuButton.setAttribute("aria-expanded", String(isOpen));
});

mobileOverlay?.addEventListener("click", closeSidebar);
document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", closeSidebar);
});

// Logout
document.getElementById("logoutButton")?.addEventListener("click", () => {
    sessionStorage.removeItem("careerpilot_token");
    sessionStorage.removeItem("careerpilot_user");
    window.location.href = "login.html";
});

// Display the selected PDF filename.
resumeFile?.addEventListener("change", () => {
    const file = resumeFile.files[0];

    if (!file) {
        fileName.textContent = "Choose a PDF file";
        fileHint.textContent = "PDF format · Maximum file size 10 MB";
        return;
    }

    fileName.textContent = file.name;
    fileHint.textContent = `${(file.size / (1024 * 1024)).toFixed(2)} MB`;
    resumeStatus.textContent = "";
    resumeStatus.classList.remove("error");
});

function createResultCard(title, content) {
    const card = document.createElement("article");
    card.className = "resume-result-card";

    const heading = document.createElement("h3");
    heading.textContent = title;
    card.appendChild(heading);

    if (Array.isArray(content)) {
        const list = document.createElement("ul");

        if (content.length > 0) {
            content.forEach(item => {
                const listItem = document.createElement("li");
                listItem.textContent = typeof item === "string" ? item : JSON.stringify(item);
                list.appendChild(listItem);
            });
        } else {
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

    const sections = [
        ["Candidate Summary", data.candidate_summary],
        ["Education", data.education],
        ["Technical Skills", data.technical_skills],
        ["Soft Skills", data.soft_skills],
        ["Experience", data.experience],
        ["Projects", data.projects],
        ["Strengths", data.strengths],
        ["Areas for Improvement", data.improvements],
        ["Recommended Actions", data.recommended_actions]
    ];

    sections.forEach(([title, content]) => {
        resumeResults.appendChild(createResultCard(title, content));
    });
}

analyzeResumeButton?.addEventListener("click", async () => {
    const file = resumeFile.files[0];

    resumeStatus.classList.remove("error");

    if (!file) {
        resumeStatus.textContent = "Please select a PDF resume first.";
        resumeStatus.classList.add("error");
        return;
    }

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf || !file.name.toLowerCase().endsWith(".pdf")) {
        resumeStatus.textContent = "Please select a PDF file.";
        resumeStatus.classList.add("error");
        return;
    }

    if (file.size === 0) {
        resumeStatus.textContent = "The selected file is empty. Please choose another PDF.";
        resumeStatus.classList.add("error");
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        resumeStatus.textContent = "File size must not exceed 10 MB.";
        resumeStatus.classList.add("error");
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    analyzeResumeButton.disabled = true;
    analyzeResumeButton.innerHTML = 'Analyzing resume <span>…</span>';
    resumeStatus.textContent = "CareerPilot is analyzing your resume. This may take a little while...";
    resumeResults.replaceChildren();

    try {
        const response = await fetch(RESUME_API_URL, {
            method: "POST",
            headers: getAuthHeaders(),
            body: formData
        });

        handleAuthError(response);

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Resume analysis failed.");
        }

        displayResumeAnalysis(data);
        resumeStatus.textContent = "Your resume analysis is complete.";
    } catch (error) {
        console.error("Resume analysis error:", error);
        resumeStatus.textContent = `Error: ${error.message}`;
        resumeStatus.classList.add("error");
    } finally {
        analyzeResumeButton.disabled = false;
        analyzeResumeButton.innerHTML = 'Analyze my resume <span>→</span>';
    }
});
