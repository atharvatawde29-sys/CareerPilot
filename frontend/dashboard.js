
const API_BASE = "https://careerpilot-ioxt.onrender.com";

// Check whether the user is logged in
const token = sessionStorage.getItem("careerpilot_token");

if (!token) {
    window.location.href = "login.html";
}

async function fetchHistory(endpoint) {
    const response = await fetch(`${API_BASE}${endpoint}`, {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    });

    if (response.status === 401) {
        sessionStorage.removeItem("careerpilot_token");
        sessionStorage.removeItem("careerpilot_user");

        window.location.href = "login.html";
        throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
        throw new Error(`Failed to load ${endpoint}`);
    }

    return await response.json();
}

function updateCount(elementId, count) {
    document.getElementById(elementId).textContent = count;
}

function formatDate(dateString) {
    if (!dateString) return "Date unavailable";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleString();
}

function createActivityItem(title, description, date) {
    const item = document.createElement("div");
    item.className = "activity-item";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const details = document.createElement("p");
    details.textContent = description;

    const dateText = document.createElement("p");
    dateText.textContent = formatDate(date);

    item.append(heading, details, dateText);

    return item;
}

async function loadDashboard() {
    const activityContainer =
        document.getElementById("recent-activity");

    activityContainer.textContent = "Loading your activity...";

    const endpoints = [
        {
            name: "resume",
            url: "/api/resume/history",
            countId: "resume-count"
        },
        {
            name: "skills",
            url: "/api/skills/history",
            countId: "skill-count"
        },
        {
            name: "roadmaps",
            url: "/api/roadmap/history",
            countId: "roadmap-count"
        },
        {
            name: "interviews",
            url: "/api/interview/history",
            countId: "interview-count"
        }
    ];

    const results = await Promise.allSettled(
        endpoints.map(endpoint => fetchHistory(endpoint.url))
    );

    const activities = [];

    results.forEach((result, index) => {
        const endpoint = endpoints[index];

        if (result.status === "rejected") {
            console.error(
                `Could not load ${endpoint.name}:`,
                result.reason
            );
            return;
        }

        const data = result.value;

        let records =
            data.analyses ||
            data.roadmaps ||
            data.sessions ||
            [];

        if (!Array.isArray(records)) {
            records = [];
        }

        updateCount(endpoint.countId, records.length);

        records.forEach(record => {
            let title = "";
            let description = "";

            if (endpoint.name === "resume") {
                title = "Resume Analysis";
                description = record.filename || "Resume analyzed";
            }

            if (endpoint.name === "skills") {
                title = "Skill Gap Analysis";
                description = record.target_role || "Skills analyzed";
            }

            if (endpoint.name === "roadmaps") {
                title = "Learning Roadmap Generated";
                description = record.target_role || "Roadmap created";
            }

            if (endpoint.name === "interviews") {
                title = "Mock Interview Completed";
                description =
                    `${record.target_role || "Interview"} | ` +
                    `Difficulty: ${record.difficulty || "N/A"} | ` +
                    `Score: ${record.score ?? "N/A"}/10`;
            }

            activities.push({
                title,
                description,
                date: record.created_at
            });
        });
    });

    activityContainer.textContent = "";

    activities.sort((a, b) => {
        return new Date(b.date || 0) - new Date(a.date || 0);
    });

    if (activities.length === 0) {
        activityContainer.textContent =
            "No recent activity found. Start using CareerPilot!";
        return;
    }

    activities.slice(0, 10).forEach(activity => {
        activityContainer.appendChild(
            createActivityItem(
                activity.title,
                activity.description,
                activity.date
            )
        );
    });
}


const refreshButton = document.getElementById("refresh-dashboard");
const dashboardStatus = document.getElementById("dashboard-status");

refreshButton.addEventListener("click", async () => {
    refreshButton.disabled = true;
    refreshButton.textContent = "Refreshing...";
    dashboardStatus.textContent = "Updating your dashboard...";

    try {
        await loadDashboard();
        dashboardStatus.textContent = "Refresh completed.";
    } catch (error) {
        console.error("Dashboard refresh error:", error);
        dashboardStatus.textContent = "Could not refresh dashboard.";
    } finally {
        refreshButton.disabled = false;
        refreshButton.textContent = "Refresh Data";
    }
});

loadDashboard();
