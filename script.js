const STORAGE_KEYS = {
  RECORDS: "aujrc_clinic_records",
  APPOINTMENTS: "aujrc_clinic_appointments",
  INVENTORY: "aujrc_clinic_inventory",
  AUTH: "aujrc_clinic_staff_auth"
};

const STAFF_ACCOUNTS = [
  { username: "admin", password: "password123" },
  { username: "nurse", password: "aujrc2026" }
];

let visitRecords = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECORDS)) || [];
let appointments = JSON.parse(localStorage.getItem(STORAGE_KEYS.APPOINTMENTS)) || [];
let inventory = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY)) || [];
let isStaffLoggedIn = sessionStorage.getItem(STORAGE_KEYS.AUTH) === "true";

const views = {
  landing: document.getElementById("view-landing"),
  student: document.getElementById("view-student"),
  staff: document.getElementById("view-staff")
};

const navButtons = {
  home: document.getElementById("btn-home"),
  student: document.getElementById("btn-student-portal"),
  staff: document.getElementById("btn-staff-portal"),
  logout: document.getElementById("btn-logout")
};

function saveData() {
  localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(visitRecords));
  localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(appointments));
  localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(inventory));
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => {
    toast.classList.add("hidden");
  }, 3200);
}

function switchView(target) {
  Object.values(views).forEach((el) => el.classList.add("hidden"));
  Object.values(navButtons).forEach((btn) => btn.classList.remove("active"));

  if (target === "landing") {
    views.landing.classList.remove("hidden");
    navButtons.home.classList.add("active");
  } else if (target === "student") {
    views.student.classList.remove("hidden");
    navButtons.student.classList.add("active");
  } else if (target === "staff") {
    if (!isStaffLoggedIn) {
      openModal("login-modal");
      return;
    }
    views.staff.classList.remove("hidden");
    navButtons.staff.classList.add("active");
    refreshDashboard();
  }
}

function updateAuthUI() {
  if (isStaffLoggedIn) {
    navButtons.logout.classList.remove("hidden");
  } else {
    navButtons.logout.classList.add("hidden");
  }
}

function openModal(id) {
  document.getElementById(id).classList.remove("hidden");
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

document.querySelectorAll(".close-modal").forEach((btn) => {
  btn.addEventListener("click", () => {
    closeModal(btn.dataset.close);
  });
});

navButtons.home.addEventListener("click", () => switchView("landing"));
navButtons.student.addEventListener("click", () => switchView("student"));
navButtons.staff.addEventListener("click", () => switchView("staff"));

document.getElementById("hero-book-btn").addEventListener("click", () => switchView("student"));
document.getElementById("hero-status-btn").addEventListener("click", () => {
  switchView("student");
  document.getElementById("track-stu-id").focus();
});
document.getElementById("hero-staff-btn").addEventListener("click", () => switchView("staff"));

navButtons.logout.addEventListener("click", () => {
  isStaffLoggedIn = false;
  sessionStorage.removeItem(STORAGE_KEYS.AUTH);
  updateAuthUI();
  switchView("landing");
  showToast("Logged out of Clinic Staff Portal.");
});

document.getElementById("staff-login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const user = document.getElementById("login-username").value.trim();
  const pass = document.getElementById("login-password").value;
  const errorEl = document.getElementById("login-error");

  const valid = STAFF_ACCOUNTS.some((acc) => acc.username === user && acc.password === pass);
  if (valid) {
    isStaffLoggedIn = true;
    sessionStorage.setItem(STORAGE_KEYS.AUTH, "true");
    errorEl.classList.add("hidden");
    e.target.reset();
    closeModal("login-modal");
    updateAuthUI();
    switchView("staff");
    showToast("Welcome back, Clinic Staff.");
  } else {
    errorEl.classList.remove("hidden");
  }
});

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.add("hidden"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.remove("hidden");
  });
});

