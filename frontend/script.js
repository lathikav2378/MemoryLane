
const API_URL = "https://memorylane-production-9e2a2c56.up.railway.app";

let allMemories = [];
let activeCategory = "All";
let searchText = "";
let totalPhotoCount = 0;
// Send all API requests with the login session.
async function apiFetch(url, options = {}) {
    return window.fetch(url, {
        ...options,
        credentials: "include"
    });
}

// Display a message.
function showMessage() {
    alert("Our family memories journey begins here! ❤️");
}

// Check whether the user is logged in.
async function checkLogin() {
    try {
        const response = await apiFetch(`${API_URL}/api/auth/me`);

        if (!response.ok) {
            window.location.href = "login.html";
            return false;
        }

        const member = await response.json();

        document.getElementById("welcomeMember").textContent =
            "Welcome, " + member.name + " ❤️";

        const inviteLink = document.getElementById("adminInviteLink");

        if (inviteLink) {
            inviteLink.style.display =
                member.role === "ADMIN" ? "inline-block" : "none";
        }

        return true;

    } catch (error) {
        console.error(error);
        window.location.href = "login.html";
        return false;
    }
}

// Load all memories.
async function loadMemories() {
    const container = document.querySelector(
        ".memories .memory-grid, .memories .empty-state"
    );

    if (!container) return;

    try {
        const response = await apiFetch(`${API_URL}/api/memories`);

        if (!response.ok) {
            throw new Error("Could not load memories");
        }

        allMemories = await response.json();
        loadFamilyTimeline();
await loadFamilyGallery();

totalPhotoCount = 0;

updateDashboard();
displayLatestMemories();

        container.innerHTML = "";
        container.className = "memory-grid";

        if (allMemories.length === 0) {
            container.className = "empty-state";
            container.textContent = "No family memories added yet.";
            return;
        }

        for (const memory of allMemories) {
            const card = document.createElement("div");
            card.className = "memory-card";
            card.dataset.category = memory.category;

            card.addEventListener("click", function () {
                showMemoryDetails(memory);
            });

            const title = document.createElement("h3");
            title.textContent = memory.title;

            const description = document.createElement("p");
            description.textContent = memory.description;

            const category = document.createElement("p");
            category.textContent = "Category: " + memory.category;

            const date = document.createElement("p");
            date.textContent = "Date: " + memory.memoryDate;

            card.appendChild(title);
            card.appendChild(description);
            card.appendChild(category);
            card.appendChild(date);

            const editButton = document.createElement("button");
            editButton.textContent = "Edit Memory ✏️";
            editButton.className = "edit-button";

            editButton.addEventListener("click", function (event) {
                event.stopPropagation();
                editMemory(memory);
            });

            card.appendChild(editButton);

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete Memory 🗑️";
            deleteButton.className = "delete-button";

            deleteButton.addEventListener("click", function (event) {
                event.stopPropagation();
                deleteMemory(memory);
            });

            card.appendChild(deleteButton);

            const photoContainer = document.createElement("div");
            photoContainer.className = "photo-container";

            try {
                const photoResponse = await apiFetch(
                    `${API_URL}/api/photos/memory/${memory.id}`
                );

                if (photoResponse.ok) {
                    const photos = await photoResponse.json();
                    totalPhotoCount += photos.length;
updateDashboard();
                    for (const photo of photos) {
                        const image = document.createElement("img");

                        image.crossOrigin = "use-credentials";
                        image.src = `${API_URL}/api/photos/view/${photo.id}`;
                        image.alt = memory.title;
                        image.className = "memory-photo";

                        photoContainer.appendChild(image);
                    }
                }
            } catch (error) {
                console.error("Unable to load memory photos:", error);
            }

            card.appendChild(photoContainer);
            container.appendChild(card);
        }

        applyFilters();

    } catch (error) {
        container.textContent =
            "Unable to load memories. Please check whether the backend is running.";

        console.error(error);
    }
}

