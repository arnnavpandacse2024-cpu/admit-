const API_BASE_URL = 'http://localhost:5000/api';

// Initialize app
document.addEventListener('DOMContentLoaded', async function() {
    await updateBookingStatus();
    await checkAdminLogin();
    generateExamFields(); // Initial setup
    if (document.getElementById('adminDashboard').classList.contains('active')) {
        await updateApplicationsList();
    }
});

// Page navigation
async function showPage(pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    // Show selected page
    document.getElementById(pageId).classList.add('active');
    
    // Page specific actions
    if (pageId === 'adminDashboard') {
        await updateApplicationsList();
        await updateBookingStatus();
    } else if (pageId === 'mainPage') {
        await updateBookingStatus();
    }
}

// Admin tab navigation
function showAdminTab(tabId) {
    // Hide all tabs
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabId).classList.add('active');
    event.target.classList.add('active');
}

// API interaction functions
async function fetchData(endpoint) {
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`);
        return await response.json();
    } catch (error) {
        console.error('Fetch error:', error);
        return null;
    }
}

async function postData(endpoint, data, method = 'POST') {
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return await response.json();
    } catch (error) {
        console.error('Post error:', error);
        return null;
    }
}

async function clearAllData() {
    if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
        await postData('/clear-all', {});
        alert('All data cleared successfully!');
        location.reload();
    }
}

// Student Form Submission
document.getElementById('studentFormData').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const bookingOpen = await fetchData('/settings/bookingOpen');
    if (bookingOpen === false) {
        showMessage('Admit card booking is currently closed. Please contact admin.', 'error');
        return;
    }
    
    const examDetails = await fetchData('/exam-details');
    if (!examDetails) {
        showMessage('No exam details available. Please contact admin to setup exams first.', 'error');
        return;
    }
    
    const formData = {
        name: document.getElementById('studentName').value,
        rollNumber: document.getElementById('rollNumber').value,
        regNumber: document.getElementById('regNumber').value,
        mobileNumber: document.getElementById('mobileNumber').value,
        email: document.getElementById('emailAddress').value
    };
    
    const result = await postData('/applications', formData);
    if (result && result._id) {
        document.getElementById('studentFormData').reset();
        showMessage('you are sumbit is complete wait for the acadamic clearence detalis ', 'success');
        setTimeout(() => showPage('mainPage'), 3000);
    } else {
        showMessage(result.message || 'Error submitting application. Registration number might already exist.', 'error');
    }
});

// Admin Login
document.getElementById('adminLoginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const username = document.getElementById('adminUser').value;
    const password = document.getElementById('adminPass').value;
    
    const result = await postData('/admin-login', { username, password });
    if (result && result.success) {
        localStorage.setItem('adminLoggedIn', 'true'); // Keep simple login state in localStorage
        showPage('adminDashboard');
    } else {
        alert('Invalid credentials!');
    }
});

function checkAdminLogin() {
    if (localStorage.getItem('adminLoggedIn') === 'true') {
        const activePage = document.querySelector('.page.active');
        if (activePage && activePage.id === 'adminLogin') {
            showPage('adminDashboard');
        }
    }
}

function logoutAdmin() {
    localStorage.removeItem('adminLoggedIn');
    showPage('mainPage');
}

// Exam Setup Form
document.getElementById('examSetupForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const examDetails = {
        uniName: document.getElementById('uniName').value,
        semester: document.getElementById('semester').value,
        centre: document.getElementById('centre').value,
        program: document.getElementById('program').value,
        exams: []
    };
    
    const numExams = parseInt(document.getElementById('numExams').value);
    for (let i = 0; i < numExams; i++) {
        examDetails.exams.push({
            subjectName: document.getElementById(`subjectName_${i}`).value,
            subjectCode: document.getElementById(`subjectCode_${i}`).value,
            date: document.getElementById(`examDate_${i}`).value,
            time: document.getElementById(`examTime_${i}`).value,
            reportingTime: document.getElementById(`reportingTime_${i}`).value
        });
    }
    
    const result = await postData('/exam-details', examDetails);
    if (result) {
        alert('Exam details saved successfully!');
        this.reset();
    }
});

// Dynamic Exam Fields Generation
function generateExamFields() {
    const numExams = parseInt(document.getElementById('numExams').value) || 0;
    const container = document.getElementById('examFields');
    container.innerHTML = '';
    
    for (let i = 0; i < numExams; i++) {
        const examField = document.createElement('div');
        examField.className = 'form-row';
        examField.innerHTML = `
            <div class="form-group">
                <label>Subject Name ${i+1} *</label>
                <input type="text" id="subjectName_${i}" required>
            </div>
            <div class="form-group">
                <label>Subject Code ${i+1} *</label>
                <input type="text" id="subjectCode_${i}" required>
            </div>
            <div class="form-group">
                <label>Exam Date ${i+1} *</label>
                <input type="date" id="examDate_${i}" required>
            </div>
            <div class="form-group">
                <label>Exam Time ${i+1} *</label>
                <input type="time" id="examTime_${i}" required>
            </div>
            <div class="form-group">
                <label>Reporting Time ${i+1} *</label>
                <input type="time" id="reportingTime_${i}" required>
            </div>
        `;
        container.appendChild(examField);
    }
}

// Update Applications List
async function updateApplicationsList() {
    const applications = await fetchData('/applications');
    const container = document.getElementById('applicationsList');
    
    if (!applications || applications.length === 0) {
        container.innerHTML = '<p>No applications found.</p>';
        return;
    }
    
    container.innerHTML = applications.map(app => `
        <div class="application-item">
            <h4>${app.name}</h4>
            <p><strong>Reg No:</strong> ${app.regNumber} | <strong>Roll:</strong> ${app.rollNumber}</p>
            <p><strong>Mobile:</strong> ${app.mobileNumber} | <strong>Email:</strong> ${app.email}</p>
            <p><strong>Status:</strong> <span class="status ${app.status}">${app.status.toUpperCase()}</span></p>
            <p><strong>Applied:</strong> ${app.appliedDate}</p>
            <div class="application-actions">
                ${app.status === 'pending' ? `
                    <button class="btn-approve" onclick="handleApplication('${app._id}', 'approved')">
                        <i class="fas fa-check"></i> Approve
                    </button>
                    <button class="btn-reject" onclick="handleApplication('${app._id}', 'rejected')">
                        <i class="fas fa-times"></i> Reject
                    </button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

async function handleApplication(appId, status) {
    const result = await postData(`/applications/${appId}`, { status }, 'PATCH');
    
    if (result) {
        if (status === 'approved') {
            console.log(`Application approved for ${result.name}`);
            alert(`Application approved. Student can now download using Reg: ${result.regNumber}, Password: ${result.regNumber}@nist`);
        }
        await updateApplicationsList();
    }
}

// Download Admit Card
document.getElementById('downloadForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const regNumber = document.getElementById('downloadRegNum').value;
    const password = document.getElementById('downloadPassword').value;
    const expectedPassword = `${regNumber}@nist`;
    
    if (password !== expectedPassword) {
        alert('Invalid password!');
        return;
    }
    
    const applications = await fetchData('/applications');
    const application = (applications || []).find(app => app.regNumber === regNumber && app.status === 'approved');
    
    if (!application) {
        alert('Admit card not found or not approved yet!');
        return;
    }
    
    const examDetails = await fetchData('/exam-details');
    if (!examDetails) {
        alert('Exam details not found! Please contact admin.');
        return;
    }

    const admitCard = {
        studentName: application.name,
        regNumber: application.regNumber,
        rollNumber: application.rollNumber,
        admitCardNumber: `NIST/26/${application.regNumber.slice(-3)}`,
        semester: examDetails.semester,
        program: examDetails.program,
        centre: examDetails.centre,
        exams: examDetails.exams,
        generatedDate: new Date().toLocaleString()
    };
    
    showAdmitCardModal(admitCard);
});

// Show Admit Card Modal
function showAdmitCardModal(admitCard) {
    document.getElementById('admitCardContent').innerHTML = generateAdmitCardHTML(admitCard);
    document.getElementById('admitCardModal').style.display = 'block';
}

function closeModal() {
    document.getElementById('admitCardModal').style.display = 'none';
}

// Generate Admit Card HTML
function generateAdmitCardHTML(card) {
    const examsTable = card.exams.map(exam => `
        <tr>
            <td>${exam.subjectName}</td>
            <td>${exam.subjectCode}</td>
            <td>${exam.date}</td>
            <td>${exam.time}</td>
            <td>${exam.reportingTime}</td>
        </tr>
    `).join('');
    
    return `
        <div class="admit-card">
            <div class="university-header">
                <h1>NIST UNIVERSITY</h1>
                <p>FORMERLY KNOWN AS NATIONAL INSTITUTE OF SCIENCE AND TECHNOLOGY</p>
                <p>Institute Park, Palur Hills, Berhampur, Odisha-761008</p>
            </div>
            
            <div class="main-title">
                END SEMESTER EXAMINATION ADMIT CARD
            </div>
            
            <div class="student-info">
                <div><strong>Student Name:</strong> ${card.studentName}</div>
                <div><strong>Semester:</strong> ${card.semester}</div>
                <div><strong>Program:</strong> ${card.program}</div>
                <div><strong>Centre:</strong> ${card.centre}</div>
                <div><strong>Registration No:</strong> ${card.regNumber}</div>
                <div><strong>Admit Card No:</strong> ${card.admitCardNumber}</div>
            </div>
            
            <h3>Exam Schedule</h3>
            <table border="1" cellpadding="10" cellspacing="0" style="width:100%; border-collapse: collapse;">
                <thead>
                    <tr style="background: #667eea; color: white;">
                        <th>Subject Name</th>
                        <th>Subject Code</th>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Reporting Time</th>
                    </tr>
                </thead>
                <tbody>
                    ${examsTable}
                </tbody>
            </table>
            
            <div style="margin-top: 40px; text-align: right;">
                <p><strong>Invigilator Signature: ___________________</strong></p>
            </div>
            
            <div style="margin-top: 40px; padding: 20px; background: #f8f9ff; border-radius: 10px;">
                <h4 style="color: #ff4757; margin-bottom: 15px;">GUIDELINES FOR STUDENTS:</h4>
                <ul style="line-height: 1.6;">
                    <li>All students must read instructions and fill all columns in the answer booklet.</li>
                    <li>Enter the exam hall 30 minutes before the exam starts.</li>
                    <li>Do not bring any items except pen/pencil/non-programmable calculator and admit card.</li>
                    <li>Mobile phones are strictly not allowed (even in switch-off mode).</li>
                    <li>No talking during the exam.</li>
                    <li>Raise your hand if you have doubts.</li>
                    <li>Do not leave the hall within 1 hour of exam start.</li>
                    <li>Submit answer booklet before leaving.</li>
                    <li>Students leaving before 2:30 must submit question paper and answer booklet.</li>
                </ul>
            </div>
        </div>
    `;
}

// Print and Download Functions
function printAdmitCard() {
    const printContent = document.getElementById('admitCardContent').innerHTML;
    const originalContent = document.body.innerHTML;
    document.body.innerHTML = printContent;
    window.print();
    document.body.innerHTML = originalContent;
    location.reload();
}

function downloadPDF() {
    // Simple PDF download using html2canvas + jsPDF (requires external libraries)
    alert('PDF download feature requires html2canvas and jsPDF libraries. Print option recommended.');
    printAdmitCard();
}

// Booking Control
async function toggleBookingStatus() {
    const isOpen = document.getElementById('bookingOpen').checked;
    await postData('/settings', { key: 'bookingOpen', value: isOpen });
    await updateBookingStatus();
}

async function updateBookingStatus() {
    const isOpen = await fetchData('/settings/bookingOpen');
    const bookingCheckbox = document.getElementById('bookingOpen');
    if (bookingCheckbox) {
        bookingCheckbox.checked = isOpen !== false;
    }
    
    // Update UI if needed (e.g., disable/enable student form)
    const formMessage = document.getElementById('formMessage');
    if (formMessage && isOpen === false) {
        formMessage.innerHTML = '<div class="message error">Admit card booking is currently closed.</div>';
    } else if (formMessage) {
        formMessage.innerHTML = '';
    }
}

// Utility Functions
function showMessage(message, type = 'info') {
    const messageDiv = document.getElementById('formMessage');
    messageDiv.innerHTML = `<div class="message ${type}">${message}</div>`;
    setTimeout(() => {
        messageDiv.innerHTML = '';
    }, 5000);
}

// Modal close on outside click
window.onclick = function(event) {
    const modal = document.getElementById('admitCardModal');
    if (event.target == modal) {
        closeModal();
    }
}