document.getElementById("student-booking-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const newAppointment = {
    id: "APT-" + Date.now(),
    studentId: document.getElementById("stu-id").value.trim(),
    studentName: document.getElementById("stu-name").value.trim(),
    section: document.getElementById("stu-section").value.trim(),
    contact: document.getElementById("stu-contact").value.trim(),
    date: document.getElementById("stu-date").value,
    time: document.getElementById("stu-time").value,
    complaint: document.getElementById("stu-complaint").value.trim(),
    status: "Pending",
    createdAt: new Date().toISOString()
  };

  appointments.unshift(newAppointment);
  saveData();
  e.target.reset();
  showToast("Appointment submitted! Use your Student ID to track status.");
  renderStudentStatus(newAppointment.studentId);
});

function renderStudentStatus(studentIdQuery) {
  const container = document.getElementById("student-status-results");
  if (!studentIdQuery) {
    container.innerHTML = `<div class="empty-state">Enter your Student ID above to check your appointment status.</div>`;
    return;
  }

  const matches = appointments.filter(
    (a) => a.studentId.toLowerCase() === studentIdQuery.toLowerCase()
  );

  if (matches.length === 0) {
    container.innerHTML = `<div class="empty-state">No appointments found for Student ID: <strong>${escapeHTML(studentIdQuery)}</strong></div>`;
    return;
  }

  container.innerHTML = matches
    .map(
      (apt) => `
      <div class="status-item">
        <div class="status-item-header">
          <strong>${escapeHTML(apt.date)} at ${escapeHTML(apt.time)}</strong>
          <span class="badge badge-${apt.status.toLowerCase()}">${apt.status}</span>
        </div>
        <p><strong>${escapeHTML(apt.studentName)}</strong> (${escapeHTML(apt.section)})</p>
        <p class="muted">Complaint: ${escapeHTML(apt.complaint)}</p>
      </div>
    `
    )
    .join("");
}

document.getElementById("btn-track-search").addEventListener("click", () => {
  const query = document.getElementById("track-stu-id").value.trim();
  renderStudentStatus(query);
});

document.getElementById("btn-open-intake").addEventListener("click", () => {
  document.getElementById("patient-intake-form").reset();
  document.getElementById("intake-appointment-id").value = "";
  populateMedicineDropdown();
  openModal("intake-modal");
});

function populateMedicineDropdown() {
  const select = document.getElementById("rec-medicine");
  const available = inventory.filter((item) => item.quantity > 0);
  select.innerHTML =
    `<option value="">-- None --</option>` +
    available
      .map(
        (m) =>
          `<option value="${m.id}">${escapeHTML(m.name)} (${m.quantity} ${escapeHTML(m.unit)} left)</option>`
      )
      .join("");
}

document.getElementById("patient-intake-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const medId = document.getElementById("rec-medicine").value;
  const medQty = parseInt(document.getElementById("rec-med-qty").value, 10) || 0;
  let dispensedLabel = "None";

  if (medId && medQty > 0) {
    const medIndex = inventory.findIndex((m) => m.id === medId);
    if (medIndex !== -1) {
      if (inventory[medIndex].quantity < medQty) {
        showToast("Insufficient stock for selected medicine.");
        return;
      }
      inventory[medIndex].quantity -= medQty;
      dispensedLabel = `${inventory[medIndex].name} (${medQty} ${inventory[medIndex].unit})`;
    }
  }

  const now = new Date();
  const record = {
    id: "REC-" + Date.now(),
    dateStr: now.toLocaleDateString("en-CA"),
    timeStr: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    studentId: document.getElementById("rec-stu-id").value.trim(),
    studentName: document.getElementById("rec-stu-name").value.trim(),
    section: document.getElementById("rec-section").value.trim(),
    disposition: document.getElementById("rec-disposition").value,
    temp: document.getElementById("rec-temp").value.trim(),
    bp: document.getElementById("rec-bp").value.trim(),
    pulse: document.getElementById("rec-pulse").value.trim(),
    nurse: document.getElementById("rec-nurse").value.trim(),
    diagnosis: document.getElementById("rec-diagnosis").value.trim(),
    dispensed: dispensedLabel,
    notes: document.getElementById("rec-notes").value.trim()
  };

  const linkedAptId = document.getElementById("intake-appointment-id").value;
  if (linkedAptId) {
    const aptIdx = appointments.findIndex((a) => a.id === linkedAptId);
    if (aptIdx !== -1) {
      appointments[aptIdx].status = "Completed";
    }
  }

  visitRecords.unshift(record);
  saveData();
  closeModal("intake-modal");
  refreshDashboard();
  showToast("Patient consultation logged successfully.");
});