// Load memories into the photo upload dropdown.
async function loadMemoriesForUpload() {
    const dropdown = document.getElementById("photoMemoryId");

    if (!dropdown) return;

    try {
        const response = await apiFetch(`${API_URL}/api/memories`);

        if (!response.ok) {
            throw new Error("Unable to load memories");
        }

        const memories = await response.json();

        dropdown.innerHTML = '<option value="">Choose a memory</option>';

        memories.forEach(function (memory) {
            const option = document.createElement("option");

            option.value = memory.id;
            option.textContent = memory.title;

            dropdown.appendChild(option);
        });

    } catch (error) {
        console.error(error);
        dropdown.innerHTML =
            '<option value="">Unable to load memories</option>';
    }
}

// Add a new memory.
const memoryForm = document.getElementById("memoryForm");

if (memoryForm) {
    memoryForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const memory = {
            title: document.getElementById("title").value.trim(),
            description: document.getElementById("description").value.trim(),
            category: document.getElementById("category").value,
            memoryDate: document.getElementById("memoryDate").value
        };

        const message = document.getElementById("formMessage");

        try {
            const response = await apiFetch(`${API_URL}/api/memories`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(memory)
            });

            if (!response.ok) {
                throw new Error("Unable to save memory");
            }

            message.textContent = "Memory saved successfully! ❤️";
            message.style.color = "green";

            memoryForm.reset();

            await loadMemories();
            await loadMemoriesForUpload();

        } catch (error) {
            message.textContent = "Something went wrong. Please try again.";
            message.style.color = "red";

            console.error(error);
        }
    });
}

// Upload a photo.
const photoForm = document.getElementById("photoForm");

if (photoForm) {
    photoForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const memoryId = document.getElementById("photoMemoryId").value;
        const photoFile = document.getElementById("photoFile").files[0];
        const message = document.getElementById("photoMessage");

        if (!memoryId || !photoFile) {
            message.textContent = "Please select a memory and a photo.";
            message.style.color = "red";
            return;
        }

        const formData = new FormData();
        formData.append("file", photoFile);

        try {
            const response = await apiFetch(
                `${API_URL}/api/photos/upload/${memoryId}`,
                {
                    method: "POST",
                    body: formData
                }
            );

            if (!response.ok) {
                throw new Error("Photo upload failed");
            }

            message.textContent =
                "Family photo uploaded successfully! ❤️";
            message.style.color = "green";

            photoForm.reset();

            await loadMemories();

        } catch (error) {
            message.textContent =
                "Unable to upload photo. Please try again.";
            message.style.color = "red";

            console.error(error);
        }
    });
}

// Display memory details.

// Display a beautiful scrapbook-style memory.
async function showMemoryDetails(memory) {

    const modal = document.getElementById("memoryModal");

    const title = document.getElementById("detailTitle");
    const description = document.getElementById("detailDescription");
    const category = document.getElementById("detailCategory");
    const date = document.getElementById("detailDate");
    const photoContainer = document.getElementById("detailPhotos");

    if (!modal || !photoContainer) return;

    title.textContent = memory.title;

    description.textContent = memory.description;

    category.textContent = "♡ " + memory.category;

    date.textContent = "📅 " + memory.memoryDate;

    photoContainer.innerHTML = `
        <p class="photo-loading">Gathering your precious moments...</p>
    `;

    modal.style.display = "flex";
    document.body.style.overflow = "hidden";

    try {

        const response = await apiFetch(
            `${API_URL}/api/photos/memory/${memory.id}`
        );

        if (!response.ok) {
            throw new Error("Unable to load memory photographs");
        }

        const photos = await response.json();

        photoContainer.innerHTML = "";

        if (photos.length === 0) {

            photoContainer.innerHTML = `
                <div class="scrapbook-no-photos">
                    <span>♡</span>
                    <h3>A beautiful story begins here</h3>
                    <p>No photographs have been added to this memory yet.</p>
                </div>
            `;

            return;
        }

        photos.forEach(function(photo, index) {

            const imageWrapper = document.createElement("div");

            imageWrapper.className = "scrapbook-photo-item";

            const image = document.createElement("img");

            image.crossOrigin = "use-credentials";

            image.src = `${API_URL}/api/photos/view/${photo.id}`;

            image.alt = memory.title + " photograph " + (index + 1);

            image.loading = "lazy";

            imageWrapper.appendChild(image);

            const number = document.createElement("span");

            number.className = "scrapbook-photo-number";

            number.textContent = "Moment " + (index + 1);

            imageWrapper.appendChild(number);

            imageWrapper.addEventListener("click", function() {

                openPhotoLightbox({
                    photoId: photo.id,
                    title: memory.title,
                    category: memory.category,
                    date: memory.memoryDate
                });

            });

            photoContainer.appendChild(imageWrapper);

        });

    } catch (error) {

        photoContainer.innerHTML = `
            <p class="photo-error">
                Unable to load photographs. Please try again.
            </p>
        `;

        console.error(error);

    }
}

