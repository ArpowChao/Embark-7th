const form = document.getElementById("freshman-form");
const submitButton = document.getElementById("freshman-submit");
const statusMessage = document.getElementById("freshman-status");
const receipt = document.getElementById("freshman-receipt");
const endpoint = form.dataset.endpoint;
const preferences = [...form.querySelectorAll(".freshman-preferences select")];

function validatePreferences() {
  const selected = new Set();
  for (const preference of preferences) {
    preference.setCustomValidity(selected.has(preference.value) ? "每個志願請選不同組別。" : "");
    if (preference.value) selected.add(preference.value);
  }
}

for (const preference of preferences) {
  preference.addEventListener("change", validatePreferences);
}
validatePreferences();

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.dataset.error = String(isError);
}

async function readResponse(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function checkRegistration() {
  const statusUrl = new URL(endpoint);
  statusUrl.searchParams.set("action", "freshmanStatus");
  showStatus("正在確認報名系統連線…");

  try {
    const result = await readResponse(statusUrl);
    if (result.status !== "success" || result.acceptsFreshman !== true || result.preferenceCount !== preferences.length) {
      throw new Error("Freshman registration is unavailable");
    }
    submitButton.disabled = false;
    showStatus("");
  } catch {
    showStatus("目前無法連線至高一報名系統，請稍後重新整理這個分頁。", true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;

  const data = Object.fromEntries(new FormData(form));
  data.seat = String(form.elements.seat.valueAsNumber);
  data.name = data.name.trim();
  data.contact = data.contact.trim();
  if (!data.name || !data.contact) {
    showStatus("請填寫姓名和聯絡方式。", true);
    form.elements[data.name ? "contact" : "name"].focus();
    return;
  }

  submitButton.disabled = true;
  showStatus("正在送出報名…");

  try {
    const result = await readResponse(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "submitFreshman", data })
    });

    if (result.status !== "success") {
      showStatus(result.message || "報名尚未送出，請稍後再試。", true);
      return;
    }

    showStatus("");
    form.reset();
    form.hidden = true;
    receipt.hidden = false;
    document.getElementById("freshman-receipt-title").focus();
  } catch {
    showStatus("目前無法確認是否收到報名。請稍後再送一次，同一位同學只會保留一筆資料。", true);
  } finally {
    submitButton.disabled = false;
  }
});

checkRegistration();
