
// ===================================
// AUTHENTICATION HELPER
// ===================================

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

const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatMessages = document.getElementById("chatMessages");
const sendButton = document.getElementById("sendButton");

let latestSkillGapData = null;

const API_URL = "https://careerpilot-ioxt.onrender.com/api/ai/chat";


function addMessage(message, sender) {
    const messageElement = document.createElement("div");

    messageElement.classList.add("message");

    if (sender === "user") {
        messageElement.classList.add("user-message");
    } else {
        messageElement.classList.add("ai-message");
    }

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
            headers: getAuthHeaders({
    "Content-Type": "application/json"
}),
            body: JSON.stringify({
                message: message
            })
        });
        handleAuthError(response);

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

const RESUME_API_URL = "https://careerpilot-ioxt.onrender.com/api/resume/analyze";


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

    if (!file) {
        resumeStatus.textContent = "Please select a PDF resume first.";
        return;
    }

    if (file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")) {
        resumeStatus.textContent = "Please select a PDF file.";
        return;
    }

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
    headers: getAuthHeaders(),
    body: formData
});

handleAuthError(response);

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


// ===================================
// SKILL GAP ANALYSIS - FRONTEND
// ===================================

const skillResumeFile = document.getElementById("skillResumeFile");
const targetRole = document.getElementById("targetRole");
const analyzeSkillsButton = document.getElementById("analyzeSkillsButton");
const skillStatus = document.getElementById("skillStatus");
const skillResults = document.getElementById("skillResults");

const SKILL_API_URL = "https://careerpilot-ioxt.onrender.com/api/skills/analyze-resume";


function createSkillCard(title, items) {
    const card = document.createElement("div");
    card.className = "skill-result-card";

    const heading = document.createElement("h3");
    heading.textContent = title;
    card.appendChild(heading);

    const list = document.createElement("ul");

    if (items && items.length > 0) {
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


function displaySkillResults(data) {
    latestSkillGapData = data;
    skillResults.replaceChildren();

    // Candidate Summary
    const summaryCard = document.createElement("div");
    summaryCard.className = "skill-result-card";

    const summaryHeading = document.createElement("h3");
    summaryHeading.textContent = "Candidate Summary";

    const summaryText = document.createElement("p");
    summaryText.textContent =
        data.candidate_summary || "No summary available.";

    summaryCard.append(summaryHeading, summaryText);
    skillResults.appendChild(summaryCard);

    // Match Percentage
    const percentageCard = document.createElement("div");
    percentageCard.className = "skill-result-card";

    const percentageHeading = document.createElement("h3");
    percentageHeading.textContent =
        `Skill Match: ${data.match_percentage}%`;

    const progress = document.createElement("div");
    progress.className = "skill-progress";

    const progressFill = document.createElement("div");
    progressFill.className = "skill-progress-fill";

    progressFill.style.width =
        `${Math.max(0, Math.min(100, data.match_percentage))}%`;

    progress.appendChild(progressFill);

    percentageCard.append(percentageHeading, progress);
    skillResults.appendChild(percentageCard);

    // Matched Skills
    skillResults.appendChild(
        createSkillCard("Matched Skills", data.matched_skills)
    );

    // Missing Skills
    skillResults.appendChild(
        createSkillCard("Skills to Improve", data.missing_skills)
    );
}


analyzeSkillsButton.addEventListener("click", async function () {

    const file = skillResumeFile.files[0];

    if (!file) {
        skillStatus.textContent = "Please upload your PDF resume.";
        return;
    }

    if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
    ) {
        skillStatus.textContent = "Please select a valid PDF file.";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        skillStatus.textContent = "File size must not exceed 10 MB.";
        return;
    }

    const selectedRole = targetRole.value;

    const formData = new FormData();
    formData.append("file", file);

    analyzeSkillsButton.disabled = true;
    analyzeSkillsButton.textContent = "Analyzing...";
    skillStatus.textContent =
        "CareerPilot is comparing your skills with the selected role...";

    skillResults.replaceChildren();

    try {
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
            throw new Error(data.detail || "Skill analysis failed.");
        }

        displaySkillResults(data);

        skillStatus.textContent =
            "Skill gap analysis completed successfully!";

    } catch (error) {
        console.error("Skill analysis error:", error);

        skillStatus.textContent =
            "Error: " + error.message;

    } finally {
        analyzeSkillsButton.disabled = false;
        analyzeSkillsButton.textContent = "Analyze Skills";
    }
});


// ===================================
// LEARNING ROADMAP
// ===================================