// Close the scrapbook memory modal.

function closeMemoryDetails() {

    const modal = document.getElementById("memoryModal");

    if (modal) {
        modal.style.display = "none";
    }

    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";

}


// Filter memories by category.
function filterMemories(category) {
    activeCategory = category;

    const buttons = document.querySelectorAll(".filter-btn");

    buttons.forEach(function (button) {
        button.classList.remove("active");

        if (button.textContent.trim() === category) {
            button.classList.add("active");
        }
    });

    applyFilters();
}

// Search memories.
const searchInput = document.getElementById("searchMemory");

if (searchInput) {
    searchInput.addEventListener("input", function () {
        searchText = searchInput.value.toLowerCase().trim();
        applyFilters();
    });
}

// Edit a memory.
async function editMemory(memory) {
    const newTitle = prompt("Enter new memory title:", memory.title);

    if (newTitle === null || newTitle.trim() === "") return;

    const newDescription = prompt(
        "Enter new description:",
        memory.description
    );

    if (newDescription === null || newDescription.trim() === "") return;

    const newCategory = prompt(
        "Enter category (Family Trips, Birthdays, Festivals, Family Gatherings, Childhood, Special Moments):",
        memory.category
    );

    if (newCategory === null || newCategory.trim() === "") return;

    const newDate = prompt(
        "Enter memory date (YYYY-MM-DD):",
        memory.memoryDate
    );

    if (newDate === null || newDate.trim() === "") return;

    const updatedMemory = {
        title: newTitle.trim(),
        description: newDescription.trim(),
        category: newCategory.trim(),
        memoryDate: newDate.trim()
    };

    try {
        const response = await apiFetch(
            `${API_URL}/api/memories/${memory.id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(updatedMemory)
            }
        );

        if (!response.ok) {
            throw new Error("Unable to update memory");
        }

        alert("Memory updated successfully! ❤️");

        await loadMemories();
        await loadMemoriesForUpload();

    } catch (error) {
        alert("Unable to update memory. Please try again.");
        console.error(error);
    }
}

// Delete a memory.
async function deleteMemory(memory) {
    const confirmDelete = confirm(
        "Are you sure you want to delete '" +
        memory.title +
        "'? This will also delete its photos."
    );

    if (!confirmDelete) return;

    try {
        const response = await apiFetch(
            `${API_URL}/api/memories/${memory.id}`,
            {
                method: "DELETE"
            }
        );

        if (!response.ok) {
            throw new Error("Unable to delete memory");
        }

        alert("Memory deleted successfully! ❤️");

        await loadMemories();
        await loadMemoriesForUpload();

    } catch (error) {
        alert("Unable to delete memory. Please try again.");
        console.error(error);
    }
}

// Logout.
const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
        const confirmLogout = confirm(
            "Are you sure you want to log out of MemoryLane?"
        );

        if (!confirmLogout) return;

        try {
            const response = await apiFetch(
                `${API_URL}/api/auth/logout`,
                {
                    method: "POST"
                }
            );

            if (response.ok) {
                window.location.href = "login.html";
            } else {
                alert("Unable to logout. Please try again.");
            }

        } catch (error) {
            alert("Server connection failed.");
            console.error(error);
        }
    });
}

// Start the application only after confirming login.
async function initializeMemoryLane() {
    const loggedIn = await checkLogin();

    if (!loggedIn) return;

    await loadMemories();
    await loadMemoriesForUpload();
}

initializeMemoryLane();

// Update the dashboard with actual family statistics.
function updateDashboard() {

    const memoryCount = document.getElementById("totalMemories");
    const photoCount = document.getElementById("totalPhotos");
    const categoryCount = document.getElementById("totalCategories");

    if (memoryCount) {
        memoryCount.textContent = allMemories.length;
    }

    if (photoCount) {
        photoCount.textContent = totalPhotoCount;
    }

    if (categoryCount) {
        const categories = new Set(
            allMemories.map(memory => memory.category)
        );

        categoryCount.textContent = categories.size;
    }
}


// Display the three most recently added memories.
// 

// Display the three most recently added memories with photo previews.
async function displayLatestMemories() {

    const container = document.getElementById("latestMemoryGrid");

    if (!container) return;

    container.innerHTML = "";

    if (allMemories.length === 0) {
        container.innerHTML = `
            <div class="latest-empty">
                <span>♡</span>
                <h3>Your family story starts here</h3>
                <p>Add your first memory to see it here.</p>
            </div>
        `;
        return;
    }

    const latestMemories = [...allMemories]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .slice(0, 3);

    for (const memory of latestMemories) {

        const card = document.createElement("div");
        card.className = "latest-memory-card";

        // Photo preview area.
        const imageContainer = document.createElement("div");
        imageContainer.className = "latest-image-container";

        try {
            const response = await apiFetch(
                `${API_URL}/api/photos/memory/${memory.id}`
            );

            if (response.ok) {
                const photos = await response.json();

                if (photos.length > 0) {
                    const image = document.createElement("img");

                    image.crossOrigin = "use-credentials";
                    image.src = `${API_URL}/api/photos/view/${photos[0].id}`;
                    image.alt = memory.title;
                    image.className = "latest-memory-image";

                    imageContainer.appendChild(image);
                } else {
                    imageContainer.innerHTML = '<span>♡</span>';
                }
            } else {
                imageContainer.innerHTML = '<span>♡</span>';
            }

        } catch (error) {
            console.error("Unable to load preview:", error);
            imageContainer.innerHTML = '<span>♡</span>';
        }

        const content = document.createElement("div");
        content.className = "latest-memory-content";

        const category = document.createElement("span");
        category.className = "latest-category";
        category.textContent = memory.category;

        const title = document.createElement("h3");
        title.textContent = memory.title;

        const description = document.createElement("p");
        description.textContent = memory.description;

        const date = document.createElement("p");
        date.className = "latest-date";
        date.textContent = memory.memoryDate;

        content.appendChild(category);
        content.appendChild(title);
        content.appendChild(description);
        content.appendChild(date);

        card.appendChild(imageContainer);
        card.appendChild(content);

        card.addEventListener("click", function () {
            showMemoryDetails(memory);
        });

        container.appendChild(card);
    }
}


// Load all family photographs into the gallery.
async function loadFamilyGallery() {

    const gallery = document.getElementById("familyGalleryGrid");

    if (!gallery) return;

    gallery.innerHTML = "<p>Loading family photographs...</p>";

    if (allMemories.length === 0) {
        gallery.innerHTML = `
            <div class="gallery-empty">
                <span>♡</span>
                <h3>Your family gallery is waiting</h3>
                <p>Add a memory and upload a photograph to begin.</p>
            </div>
        `;
        return;
    }

    const photoItems = [];

    for (const memory of allMemories) {

        try {
            const response = await apiFetch(
                `${API_URL}/api/photos/memory/${memory.id}`
            );

            if (!response.ok) continue;

            const photos = await response.json();

            photos.forEach(function(photo) {
                photoItems.push({
                    photoId: photo.id,
                    title: memory.title,
                    category: memory.category,
                    date: memory.memoryDate
                });
            });

        } catch (error) {
            console.error("Unable to load gallery photos:", error);
        }
    }

    gallery.innerHTML = "";

    if (photoItems.length === 0) {
        gallery.innerHTML = `
            <div class="gallery-empty">
                <span>📸</span>
                <h3>No photographs yet</h3>
                <p>Upload your first family photo to see it here.</p>
            </div>
        `;
        return;
    }

    photoItems.forEach(function(item) {

        const card = document.createElement("div");
        card.className = "gallery-photo-card";

        const image = document.createElement("img");

        image.crossOrigin = "use-credentials";
        image.src = `${API_URL}/api/photos/view/${item.photoId}`;
        image.alt = item.title;
        image.loading = "lazy";

        const details = document.createElement("div");
        details.className = "gallery-photo-details";

        const title = document.createElement("h3");
        title.textContent = item.title;

        const category = document.createElement("p");
        category.textContent = item.category;

        details.appendChild(title);
        details.appendChild(category);

        card.appendChild(image);
        card.appendChild(details);

        card.addEventListener("click", function() {
            openPhotoLightbox(item);
        });

        gallery.appendChild(card);
    });
}

// Open a photograph in full-size view.
function openPhotoLightbox(item) {

    const lightbox = document.getElementById("photoLightbox");
    const image = document.getElementById("lightboxImage");
    const caption = document.getElementById("lightboxCaption");

    if (!lightbox || !image || !caption) return;

    image.src = `${API_URL}/api/photos/view/${item.photoId}`;
    image.alt = item.title;

    caption.textContent =
        item.title + " · " + item.category + " · " + item.date;

    lightbox.style.display = "flex";
}

// Close the full-size photograph viewer.

function closePhotoLightbox() {
    const lightbox = document.getElementById("photoLightbox");
    const image = document.getElementById("lightboxImage");

    if (lightbox) {
        lightbox.style.display = "none";
    }

    if (image) {
        image.src = "";
    }
}
// Close memory details modal
document.getElementById("closeMemoryModal")?.addEventListener("click", function () {
    closeMemoryDetails();
});

// Close photo lightbox
document.getElementById("closePhotoLightbox")?.addEventListener("click", function (event) {
    event.stopPropagation();
    closePhotoLightbox();
});
function closeMemoryDetails() {
    const modal = document.getElementById("memoryModal");
    const lightbox = document.getElementById("photoLightbox");
    const image = document.getElementById("lightboxImage");

    if (modal) modal.style.display = "none";
    if (lightbox) lightbox.style.display = "none";
    if (image) image.src = "";

    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
}
function closePhotoLightbox() {
    const lightbox = document.getElementById("photoLightbox");

    if (lightbox) {
        lightbox.style.display = "none";
    }

    document.getElementById("lightboxImage").src = "";
}
function loadFamilyTimeline() {

    const container = document.getElementById("familyTimelineContent");

    if (!container) return;

    container.innerHTML = "";

    if (!allMemories || allMemories.length === 0) {
        container.innerHTML = `
            <p class="timeline-empty">
                Your family story will begin with your first memory ♡
            </p>
        `;
        return;
    }

    const sortedMemories = [...allMemories].sort((a, b) => {

        function getDate(value) {
            const parts = (value || "").split("-");

            if (parts.length !== 3) return new Date(0);

            return new Date(
                Number(parts[2]),
                Number(parts[1]) - 1,
                Number(parts[0])
            );
        }

        return getDate(b.memoryDate) - getDate(a.memoryDate);
    });

    const groupedMemories = {};

    sortedMemories.forEach(memory => {

        const parts = (memory.memoryDate || "").split("-");
        const year = parts.length === 3 ? parts[2] : "Undated";

        if (!groupedMemories[year]) {
            groupedMemories[year] = [];
        }

        groupedMemories[year].push(memory);
    });

    Object.keys(groupedMemories)
        .sort((a, b) => {
            if (a === "Undated") return 1;
            if (b === "Undated") return -1;
            return Number(b) - Number(a);
        })
        .forEach(year => {

            const yearSection = document.createElement("div");
            yearSection.className = "timeline-year";

            const yearHeading = document.createElement("h3");
            yearHeading.className = "timeline-year-heading";
            yearHeading.textContent = year;

            yearSection.appendChild(yearHeading);

            groupedMemories[year].forEach(memory => {

                const card = document.createElement("div");
                card.className = "timeline-memory-card";

                const date = document.createElement("p");
                date.className = "timeline-date";
                date.textContent = memory.memoryDate || "Date not available";

                const title = document.createElement("h4");
                title.textContent = memory.title;

                const category = document.createElement("span");
                category.className = "timeline-category";
                category.textContent = memory.category;

                const description = document.createElement("p");
                description.className = "timeline-memory-description";
                description.textContent = memory.description || "";

                card.appendChild(date);
                card.appendChild(title);
                card.appendChild(category);
                card.appendChild(description);

                card.addEventListener("click", function() {
                    showMemoryDetails(memory);
                });

                yearSection.appendChild(card);

            });

            container.appendChild(yearSection);

        });
}