document.getElementById("inventory-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("med-name").value.trim();
  const category = document.getElementById("med-category").value;
  const qty = parseInt(document.getElementById("med-qty").value, 10);
  const unit = document.getElementById("med-unit").value.trim();
  const expiry = document.getElementById("med-expiry").value;

  const existing = inventory.find(
    (item) => item.name.toLowerCase() === name.toLowerCase() && item.expiry === expiry
  );

  if (existing) {
    existing.quantity += qty;
    showToast(`Increased ${existing.name} stock by ${qty} ${existing.unit}.`);
  } else {
    inventory.push({
      id: "MED-" + Date.now(),
      name,
      category,
      quantity: qty,
      unit,
      expiry
    });
    showToast(`${name} added to pharmacy inventory.`);
  }

  saveData();
  e.target.reset();
  refreshDashboard();
});

document.getElementById("btn-clear-past-records").addEventListener("click", () => {
  const today = new Date().toLocaleDateString("en-CA");
  const pastCount = visitRecords.filter((r) => r.dateStr < today).length;

  if (pastCount === 0) {
    showToast("No past visit records before today to clear.");
    return;
  }

  if (confirm(`Delete ${pastCount} past consultation record(s) from before today?`)) {
    visitRecords = visitRecords.filter((r) => r.dateStr >= today);
    saveData();
    refreshDashboard();
    showToast(`Cleared ${pastCount} past record(s).`);
  }
});

document.getElementById("btn-clear-past-appointments").addEventListener("click", () => {
  const pastCount = appointments.filter(
    (a) => a.status === "Completed" || a.status === "Cancelled"
  ).length;

  if (pastCount === 0) {
    showToast("No completed or cancelled appointments to clear.");
    return;
  }

  if (confirm(`Delete ${pastCount} completed/cancelled appointment(s)?`)) {
    appointments = appointments.filter(
      (a) => a.status !== "Completed" && a.status !== "Cancelled"
    );
    saveData();
    refreshDashboard();
    showToast(`Cleared ${pastCount} past appointment(s).`);
  }
});

function refreshDashboard() {
  updateMetrics();
  renderRecordsTable();
  renderAppointmentsTable();
  renderInventoryTable();
}

function updateMetrics() {
  const today = new Date().toLocaleDateString("en-CA");
  const todayCount = visitRecords.filter((r) => r.dateStr === today).length;
  const pendingCount = appointments.filter((a) => a.status === "Pending").length;
  const lowStockCount = inventory.filter((m) => m.quantity <= 10).length;

  document.getElementById("metric-visits").textContent = visitRecords.length;
  document.getElementById("metric-today").textContent = todayCount;
  document.getElementById("metric-pending").textContent = pendingCount;
  document.getElementById("metric-lowstock").textContent = lowStockCount;
}