const roadmapRole = document.getElementById("roadmapRole");
const generateRoadmapButton = document.getElementById("generateRoadmapButton");
const roadmapStatus = document.getElementById("roadmapStatus");
const roadmapResults = document.getElementById("roadmapResults");

const ROADMAP_API_URL = "https://careerpilot-ioxt.onrender.com/api/roadmap/generate";


// Display Generated Roadmap
function displayRoadmap(data) {

    roadmapResults.innerHTML = "";

    const overviewCard = document.createElement("div");
    overviewCard.className = "roadmap-overview";

    const heading = document.createElement("h2");
    heading.textContent = data.target_role + " Learning Roadmap";

    const overview = document.createElement("p");
    overview.textContent = data.overview;

    const duration = document.createElement("p");
    duration.textContent = "Estimated Duration: " + data.estimated_duration;

    overviewCard.appendChild(heading);
    overviewCard.appendChild(overview);
    overviewCard.appendChild(duration);

    roadmapResults.appendChild(overviewCard);

    data.roadmap.forEach(function (week) {

        const weekCard = document.createElement("div");
        weekCard.className = "roadmap-week-card";

        const weekTitle = document.createElement("h3");
        weekTitle.textContent = "Week " + week.week + ": " + week.title;

        const focus = document.createElement("p");
        focus.textContent = "Focus: " + week.focus;

        const topicsHeading = document.createElement("p");
        topicsHeading.textContent = "Topics to Learn:";

        const topicsList = document.createElement("ul");

        week.topics.forEach(function (topic) {
            const item = document.createElement("li");
            item.textContent = topic;
            topicsList.appendChild(item);
        });

        const task = document.createElement("p");
        task.textContent = "Practical Task: " + week.practical_task;

        weekCard.appendChild(weekTitle);
        weekCard.appendChild(focus);
        weekCard.appendChild(topicsHeading);
        weekCard.appendChild(topicsList);
        weekCard.appendChild(task);

        roadmapResults.appendChild(weekCard);

    });
}


// Generate Roadmap Button
generateRoadmapButton.addEventListener("click", async function () {

    if (!latestSkillGapData) {
        roadmapStatus.textContent =
            "Please complete Skill Analysis first.";
        return;
    }

    const selectedRole = roadmapRole.value;

    if (selectedRole !== latestSkillGapData.target_role) {
        roadmapStatus.textContent =
            "Please select the same role used in Skill Analysis.";
        return;
    }

    const payload = {
        target_role: latestSkillGapData.target_role,
        missing_skills: latestSkillGapData.missing_skills
    };

    generateRoadmapButton.disabled = true;
    generateRoadmapButton.textContent = "Generating...";
    roadmapStatus.textContent = "CareerPilot is creating your learning plan...";
    roadmapResults.innerHTML = "";

    try {

        const response = await fetch(ROADMAP_API_URL, {
            method: "POST",
            headers: getAuthHeaders({
    "Content-Type": "application/json"
}),
            body: JSON.stringify(payload)
        });
        handleAuthError(response);

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Roadmap generation failed.");
        }

        displayRoadmap(data);

        roadmapStatus.textContent = "Your learning roadmap is ready!";

    } catch (error) {

        roadmapStatus.textContent = "Error: " + error.message;
        console.error("Roadmap error:", error);

    } finally {

        generateRoadmapButton.disabled = false;
        generateRoadmapButton.textContent = "Generate Learning Roadmap";

    }

});


// ===================================
// JOB MATCHING FUNCTIONALITY
// ===================================

const jobResumeFile = document.getElementById("jobResumeFile");
const findJobsButton = document.getElementById("findJobsButton");
const jobsStatus = document.getElementById("jobsStatus");
const jobResults = document.getElementById("jobResults");

const JOB_RESUME_API = "https://careerpilot-ioxt.onrender.com/api/resume/analyze";
const JOB_MATCH_API = "https://careerpilot-ioxt.onrender.com/api/jobs/match";


