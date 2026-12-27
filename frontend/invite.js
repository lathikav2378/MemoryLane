
const API_URL = "https://memorylane-production-9e2a2c56.up.railway.app";

async function checkLogin() {
    try {
        const response = await fetch(API_URL + "/api/auth/me", {
            credentials: "include"
        });

        if (!response.ok) {
            window.location.href = "login.html";
        }
    } catch (error) {
        alert("Unable to connect to MemoryLane server.");
    }
}

checkLogin();

document.getElementById("inviteForm").addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const result = document.getElementById("result");

    result.innerHTML = "Generating invitation...";

    try {
        const response = await fetch(API_URL + "/api/auth/invite", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({
                email: email
            })
        });

        const text = await response.text();

        console.log("Invitation response:", text);

        let data;

        try {
            data = JSON.parse(text);
        } catch {
            data = text;
        }

        if (response.ok) {

            const code = typeof data === "object"
                ? data.inviteCode
                : null;

            if (!code) {
                result.textContent = "Invitation was created, but no invitation code was returned. Check the backend response.";
                return;
            }

            result.innerHTML = `
                <h3>Invitation Created Successfully! ❤️</h3>
                <p>Share this invitation code with your family member:</p>
                <h2 id="inviteCode"></h2>
                <button type="button" id="copyButton">Copy Invitation Code</button>
                <button type="button" id="shareButton">Share Invitation</button>
            `;

            document.getElementById("inviteCode").textContent = code;

            document.getElementById("copyButton").addEventListener("click", async function() {
                try {
                    await navigator.clipboard.writeText(code);
                    alert("Invitation code copied successfully!");
                } catch (error) {
                    alert("Unable to copy. Please copy the code manually.");
                }
            });

            document.getElementById("shareButton").addEventListener("click", async function() {
                const message =
                    "Join our family on MemoryLane! ❤️\n" +
                    "Invitation code: " + code + "\n" +
                    "Registration: " +
                    window.location.origin +
                    "/memorylane-backend/frontend/register.html";

                if (navigator.share) {
                    try {
                        await navigator.share({
                            title: "MemoryLane Invitation",
                            text: message
                        });
                    } catch (error) {
                        if (error.name !== "AbortError") {
                            alert("Unable to share invitation.");
                        }
                    }
                } else {
                    alert("Sharing is not supported in this browser. Please copy the code manually.");
                }
            });

        } else {
            result.textContent = "Error: " + text;
        }

    } catch (error) {
        result.textContent = "Server connection failed: " + error.message;
    }
});
