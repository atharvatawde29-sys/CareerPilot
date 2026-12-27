
const API_BASE = "https://careerpilot-ioxt.onrender.com";

const token = sessionStorage.getItem("careerpilot_token");
const savedUser = sessionStorage.getItem("careerpilot_user");

// HTML elements
const roadmapForm = document.getElementById("roadmapForm");
const targetRoleInput = document.getElementById("targetRole");
const missingSkillsInput = document.getElementById("missingSkills");
const generateButton = document.getElementById("generateRoadmapButton");
const roadmapStatus = document.getElementById("roadmapStatus");
const roadmapResults = document.getElementById("roadmapResults");
const roadmapSummary = document.getElementById("roadmapSummary");

// Authentication
if (!token) {
    window.location.href = "login.html";
}

function getAuthHeaders() {
    return {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
    };
}

function handleAuthError(response) {
    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("careerpilot_token");
        sessionStorage.removeItem("careerpilot_user");
        window.location.href = "login.html";
        return true;
    }

    return false;
}

// Display profile name
try {
    if (savedUser) {
        const user = JSON.parse(savedUser);

        document.getElementById("profileName").textContent =
            `Welcome, ${user.full_name || "User"}!`;
    }
} catch {
    document.getElementById("profileName").textContent = "Welcome!";
}

// Safely display AI-generated text
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Display generated roadmap
function displayRoadmap(data) {
    const weeks = data.roadmap || [];

    roadmapSummary.textContent =
        `${data.target_role} | Estimated duration: ${data.estimated_duration}`;

    if (!weeks.length) {
        roadmapResults.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">✦</div>
                <strong>No weekly plan available</strong>
                <p>Please try generating your roadmap again.</p>
            </div>
        `;
        return;
    }

    roadmapResults.innerHTML = `
        <article class="roadmap-card">
            <h3>Career Roadmap Overview</h3>
            <p>${escapeHTML(data.overview)}</p>
            <p><strong>Target Role:</strong> ${escapeHTML(data.target_role)}</p>
            <p><strong>Estimated Duration:</strong> ${escapeHTML(data.estimated_duration)}</p>
        </article>

        ${weeks.map(item => {
            const topics = Array.isArray(item.topics)
                ? item.topics
                : [];

            return `
                <article class="roadmap-card">

                    <h3>Week ${escapeHTML(item.week)}: ${escapeHTML(item.title)}</h3>

                    <p>
                        <strong>Focus:</strong>
                        ${escapeHTML(item.focus)}
                    </p>

                    <p><strong>Topics to Learn:</strong></p>

                    <ul>
                        ${topics.map(topic => `
                            <li>${escapeHTML(topic)}</li>
                        `).join("")}
                    </ul>

                    <p style="margin-top: 14px;">
                        <strong>Practical Task:</strong>
                        ${escapeHTML(item.practical_task)}
                    </p>

                </article>
            `;
        }).join("")}
    `;
}

// Generate roadmap
roadmapForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const targetRole = targetRoleInput.value.trim();

    const missingSkills = missingSkillsInput.value
        .split(",")
        .map(skill => skill.trim())
        .filter(skill => skill.length > 0);

    // Validate inputs
    if (!targetRole) {
        roadmapStatus.textContent = "Please select a target career role.";
        return;
    }

    if (missingSkills.length === 0) {
        roadmapStatus.textContent = "Please enter at least one skill.";
        return;
    }

    if (missingSkills.length > 30) {
        roadmapStatus.textContent = "Please enter no more than 30 skills.";
        return;
    }

    if (missingSkills.some(skill => skill.length > 100)) {
        roadmapStatus.textContent = "Each skill must be 100 characters or fewer.";
        return;
    }

    generateButton.disabled = true;
    generateButton.innerHTML = "Generating Roadmap...";

    roadmapStatus.textContent =
        "CareerPilot AI is preparing your personalized learning plan. Please wait.";

    roadmapSummary.textContent = "Generating your learning plan...";
    roadmapResults.innerHTML = "";

    try {
        const response = await fetch(
            `${API_BASE}/api/roadmap/generate`,
            {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    target_role: targetRole,
                    missing_skills: missingSkills
                })
            }
        );

        if (handleAuthError(response)) return;

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "Could not generate your learning roadmap."
            );
        }

        displayRoadmap(data);

        roadmapStatus.textContent =
            "Your personalized learning roadmap was generated successfully!";

    } catch (error) {
        roadmapStatus.textContent = error.message;
        roadmapSummary.textContent = "Unable to generate your roadmap.";

        roadmapResults.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">!</div>
                <strong>Something went wrong</strong>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

    } finally {
        generateButton.disabled = false;
        generateButton.innerHTML = 'Generate My Roadmap <span>→</span>';
    }
});

// Mobile sidebar
const menuButton = document.getElementById("menuButton");
const sidebar = document.getElementById("sidebar");

menuButton.addEventListener("click", () => {
    sidebar.classList.toggle("open");
});

// Logout
document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem("careerpilot_token");
    sessionStorage.removeItem("careerpilot_user");

    window.location.href = "login.html";
});
