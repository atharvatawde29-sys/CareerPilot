const API_BASE = "https://careerpilot-ioxt.onrender.com";

// Keep the existing login protection.
const token = sessionStorage.getItem("careerpilot_token");

if (!token) {
    window.location.href = "login.html";
}

function getStoredUser() {
    const storedUser = sessionStorage.getItem("careerpilot_user");
    if (!storedUser) return null;

    try {
        return JSON.parse(storedUser);
    } catch {
        return { full_name: storedUser };
    }
}

function showUserDetails() {
    const user = getStoredUser();
    const fullName = user?.full_name || user?.name || user?.email || "there";
    const firstName = String(fullName).trim().split(/\s+/)[0] || "there";

    const nameElement = document.getElementById("user-name");
    const avatarElement = document.getElementById("user-avatar");
    const dateElement = document.getElementById("today-label");

    if (nameElement) nameElement.textContent = firstName;
    if (avatarElement) avatarElement.textContent = firstName.charAt(0).toUpperCase();
    if (dateElement) {
        dateElement.textContent = new Date().toLocaleDateString(undefined, {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }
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
        throw new Error(`Failed to load ${endpoint} (${response.status})`);
    }

    return await response.json();
}

function updateCount(elementId, count) {
    const element = document.getElementById(elementId);
    if (element) element.textContent = count;
}

function formatDate(dateString) {
    if (!dateString) return "Date unavailable";

    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function createActivityItem(title, description, date) {
    const item = document.createElement("article");
    item.className = "activity-item";

    const marker = document.createElement("span");
    marker.className = "activity-marker";
    marker.setAttribute("aria-hidden", "true");
    marker.textContent = "✦";

    const copy = document.createElement("div");
    copy.className = "activity-copy";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const details = document.createElement("p");
    details.textContent = description;

    copy.append(heading, details);

    const dateText = document.createElement("time");
    dateText.className = "activity-date";
    dateText.textContent = formatDate(date);

    if (date) {
        const parsedDate = new Date(date);
        if (!Number.isNaN(parsedDate.getTime())) {
            dateText.dateTime = parsedDate.toISOString();
        }
    }

    item.append(marker, copy, dateText);
    return item;
}

async function loadDashboard() {
    const activityContainer = document.getElementById("recent-activity");
    if (!activityContainer) return;

    activityContainer.textContent = "Loading your activity...";

    const endpoints = [
        { name: "resume", url: "/api/resume/history", countId: "resume-count" },
        { name: "skills", url: "/api/skills/history", countId: "skill-count" },
        { name: "roadmaps", url: "/api/roadmap/history", countId: "roadmap-count" },
        { name: "interviews", url: "/api/interview/history", countId: "interview-count" }
    ];

    const results = await Promise.allSettled(
        endpoints.map(endpoint => fetchHistory(endpoint.url))
    );

    const activities = [];
    let successfulRequests = 0;

    results.forEach((result, index) => {
        const endpoint = endpoints[index];

        if (result.status === "rejected") {
            console.error(`Could not load ${endpoint.name}:`, result.reason);
            return;
        }

        successfulRequests += 1;
        const data = result.value;

        let records = data.analyses || data.roadmaps || data.sessions || [];
        if (!Array.isArray(records)) records = [];

        updateCount(endpoint.countId, records.length);

        records.forEach(record => {
            let title = "";
            let description = "";

            if (endpoint.name === "resume") {
                title = "Resume Analysis";
                description = record.filename || "Resume analyzed";
            } else if (endpoint.name === "skills") {
                title = "Skill Gap Analysis";
                description = record.target_role || "Skills analyzed";
            } else if (endpoint.name === "roadmaps") {
                title = "Learning Roadmap Generated";
                description = record.target_role || "Roadmap created";
            } else if (endpoint.name === "interviews") {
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
    activities.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    if (activities.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "activity-empty";
        emptyMessage.textContent = successfulRequests === 0
            ? "We couldn't load your activity right now. Please try refreshing."
            : "No recent activity found. Start using CareerPilot!";
        activityContainer.appendChild(emptyMessage);
        return;
    }

    activities.slice(0, 10).forEach(activity => {
        activityContainer.appendChild(
            createActivityItem(activity.title, activity.description, activity.date)
        );
    });
}

const refreshButton = document.getElementById("refresh-dashboard");
const dashboardStatus = document.getElementById("dashboard-status");

if (refreshButton) {
    refreshButton.addEventListener("click", async () => {
        refreshButton.disabled = true;
        refreshButton.innerHTML = "<span>↻</span> Refreshing...";
        if (dashboardStatus) dashboardStatus.textContent = "Updating your dashboard...";

        try {
            await loadDashboard();
            if (dashboardStatus) dashboardStatus.textContent = "Your dashboard is up to date.";
        } catch (error) {
            console.error("Dashboard refresh error:", error);
            if (dashboardStatus) dashboardStatus.textContent = "Could not refresh dashboard.";
        } finally {
            refreshButton.disabled = false;
            refreshButton.innerHTML = "<span>↻</span> Refresh data";
        }
    });
}

// Mobile sidebar controls.
const sidebar = document.getElementById("sidebar");
const menuButton = document.getElementById("mobile-menu-button");
const overlay = document.getElementById("sidebar-overlay");

function closeSidebar() {
    sidebar?.classList.remove("open");
    overlay?.classList.remove("visible");
    menuButton?.setAttribute("aria-expanded", "false");
}

menuButton?.addEventListener("click", () => {
    const isOpen = sidebar?.classList.toggle("open") || false;
    overlay?.classList.toggle("visible", isOpen);
    menuButton.setAttribute("aria-expanded", String(isOpen));
});

overlay?.addEventListener("click", closeSidebar);

document.querySelectorAll(".side-nav .nav-link").forEach(link => {
    link.addEventListener("click", closeSidebar);
});

// Log out safely by clearing this browser tab's session.
document.getElementById("logout-button")?.addEventListener("click", () => {
    sessionStorage.removeItem("careerpilot_token");
    sessionStorage.removeItem("careerpilot_user");
    window.location.href = "login.html";
});

showUserDetails();
loadDashboard();
