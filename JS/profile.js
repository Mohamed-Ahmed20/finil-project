

const side = document.getElementById("side");
        const scrim = document.getElementById("scrim");
        const burger = document.getElementById("burger");
        const closeSide = document.getElementById("side-close");

        burger.addEventListener("click", () => {
            side.classList.add("open");
            scrim.classList.add("show");
            burger.setAttribute("aria-expanded", "true");
        });

        function closeSidebar() {
            side.classList.remove("open");
            scrim.classList.remove("show");
            burger.setAttribute("aria-expanded", "false");
        }

        closeSide.addEventListener("click", closeSidebar);
        scrim.addEventListener("click", closeSidebar);

        document.getElementById("logoutBtn").addEventListener("click", () => {
            localStorage.removeItem("token");
        });

const userName = document.getElementById("userName");
const userEmail = document.getElementById("userEmail");



// Log Out
logoutBtn.addEventListener("click", function () {

   
        localStorage.removeItem("token");
        window.location.href = "../HTML/auth.html#login";
    
});
const user = {
    name: "mohamed ahmed",
    email: "mohamed@example.com"
};

const statistics = {
    totalVideos: 24,
    realVideos: 15,
    fakeVideos: 9,
    avgConfidence: 91
};

// Calculate percentages

const realPercentage = Math.round(
    statistics.realVideos / statistics.totalVideos * 100
);

const fakePercentage = 100 - realPercentage;

// Display Statistics



document.getElementById("videosAnalyzed").innerText =
    statistics.totalVideos;

document.getElementById("realVideos").innerText =
    statistics.realVideos;

document.getElementById("fakeVideos").innerText =
    statistics.fakeVideos;

document.getElementById("avgConfidence").innerText =
    statistics.avgConfidence + "%";



// Save Changes

document.getElementById("profileForm").addEventListener("submit", function(e) {

    e.preventDefault();

    const name = document.getElementById("fullName").value;
    const email = document.getElementById("email").value;

    const password = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    const message = document.getElementById("message");

    if (password !== confirmPassword) {
        message.innerText = "Passwords do not match!";
        message.style.color = "red";
        return;
    }

    user.name = name;
    user.email = email;

    message.innerText = "Changes saved successfully!";
    message.style.color = "green";

});

//button DELETE
const deleteBtn = document.getElementById("deleteBtn");

deleteBtn.addEventListener("click", function () {

    const confirmDelete = confirm(
        "Warning! Are you sure you want to permanently delete your account?"
    );

    if (confirmDelete) {
        window.location.href = "../HTML/auth.html";
    }

});