document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message and reset activity select
      activitiesList.innerHTML = "";
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - (details.participants ? details.participants.length : 0);

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;

        // Participants section
        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";

        const participantsTitle = document.createElement("h5");
        participantsTitle.textContent = "Participants";
        participantsSection.appendChild(participantsTitle);

        const participantsList = document.createElement("ul");
        participantsList.className = "participants-list";

        if (details.participants && details.participants.length > 0) {
          details.participants.forEach((p) => {
            const li = document.createElement("li");
            li.className = "participant-item";

            // Determine participant display text and email identifier
            let displayText = "";
            let email = null;
            if (typeof p === "string") {
              displayText = p;
              email = p;
            } else if (p.name) {
              displayText = p.name;
              email = p.email || null;
            } else if (p.email) {
              displayText = p.email;
              email = p.email;
            } else {
              displayText = String(p);
            }

            const span = document.createElement("span");
            span.textContent = displayText;
            span.className = "participant-label";

            li.appendChild(span);

            // Create delete button only when we have an email to identify participant
            if (email) {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = "participant-delete-btn";
              btn.title = `Unregister ${email}`;

              // Simple X icon (accessible)
              btn.innerHTML = ` <svg class="participant-delete-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7A1 1 0 0 0 5.7 7.11L10.59 12l-4.89 4.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.89a1 1 0 0 0 1.41-1.41L13.41 12l4.89-4.89a1 1 0 0 0 0-1.4z"></path></svg>`;

              // Click handler: call unregister endpoint and remove from UI on success
              btn.addEventListener("click", async () => {
                try {
                  // Optimistic UI: remove the LI immediately
                  const removedNode = li.remove();

                  const res = await fetch(
                    `/activities/${encodeURIComponent(name)}/participants?email=${encodeURIComponent(email)}`,
                    { method: "DELETE" }
                  );

                  if (!res.ok) {
                    // Re-fetch activities to restore state if deletion failed
                    await fetchActivities();
                    const err = await res.json().catch(() => ({}));
                    console.error("Failed to unregister:", err);
                    alert(err.detail || "Failed to unregister participant");
                  } else {
                    // On success, refresh activities to update counts and lists
                    await fetchActivities();
                  }
                } catch (error) {
                  console.error("Error unregistering participant:", error);
                  // on error re-fetch activities to restore UI
                  await fetchActivities();
                }
              });

              li.appendChild(btn);
            }

            participantsList.appendChild(li);
          });
        } else {
          const li = document.createElement("li");
          li.className = "participant-item empty";
          li.textContent = "No participants yet";
          participantsList.appendChild(li);
        }

        participantsSection.appendChild(participantsList);
        activityCard.appendChild(participantsSection);

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        // Refresh activities so UI shows the newly registered participant
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