function renderRecordsTable() {
  const tbody = document.getElementById("records-table-body");
  const query = document.getElementById("search-records").value.toLowerCase();

  const filtered = visitRecords.filter(
    (r) =>
      r.studentName.toLowerCase().includes(query) ||
      r.studentId.toLowerCase().includes(query) ||
      r.section.toLowerCase().includes(query)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">No matching patient visit records found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (r) => `
      <tr>
        <td>${escapeHTML(r.dateStr)}<br><small>${escapeHTML(r.timeStr)}</small></td>
        <td><strong>${escapeHTML(r.studentName)}</strong><br><small>${escapeHTML(r.studentId)}</small></td>
        <td>${escapeHTML(r.section)}</td>
        <td>${escapeHTML(r.temp)}°C | ${escapeHTML(r.bp)} | ${escapeHTML(r.pulse)} bpm</td>
        <td><strong>${escapeHTML(r.diagnosis)}</strong><br><small>${escapeHTML(r.disposition)}</small></td>
        <td>${escapeHTML(r.dispensed)}</td>
        <td>
          <div class="action-group">
            <button class="btn btn-outline btn-sm" onclick="openSlip('${r.id}')">Slip</button>
            <button class="btn btn-outline btn-danger-outline btn-sm" onclick="deleteRecord('${r.id}')">Delete</button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");
}

function renderAppointmentsTable() {
  const tbody = document.getElementById("appointments-table-body");
  const filter = document.getElementById("filter-appointment-status").value;

  const filtered =
    filter === "ALL" ? appointments : appointments.filter((a) => a.status === filter);

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-cell">No student appointments under this filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (a) => `
      <tr>
        <td>${escapeHTML(a.date)}<br><small>${escapeHTML(a.time)}</small></td>
        <td>${escapeHTML(a.studentId)}</td>
        <td><strong>${escapeHTML(a.studentName)}</strong><br><small>${escapeHTML(a.section)} • ${escapeHTML(a.contact)}</small></td>
        <td>${escapeHTML(a.complaint)}</td>
        <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
        <td>
          <div class="action-group">
            ${
              a.status === "Pending"
                ? `<button class="btn btn-outline btn-sm" onclick="updateAppointmentStatus('${a.id}', 'Approved')">Approve</button>`
                : ""
            }
            ${
              a.status === "Pending" || a.status === "Approved"
                ? `<button class="btn btn-primary btn-sm" onclick="admitAppointment('${a.id}')">Admit</button>
                   <button class="btn btn-outline btn-sm" onclick="updateAppointmentStatus('${a.id}', 'Cancelled')">Cancel</button>`
                : ""
            }
            <button class="btn btn-outline btn-danger-outline btn-sm" onclick="deleteAppointment('${a.id}')">Delete</button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");
}

function renderInventoryTable() {
  const tbody = document.getElementById("inventory-table-body");
  const query = document.getElementById("search-inventory").value.toLowerCase();

  const filtered = inventory.filter(
    (m) => m.name.toLowerCase().includes(query) || m.category.toLowerCase().includes(query)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-cell">No pharmacy items found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((m) => {
      const isLow = m.quantity <= 10;
      return `
        <tr>
          <td><strong>${escapeHTML(m.name)}</strong></td>
          <td>${escapeHTML(m.category)}</td>
          <td><strong>${m.quantity}</strong> ${escapeHTML(m.unit)}</td>
          <td>${escapeHTML(m.expiry)}</td>
          <td><span class="badge ${isLow ? "badge-low" : "badge-ok"}">${isLow ? "Low Stock" : "In Stock"}</span></td>
          <td>
            <div class="action-group">
              <button class="btn btn-outline btn-sm" onclick="adjustStock('${m.id}', -1)" title="Reduce by 1">-1</button>
              <button class="btn btn-outline btn-sm" onclick="adjustStock('${m.id}', 1)" title="Increase by 1">+1</button>
              <button class="btn btn-outline btn-sm" onclick="adjustStock('${m.id}', 10)" title="Increase by 10">+10</button>
              <button class="btn btn-outline btn-sm" onclick="openAdjustModal('${m.id}')">Adjust</button>
              <button class="btn btn-outline btn-danger-outline btn-sm" onclick="deleteMedicine('${m.id}')">Remove</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

window.updateAppointmentStatus = function (id, newStatus) {
  const apt = appointments.find((a) => a.id === id);
  if (apt) {
    apt.status = newStatus;
    saveData();
    refreshDashboard();
    showToast(`Appointment marked as ${newStatus}.`);
  }
};

window.deleteAppointment = function (id) {
  appointments = appointments.filter((a) => a.id !== id);
  saveData();
  refreshDashboard();
  showToast("Appointment deleted.");
};

window.admitAppointment = function (id) {
  const apt = appointments.find((a) => a.id === id);
  if (!apt) return;
  document.getElementById("patient-intake-form").reset();
  populateMedicineDropdown();
  document.getElementById("intake-appointment-id").value = apt.id;
  document.getElementById("rec-stu-id").value = apt.studentId;
  document.getElementById("rec-stu-name").value = apt.studentName;
  document.getElementById("rec-section").value = apt.section;
  document.getElementById("rec-diagnosis").value = apt.complaint;
  openModal("intake-modal");
};

window.adjustStock = function (id, delta) {
  const med = inventory.find((m) => m.id === id);
  if (!med) return;

  const updatedQty = med.quantity + delta;
  if (updatedQty < 0) {
    showToast("Stock cannot go below 0.");
    return;
  }

  med.quantity = updatedQty;
  saveData();
  refreshDashboard();
  const actionWord = delta > 0 ? "Increased" : "Reduced";
  showToast(`${actionWord} ${med.name} by ${Math.abs(delta)} ${med.unit}.`);
};

window.openAdjustModal = function (id) {
  const med = inventory.find((m) => m.id === id);
  if (!med) return;
  document.getElementById("adjust-stock-form").reset();
  document.getElementById("adjust-med-id").value = med.id;
  document.getElementById("adjust-med-label").textContent =
    `${med.name} — Current Stock: ${med.quantity} ${med.unit}`;
  openModal("adjust-stock-modal");
};

document.getElementById("adjust-stock-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = document.getElementById("adjust-med-id").value;
  const action = document.getElementById("adjust-action").value;
  const amount = parseInt(document.getElementById("adjust-amount").value, 10);

  if (!amount || amount <= 0) return;

  const delta = action === "add" ? amount : -amount;
  adjustStock(id, delta);
  closeModal("adjust-stock-modal");
});

window.deleteMedicine = function (id) {
  inventory = inventory.filter((m) => m.id !== id);
  saveData();
  refreshDashboard();
  showToast("Item removed from inventory.");
};

window.deleteRecord = function (id) {
  visitRecords = visitRecords.filter((r) => r.id !== id);
  saveData();
  refreshDashboard();
  showToast("Visit record deleted.");
};

window.openSlip = function (id) {
  const rec = visitRecords.find((r) => r.id === id);
  if (!rec) return;

  document.getElementById("slip-content").innerHTML = `
    <div><strong>Student Name:</strong> ${escapeHTML(rec.studentName)}</div>
    <div><strong>Student ID:</strong> ${escapeHTML(rec.studentId)}</div>
    <div><strong>Grade &amp; Section:</strong> ${escapeHTML(rec.section)}</div>
    <div><strong>Date &amp; Time:</strong> ${escapeHTML(rec.dateStr)} • ${escapeHTML(rec.timeStr)}</div>
    <div><strong>Vital Signs:</strong> ${escapeHTML(rec.temp)}°C | BP ${escapeHTML(rec.bp)} | PR ${escapeHTML(rec.pulse)}</div>
    <div><strong>Disposition:</strong> ${escapeHTML(rec.disposition)}</div>
    <div class="full"><strong>Assessment / Complaint:</strong> ${escapeHTML(rec.diagnosis)}</div>
    <div class="full"><strong>Medication / Treatment:</strong> ${escapeHTML(rec.dispensed)} ${rec.notes ? "— " + escapeHTML(rec.notes) : ""}</div>
  `;
  document.getElementById("slip-nurse-name").textContent = rec.nurse || "School Nurse / Clinic Staff";
  openModal("slip-modal");
};

document.getElementById("btn-print-slip").addEventListener("click", () => {
  window.print();
});

document.getElementById("search-records").addEventListener("input", renderRecordsTable);
document.getElementById("filter-appointment-status").addEventListener("change", renderAppointmentsTable);
document.getElementById("search-inventory").addEventListener("input", renderInventoryTable);

function escapeHTML(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

updateAuthUI();