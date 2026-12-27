
const API_BASE = "https://careerpilot-ioxt.onrender.com";

const token = sessionStorage.getItem("careerpilot_token");
const savedUser = sessionStorage.getItem("careerpilot_user");

const resumeInput = document.getElementById("jobResumeFile");
const findJobsButton = document.getElementById("findJobsButton");
const jobStatus = document.getElementById("jobStatus");
const jobResults = document.getElementById("jobResults");
const jobCount = document.getElementById("jobCount");

if (!token) {
    window.location.href = "login.html";
}

function getAuthHeaders() {
    return {
        "Authorization": `Bearer ${token}`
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

// Display user name
try {
    if (savedUser) {
        const user = JSON.parse(savedUser);
        document.getElementById("profileName").textContent =
            `Welcome, ${user.full_name || "User"}!`;
    }
} catch {
    document.getElementById("profileName").textContent = "Welcome!";
}

// Prevent HTML injection when displaying API data
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Display job results
function displayJobs(data) {
    const jobs = data.jobs || [];

    jobCount.textContent = `${data.total_jobs ?? jobs.length} matching opportunities found`;

    if (jobs.length === 0) {
        jobResults.innerHTML =
            '<p class="empty-message">No matching jobs were found. Try another resume.</p>';
        return;
    }

    jobResults.innerHTML = jobs.map(job => {
        const percentage = Math.max(
            0,
            Math.min(100, Number(job.match_percentage) || 0)
        );

        const matchedSkills = Array.isArray(job.matched_skills)
            ? job.matched_skills
            : [];

        const missingSkills = Array.isArray(job.missing_skills)
            ? job.missing_skills
            : [];

        return `
            <article class="job-card">

                <h3>${escapeHTML(job.title)}</h3>

                <p class="job-company">
                    ${escapeHTML(job.company)}
                </p>

                <div class="job-details">
                    <span>${escapeHTML(job.location)}</span>
                    <span>${escapeHTML(job.job_type)}</span>
                </div>

                <div class="match-label">
                    <span>Skill Match</span>
                    <span>${percentage}%</span>
                </div>

                <div class="progress-track">
                    <div class="progress-fill"
                         style="width: ${percentage}%">
                    </div>
                </div>

                <p>${escapeHTML(job.description)}</p>

                <div class="job-skills">
                    <strong>Matched Skills</strong>
                    ${matchedSkills.length
                        ? matchedSkills.map(skill =>
                            `<span>${escapeHTML(skill)}</span>`
                        ).join(", ")
                        : "No matched skills"}
                </div>

                <div class="job-skills">
                    <strong>Skills to Improve</strong>
                    ${missingSkills.length
                        ? missingSkills.map(skill =>
                            `<span>${escapeHTML(skill)}</span>`
                        ).join(", ")
                        : "No missing skills"}
                </div>

            </article>
        `;
    }).join("");
}

// Find matching jobs
findJobsButton.addEventListener("click", async () => {
    const file = resumeInput.files[0];

    jobResults.innerHTML = "";
    jobCount.textContent = "Finding matching opportunities...";

    if (!file) {
        jobStatus.textContent = "Please upload your resume first.";
        return;
    }

    if (
        !file.name.toLowerCase().endsWith(".pdf") ||
        (file.type && file.type !== "application/pdf")
    ) {
        jobStatus.textContent = "Please upload a valid PDF file.";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        jobStatus.textContent = "File size must not exceed 10 MB.";
        return;
    }

    findJobsButton.disabled = true;
    findJobsButton.textContent = "Analyzing Resume...";
    jobStatus.textContent = "Analyzing your resume. Please wait...";

    try {
        // Step 1: Analyze resume
        const formData = new FormData();
        formData.append("file", file);

        const resumeResponse = await fetch(
            `${API_BASE}/api/resume/analyze`,
            {
                method: "POST",
                headers: getAuthHeaders(),
                body: formData
            }
        );

        if (handleAuthError(resumeResponse)) return;

        const resumeData = await resumeResponse.json();

        if (!resumeResponse.ok) {
            throw new Error(
                resumeData.detail || "Resume analysis failed."
            );
        }

        const candidateSkills = resumeData.technical_skills || [];

        if (!candidateSkills.length) {
            throw new Error(
                "No technical skills were found in your resume. Please upload a resume containing your skills."
            );
        }

        // Step 2: Find matching jobs
        jobStatus.textContent = "Finding jobs based on your skills...";
        findJobsButton.textContent = "Finding Jobs...";

        const jobResponse = await fetch(
            `${API_BASE}/api/jobs/match`,
            {
                method: "POST",
                headers: {
                    ...getAuthHeaders(),
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    candidate_skills: candidateSkills
                })
            }
        );

        if (handleAuthError(jobResponse)) return;

        const jobData = await jobResponse.json();

        if (!jobResponse.ok) {
            throw new Error(
                jobData.detail || "Job matching failed."
            );
        }

        // Step 3: Display results
        displayJobs(jobData);

        jobStatus.textContent = "Job matching completed successfully!";

    } catch (error) {
        jobStatus.textContent = error.message;
        jobCount.textContent = "Unable to load job matches.";
    } finally {
        findJobsButton.disabled = false;
        findJobsButton.textContent = "Find Matching Jobs";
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
