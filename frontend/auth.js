
const API_BASE = "https://careerpilot-ioxt.onrender.com";

// Registration
const registerForm = document.getElementById("register-form");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const button = document.getElementById("register-button");
        const message = document.getElementById("register-message");

        const fullName = document.getElementById("full-name").value.trim();
        const email = document.getElementById("register-email").value.trim();
        const password = document.getElementById("register-password").value;

        button.disabled = true;
        button.textContent = "Creating Account...";
        message.textContent = "";

        try {
            const response = await fetch(`${API_BASE}/api/auth/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    full_name: fullName,
                    email: email,
                    password: password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Registration failed.");
            }

            message.textContent = "Account created successfully! Redirecting to login...";
            message.style.color = "green";

            registerForm.reset();

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1500);

        } catch (error) {
            message.textContent = error.message;
            message.style.color = "red";
        } finally {
            button.disabled = false;
            button.textContent = "Create Account";
        }
    });
}


// Login
const loginForm = document.getElementById("login-form");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const button = document.getElementById("login-button");
        const message = document.getElementById("login-message");

        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;

        button.disabled = true;
        button.textContent = "Logging in...";
        message.textContent = "";

        try {
            const response = await fetch(`${API_BASE}/api/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Login failed.");
            }

            // Keep the token for this browser session.
            sessionStorage.setItem("careerpilot_token", data.access_token);
            sessionStorage.setItem(
                "careerpilot_user",
                JSON.stringify(data.user)
            );

            message.textContent = "Login successful! Redirecting...";
            message.style.color = "green";

            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 1000);

        } catch (error) {
            message.textContent = error.message;
            message.style.color = "red";
        } finally {
            button.disabled = false;
            button.textContent = "Login";
        }
    });
}