// Display Job Results
function displayJobResults(jobs) {

    jobResults.innerHTML = "";

    if (!jobs || jobs.length === 0) {
        jobsStatus.textContent = "No matching jobs found.";
        return;
    }

    jobs.forEach(function (job) {

        const card = document.createElement("div");
        card.className = "job-result-card";

        const title = document.createElement("h3");
        title.textContent = job.title;

        const company = document.createElement("p");
        company.textContent = "Company: " + job.company;

        const location = document.createElement("p");
        location.textContent =
            "Location: " + job.location + " | " + job.job_type;

        const description = document.createElement("p");
        description.textContent = job.description;

        const score = document.createElement("h2");
        score.textContent = job.match_percentage + "% Match";

        const progress = document.createElement("div");
        progress.className = "job-match-progress";

        const progressFill = document.createElement("div");
        progressFill.className = "job-match-progress-fill";
        progressFill.style.width = job.match_percentage + "%";

        progress.appendChild(progressFill);

        const matchedHeading = document.createElement("h4");
        matchedHeading.textContent = "Matched Skills";

        const matchedList = document.createElement("ul");

        job.matched_skills.forEach(function (skill) {
            const item = document.createElement("li");
            item.textContent = skill;
            matchedList.appendChild(item);
        });

        const missingHeading = document.createElement("h4");
        missingHeading.textContent = "Skills to Improve";

        const missingList = document.createElement("ul");

        job.missing_skills.forEach(function (skill) {
            const item = document.createElement("li");
            item.textContent = skill;
            missingList.appendChild(item);
        });

        card.appendChild(title);
        card.appendChild(company);
        card.appendChild(location);
        card.appendChild(description);
        card.appendChild(score);
        card.appendChild(progress);
        card.appendChild(matchedHeading);
        card.appendChild(matchedList);
        card.appendChild(missingHeading);
        card.appendChild(missingList);

        jobResults.appendChild(card);

    });
}


// Find Matching Jobs
findJobsButton.addEventListener("click", async function () {

    const file = jobResumeFile.files[0];

    if (!file) {
        jobsStatus.textContent = "Please upload your PDF resume.";
        return;
    }

    if (!file.name.toLowerCase().endsWith(".pdf") ||
        file.type !== "application/pdf") {
        jobsStatus.textContent = "Please select a valid PDF file.";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        jobsStatus.textContent = "File size must not exceed 10 MB.";
        return;
    }

    findJobsButton.disabled = true;
    findJobsButton.textContent = "Analyzing Resume...";
    jobsStatus.textContent = "Extracting your skills...";
    jobResults.innerHTML = "";

    try {

        // Step 1: Analyze Resume
        const formData = new FormData();
        formData.append("file", file);

        const resumeResponse = await fetch(JOB_RESUME_API, {
            method: "POST",
            headers: getAuthHeaders(),
            body: formData
        });
        handleAuthError(resumeResponse);

        const resumeData = await resumeResponse.json();

        if (!resumeResponse.ok) {
            throw new Error(
                resumeData.detail || "Resume analysis failed."
            );
        }

        const candidateSkills = resumeData.technical_skills;

        if (!Array.isArray(candidateSkills) ||
            candidateSkills.length === 0) {
            throw new Error("No technical skills were found in your resume.");
        }

        // Step 2: Find Matching Jobs
        jobsStatus.textContent = "Finding suitable jobs...";

        const jobResponse = await fetch(JOB_MATCH_API, {
            method: "POST",
            headers: getAuthHeaders({
    "Content-Type": "application/json"
}),
            body: JSON.stringify({
                candidate_skills: candidateSkills
            })
        });
        handleAuthError(jobResponse);

        const jobData = await jobResponse.json();

        if (!jobResponse.ok) {
            throw new Error(
                jobData.detail || "Job matching failed."
            );
        }

        // Step 3: Display Results
        displayJobResults(jobData.jobs);

        jobsStatus.textContent =
            "Found " + jobData.total_jobs +
            " matching opportunities!";

    } catch (error) {

        jobsStatus.textContent = "Error: " + error.message;

        console.error("Job Matching Error:", error);

    } finally {

        findJobsButton.disabled = false;
        findJobsButton.textContent = "Find Matching Jobs";

    }

});


// ===================================
// AI MOCK INTERVIEW FUNCTIONALITY
// ===================================

const interviewRole = document.getElementById("interviewRole");
const interviewDifficulty = document.getElementById("interviewDifficulty");
const startInterviewButton = document.getElementById("startInterviewButton");
const submitInterviewAnswer = document.getElementById("submitInterviewAnswer");

const interviewStatus = document.getElementById("interviewStatus");
const interviewQuestionBox = document.getElementById("interviewQuestionBox");
const interviewQuestion = document.getElementById("interviewQuestion");
const interviewAnswer = document.getElementById("interviewAnswer");
const interviewFeedback = document.getElementById("interviewFeedback");

const INTERVIEW_QUESTION_API = "https://careerpilot-ioxt.onrender.com/api/interview/question";
const INTERVIEW_EVALUATE_API = "https://careerpilot-ioxt.onrender.com/api/interview/evaluate";

