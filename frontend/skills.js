
// ===================================
// CAREERPILOT SKILL GAP ANALYSIS
// ===================================

const API_BASE = "https://careerpilot-ioxt.onrender.com";

const SKILL_API_URL =
    `${API_BASE}/api/skills/analyze-resume`;


// ===================================
// HTML ELEMENTS
// ===================================

const skillResumeFile =
    document.getElementById("skillResumeFile");

const targetRole =
    document.getElementById("targetRole");

const analyzeSkillsButton =
    document.getElementById("analyzeSkillsButton");

const skillStatus =
    document.getElementById("skillStatus");

const skillResults =
    document.getElementById("skillResults");

const fileName =
    document.getElementById("fileName");


// ===================================
// AUTHENTICATION
// ===================================

function getAuthHeaders(extraHeaders = {}) {

    const token =
        sessionStorage.getItem("careerpilot_token");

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

        throw new Error(
            "Your session has expired. Please log in again."
        );
    }
}


// ===================================
// STATUS MESSAGE
// ===================================

function setStatus(message, type = "") {

    skillStatus.textContent = message;

    skillStatus.className =
        `status-message ${type}`.trim();
}


// ===================================
// CREATE SKILL RESULT CARD
// ===================================

function createSkillCard(title, items) {

    const card = document.createElement("div");

    card.className = "skill-result-card";

    const heading = document.createElement("h3");

    heading.textContent = title;

    card.appendChild(heading);

    const list = document.createElement("ul");

    if (Array.isArray(items) && items.length > 0) {

        items.forEach(skill => {

            const item = document.createElement("li");

            item.textContent = skill;

            list.appendChild(item);

        });

    } else {

        const item = document.createElement("li");

        item.textContent = "No skills listed.";

        list.appendChild(item);
    }

    card.appendChild(list);

    return card;
}


// ===================================
// DISPLAY SKILL ANALYSIS
// ===================================

function displaySkillResults(data) {

    skillResults.replaceChildren();


    // Candidate Summary

    const summaryCard =
        document.createElement("div");

    summaryCard.className =
        "skill-result-card";

    const summaryHeading =
        document.createElement("h3");

    summaryHeading.textContent =
        "Candidate Summary";

    const summaryText =
        document.createElement("p");

    summaryText.textContent =
        data.candidate_summary ||
        "No summary available.";

    summaryCard.append(
        summaryHeading,
        summaryText
    );

    skillResults.appendChild(summaryCard);


    // Skill Match Percentage

    const percentageCard =
        document.createElement("div");

    percentageCard.className =
        "skill-result-card match-card";

    const matchTopline =
        document.createElement("div");

    matchTopline.className =
        "match-topline";

    const percentageHeading =
        document.createElement("h3");

    percentageHeading.textContent =
        "Your Skill Match";

    const percentageNumber =
        document.createElement("span");

    const percentage = Math.max(
        0,
        Math.min(100, Number(data.match_percentage) || 0)
    );

    percentageNumber.className =
        "match-number";

    percentageNumber.textContent =
        `${percentage}%`;

    matchTopline.append(
        percentageHeading,
        percentageNumber
    );

    const progress =
        document.createElement("div");

    progress.className =
        "skill-progress";

    const progressFill =
        document.createElement("div");

    progressFill.className =
        "skill-progress-fill";

    progressFill.style.width =
        `${percentage}%`;

    progress.appendChild(progressFill);

    percentageCard.append(
        matchTopline,
        progress
    );

    skillResults.appendChild(percentageCard);


    // Matched Skills

    skillResults.appendChild(
        createSkillCard(
            "Matched Skills",
            data.matched_skills
        )
    );


    // Missing Skills

    skillResults.appendChild(
        createSkillCard(
            "Skills to Improve",
            data.missing_skills
        )
    );

}


// ===================================
// SHOW SELECTED FILE NAME
// ===================================

skillResumeFile.addEventListener(
    "change",
    function () {

        const file = skillResumeFile.files[0];

        fileName.textContent =
            file ? file.name : "Choose your resume";

        setStatus("");
    }
);


// ===================================
// ANALYZE SKILLS BUTTON
// ===================================

analyzeSkillsButton.addEventListener(
    "click",
    async function () {

        const file = skillResumeFile.files[0];


        // Validate file

        if (!file) {

            setStatus(
                "Please upload your PDF resume.",
                "error"
            );

            return;
        }


        // Validate PDF format

        if (
            !file.name.toLowerCase().endsWith(".pdf") ||
            (file.type && file.type !== "application/pdf")
        ) {

            setStatus(
                "Please select a valid PDF file.",
                "error"
            );

            return;
        }


        // Validate file size

        if (file.size > 10 * 1024 * 1024) {

            setStatus(
                "File size must not exceed 10 MB.",
                "error"
            );

            return;
        }


        // Get selected role

        const selectedRole = targetRole.value;


        // Prepare FormData

        const formData = new FormData();

        formData.append("file", file);


        // Loading state

        analyzeSkillsButton.disabled = true;

        analyzeSkillsButton.textContent =
            "Analyzing...";

        setStatus(
            "CareerPilot is comparing your skills with the selected role..."
        );

        skillResults.replaceChildren();


        try {

            // Send request to backend

            const response = await fetch(
                `${SKILL_API_URL}?target_role=${encodeURIComponent(selectedRole)}`,
                {
                    method: "POST",

                    headers: getAuthHeaders(),

                    body: formData
                }
            );

            handleAuthError(response);


            const data = await response.json();


            if (!response.ok) {

                throw new Error(
                    data.detail || "Skill analysis failed."
                );
            }


            // Display results

            displaySkillResults(data);


            setStatus(
                "Skill gap analysis completed successfully!",
                "success"
            );


        } catch (error) {

            console.error(
                "Skill analysis error:",
                error
            );

            setStatus(
                "Error: " + error.message,
                "error"
            );

        } finally {

            analyzeSkillsButton.disabled = false;

            analyzeSkillsButton.innerHTML =
                'Analyze My Skills <span>→</span>';

        }

    }
);


// ===================================
// USER PROFILE
// ===================================

try {

    const user = JSON.parse(
        sessionStorage.getItem("careerpilot_user") || "{}"
    );

    const displayName =
        user.full_name || user.name || "Student";

    document.getElementById("userName").textContent =
        displayName;

    document.getElementById("userEmail").textContent =
        user.email || "CareerPilot member";

    document.getElementById("userAvatar").textContent =
        displayName.charAt(0).toUpperCase();

} catch {

    document.getElementById("userName").textContent =
        "Student";

}


// ===================================
// LOGOUT
// ===================================

document.getElementById("logoutButton")
    .addEventListener("click", function () {

        sessionStorage.removeItem("careerpilot_token");

        sessionStorage.removeItem("careerpilot_user");

        window.location.href = "login.html";

    });


// ===================================
// MOBILE SIDEBAR
// ===================================

const sidebar =
    document.getElementById("sidebar");

const sidebarOverlay =
    document.getElementById("sidebarOverlay");


function closeSidebar() {

    sidebar.classList.remove("open");

    sidebarOverlay.classList.remove("show");

}


document.getElementById("menuButton")
    .addEventListener("click", function () {

        sidebar.classList.add("open");

        sidebarOverlay.classList.add("show");

    });


sidebarOverlay.addEventListener(
    "click",
    closeSidebar
);


// ===================================
// PROTECT PAGE
// ===================================

if (!sessionStorage.getItem("careerpilot_token")) {

    window.location.href = "login.html";

}
