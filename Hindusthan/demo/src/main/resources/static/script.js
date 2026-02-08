document.addEventListener("DOMContentLoaded", () => {
    setCurrentDate();
    startCamera();
});

// AUTO DATE
function setCurrentDate() {
    const today = new Date();
    document.getElementById("currentDate").value =
        today.toLocaleDateString("en-IN", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
}

// CAMERA
const video = document.getElementById("video");
const photoCanvas = document.getElementById("photoCanvas");
const photoCtx = photoCanvas.getContext("2d");

function startCamera() {
    navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => video.srcObject = stream)
        .catch(() => alert("Camera permission denied or not available."));
}

function capturePhoto() {
    photoCtx.drawImage(video, 0, 0, photoCanvas.width, photoCanvas.height);
}

// SIGNATURE DRAW
const signCanvas = document.getElementById("signature");
const signCtx = signCanvas.getContext("2d");
let drawing = false;

signCanvas.addEventListener("mousedown", () => drawing = true);
signCanvas.addEventListener("mouseup", () => {
    drawing = false;
    signCtx.beginPath();
});
signCanvas.addEventListener("mousemove", drawSignature);

function drawSignature(e) {
    if (!drawing) return;
    signCtx.lineWidth = 2;
    signCtx.lineCap = "round";
    signCtx.strokeStyle = "#000";
    signCtx.lineTo(e.offsetX, e.offsetY);
    signCtx.stroke();
    signCtx.beginPath();
    signCtx.moveTo(e.offsetX, e.offsetY);
}

// CLEAR SIGNATURE (FIXED)
function clearSignature() {
    if (signCtx) {
        signCtx.clearRect(0, 0, signCanvas.width, signCanvas.height);
        signCtx.beginPath(); // Reset the drawing path
        drawing = false; // Reset drawing state
    }
}

// SUBMIT ATTENDANCE (Now refreshes the entire page after submit, removed date append as backend sets time)
function addAttendance() {
    const roll = document.getElementById("rollNumber").value.trim();
    const name = document.getElementById("studentName").value.trim();
    const namePattern = /^[A-Za-z\s\-]+$/; // Only alphabets, spaces, hyphens

    if (!roll || !name) {
        alert("Please fill all details.");
        return;
    }
    if (!namePattern.test(name)) {
        alert("Student name must contain only letters, spaces, and hyphens.");
        return;
    }

    const formData = new FormData();
    formData.append("rollNumber", roll);
    formData.append("studentName", name);
    formData.append("status", document.getElementById("status").value);
    // Removed date append, as backend sets time automatically
    formData.append("faceImage", photoCanvas.toDataURL("image/png"));
    formData.append("signature", signCanvas.toDataURL("image/png"));

    fetch("http://localhost:8080/api/attendance", {
        method: "POST",
        body: formData
    })
    .then(res => res.json())
    .then(() => {
        alert("Attendance Saved ✅");
        location.reload(); // Refresh the entire page to reset everything and show a fresh form
    })
    .catch(() => alert("Error saving attendance. Please try again."));
}

// VIEW ATTENDANCE (Password protected)
function viewAttendance() {
    const password = prompt("Enter password to view attendance:");
    if (password === "1234") {
        document.getElementById("mainPage").style.display = "none";
        document.getElementById("attendancePage").style.display = "block";
        loadAttendance(); // Load the list only when viewing
    } else {
        alert("Incorrect password!");
    }
}

// BACK TO MAIN PAGE
function backToMain() {
    document.getElementById("attendancePage").style.display = "none";
    document.getElementById("mainPage").style.display = "block";
}

// LOAD ATTENDANCE LIST (Merged present and absent by date in separate boxes, with date filter, adjusted for backend time format)
function loadAttendance() {
    fetch("http://localhost:8080/api/attendance")
    .then(res => res.json())
    .then(data => {
        const container = document.getElementById("attendanceContainer");
        container.innerHTML = ""; // Clear previous content

        const filterDate = document.getElementById("filterDate").value;
        let filteredData = data;

        // If a date is selected, convert to dd-MM-yyyy and filter
        if (filterDate) {
            const [year, month, day] = filterDate.split('-');
            const filterDateFormatted = `${day}-${month}-${year}`; // e.g., "01-01-2023"
            filteredData = data.filter(a => {
                const dateFromTime = a.time.split(' ')[0]; // Extract date part from "dd-MM-yyyy HH:mm:ss"
                return dateFromTime === filterDateFormatted;
            });
        }

        // Group filtered data by date (extracted from time)
        const groupedByDate = {};
        filteredData.forEach(a => {
            const date = a.time.split(' ')[0]; // "dd-MM-yyyy"
            if (!groupedByDate[date]) {
                groupedByDate[date] = [];
            }
            groupedByDate[date].push(a);
        });

        // Get current date in dd-MM-yyyy format
        const today = new Date().toLocaleDateString("en-GB").replace(/\//g, '-'); // e.g., "01-01-2023"

        // Sort dates: current date first, then others in descending order
        const sortedDates = Object.keys(groupedByDate).sort((a, b) => {
            if (a === today) return -1;
            if (b === today) return 1;
            return new Date(b.split('-').reverse().join('-')) - new Date(a.split('-').reverse().join('-')); // Convert to YYYY-MM-DD for comparison
        });

        // Generate HTML for each date (separate box)
        sortedDates.forEach(date => {
            const dateSection = document.createElement("div");
            dateSection.className = "date-section";

            const dateHeader = document.createElement("div");
            dateHeader.className = "date-header";
            dateHeader.textContent = `📅 ${date}`;
            dateSection.appendChild(dateHeader);

            // Merged list (present and absent combined, sorted by time)
            const studentsHeader = document.createElement("div");
            studentsHeader.className = "sub-header";
            studentsHeader.textContent = "👥 Students";
            dateSection.appendChild(studentsHeader);

            const studentsList = document.createElement("ul");
            if (groupedByDate[date].length > 0) {
                // Sort by time (full time string)
                groupedByDate[date].sort((a, b) => a.time.localeCompare(b.time));
                groupedByDate[date].forEach(a => {
                    const li = document.createElement("li");
                    li.className = a.status === "Present" ? "present" : "absent";
                    li.textContent = `${a.rollNumber} | ${a.studentName} | ${a.time.split(' ')[1]} | ${a.status}`; // Show time part only
                    studentsList.appendChild(li);
                });
            } else {
                const li = document.createElement("li");
                li.className = "no-records";
                li.textContent = "No records";
                studentsList.appendChild(li);
            }
            dateSection.appendChild(studentsList);

            container.appendChild(dateSection);
        });

        // If no data after filtering, show a message
        if (sortedDates.length === 0) {
            container.innerHTML = "<p>No attendance records found for the selected date.</p>";
        }
    })
    .catch(() => alert("Error loading attendance data."));
}