let currentInterviewQuestion = "";


// Generate Interview Question
startInterviewButton.addEventListener("click", async function () {

    const selectedRole = interviewRole.value;
    const selectedDifficulty = interviewDifficulty.value;

    startInterviewButton.disabled = true;
    startInterviewButton.textContent = "Generating Question...";

    interviewStatus.textContent = "CareerPilot is preparing your interview...";
    interviewQuestionBox.style.display = "none";
    interviewFeedback.style.display = "none";

    try {
        const response = await fetch(INTERVIEW_QUESTION_API, {
            method: "POST",
           headers: getAuthHeaders({
    "Content-Type": "application/json"
}),
            body: JSON.stringify({
                target_role: selectedRole,
                difficulty: selectedDifficulty
            })
        });
        handleAuthError(response);

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Question generation failed.");
        }

        currentInterviewQuestion = data.question;

        interviewQuestion.textContent = data.question;
        interviewAnswer.value = "";

        interviewQuestionBox.style.display = "block";
        interviewStatus.textContent =
            "Question generated! Answer it below.";

    } catch (error) {
        interviewStatus.textContent = "Error: " + error.message;
        console.error("Interview question error:", error);
    } finally {
        startInterviewButton.disabled = false;
        startInterviewButton.textContent = "Start Interview";
    }
});



// Evaluate Interview Answer
submitInterviewAnswer.addEventListener("click", async function () {

    const answer = interviewAnswer.value.trim();

    if (!currentInterviewQuestion) {
        interviewStatus.textContent = "Please generate a question first.";
        return;
    }

    if (!answer) {
        interviewStatus.textContent = "Please write your answer first.";
        return;
    }

    submitInterviewAnswer.disabled = true;
    submitInterviewAnswer.textContent = "Evaluating...";

    interviewStatus.textContent = "AI is evaluating your answer...";
    interviewFeedback.style.display = "none";

    try {
        const response = await fetch(INTERVIEW_EVALUATE_API, {
            method: "POST",
            headers: getAuthHeaders({
                "Content-Type": "application/json"
            }),
            body: JSON.stringify({
                target_role: interviewRole.value,
                difficulty: interviewDifficulty.value,
                question: currentInterviewQuestion,
                answer: answer
            })
        });

        handleAuthError(response);

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Answer evaluation failed.");
        }

        displayInterviewFeedback(data);

        interviewStatus.textContent = "Your interview feedback is ready!";

    } catch (error) {
        interviewStatus.textContent = "Error: " + error.message;
        console.error("Interview evaluation error:", error);

    } finally {
        submitInterviewAnswer.disabled = false;
        submitInterviewAnswer.textContent = "Submit Answer";
    }
});



// Display AI Feedback
function displayInterviewFeedback(data) {

    interviewFeedback.innerHTML = "";

    const scoreHeading = document.createElement("h2");
    scoreHeading.textContent = "Your Score: " + data.score + "/10";

    const feedbackHeading = document.createElement("h3");
    feedbackHeading.textContent = "Overall Feedback";

    const feedbackText = document.createElement("p");
    feedbackText.textContent = data.feedback;

    const strengthsHeading = document.createElement("h3");
    strengthsHeading.textContent = "Your Strengths";

    const strengthsList = document.createElement("ul");

    data.strengths.forEach(function (strength) {
        const item = document.createElement("li");
        item.textContent = strength;
        strengthsList.appendChild(item);
    });

    const improvementsHeading = document.createElement("h3");
    improvementsHeading.textContent = "Areas to Improve";

    const improvementsList = document.createElement("ul");

    data.improvements.forEach(function (improvement) {
        const item = document.createElement("li");
        item.textContent = improvement;
        improvementsList.appendChild(item);
    });

    const suggestedHeading = document.createElement("h3");
    suggestedHeading.textContent = "Suggested Better Answer";

    const suggestedAnswer = document.createElement("p");
    suggestedAnswer.textContent = data.suggested_answer;

    interviewFeedback.appendChild(scoreHeading);
    interviewFeedback.appendChild(feedbackHeading);
    interviewFeedback.appendChild(feedbackText);
    interviewFeedback.appendChild(strengthsHeading);
    interviewFeedback.appendChild(strengthsList);
    interviewFeedback.appendChild(improvementsHeading);
    interviewFeedback.appendChild(improvementsList);
    interviewFeedback.appendChild(suggestedHeading);
    interviewFeedback.appendChild(suggestedAnswer);

    interviewFeedback.style.display = "block";
}
