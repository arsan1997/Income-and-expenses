// app.js — FinTrack Core Logic
// Backend: Google Sheets via Apps Script Web App

// ─── STORAGE KEYS ────────────────────────────────────────────────────────────
const KEYS = {
  budget:        "fintrack_budget",
  expenses:      "fintrack_expenses",
  lang:          "fintrack_lang",
  sheetId:       "fintrack_sheet_id",
  appsScriptUrl: "fintrack_apps_script_url",
  theme:         "fintrack_theme",
};

// ─── THEME ───────────────────────────────────────────────────────────────────

function getTheme() {
  return localStorage.getItem(KEYS.theme) || "dark";
}

function setTheme(theme) {
  localStorage.setItem(KEYS.theme, theme);
  document.documentElement.setAttribute("data-theme", theme);
}

function initTheme() {
  setTheme(getTheme());
}

// ─── GOOGLE SHEETS CONFIG ────────────────────────────────────────────────────

function getSheetId()       { return localStorage.getItem(KEYS.sheetId) || ""; }
function getAppsScriptUrl() { return localStorage.getItem(KEYS.appsScriptUrl) || ""; }
function isSheetConfigured(){ return getAppsScriptUrl().length > 0; }

function saveSheetConfig(sheetId, appsScriptUrl) {
  localStorage.setItem(KEYS.sheetId, sheetId.trim());
  localStorage.setItem(KEYS.appsScriptUrl, appsScriptUrl.trim());
}

// ─── SHEET REQUEST ────────────────────────────────────────────────────────────

async function sheetRequest(action, data = {}) {
  const url = getAppsScriptUrl();
  if (!url) throw new Error("Apps Script URL not configured");
  const payload = { action, sheetId: getSheetId(), ...data };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(json.error);
  return json;
}

// ─── EXPENSES ────────────────────────────────────────────────────────────────

function getExpenses() {
  try { return JSON.parse(localStorage.getItem(KEYS.expenses)) || []; } catch { return []; }
}

function _saveLocalExpenses(expenses) {
  localStorage.setItem(KEYS.expenses, JSON.stringify(expenses));
}

// แปลง label ภาษา (ไทยหรืออังกฤษ) กลับเป็น category key ภายใน
function normalizeCategoryKey(value) {
  if (!value) return "other";
  const v = String(value).toLowerCase().trim();
  // ตรวจสอบ key ภายในก่อน
  if (["food","travel","shopping","bills","other"].includes(v)) return v;
  // Map ภาษาไทย
  const thMap = {
    "อาหาร & เครื่องดื่ม": "food",
    "อาหาร & เครื่องดื่ม": "food",
    "การเดินทาง": "travel",
    "ช้อปปิ้ง": "shopping",
    "ค่าสาธารณูปโภค": "bills",
    "อื่นๆ": "other",
  };
  // Map ภาษาอังกฤษ
  const enMap = {
    "food & drinks": "food",
    "travel": "travel",
    "shopping": "shopping",
    "bills & utilities": "bills",
    "other": "other",
  };
  return thMap[String(value).trim()] || enMap[v] || "other";
}

async function loadExpensesFromSheet() {
  if (!isSheetConfigured()) return getExpenses();
  try {
    // ตั้ง header ทุกครั้งที่ sync (จะอัปเดตถ้าภาษาเปลี่ยน)
    await ensureSheetHeader();
    const res = await sheetRequest("getAll");
    const expenses = (res.data || []).map(row => ({
      id:       String(row[0] || ""),
      name:     row[1] || "",
      category: normalizeCategoryKey(row[2]),
      amount:   parseFloat(row[3]) || 0,
      date:     row[4] || "",
      slip:     row[5] || null,
    }));
    _saveLocalExpenses(expenses);
    return expenses;
  } catch (e) {
    console.warn("Sheet load failed, using cache:", e.message);
    return getExpenses();
  }
}

// สร้าง header row ใน Sheet ตามภาษาปัจจุบัน
async function ensureSheetHeader() {
  if (!isSheetConfigured()) return;
  try {
    const lang = getLang();
    const headers = lang === "th"
      ? ["ID", "ชื่อรายการ", "หมวดหมู่", "จำนวนเงิน (บาท)", "วันที่", "สลิป"]
      : ["ID", "Name", "Category", "Amount (THB)", "Date", "Slip"];
    await sheetRequest("setHeader", { headers });
  } catch (e) {
    console.warn("Header set failed:", e.message);
  }
}

async function addExpense(expense) {
  expense.id = Date.now().toString();
  const expenses = getExpenses();
  expenses.unshift(expense);
  _saveLocalExpenses(expenses);

  if (isSheetConfigured()) {
    try {
      const localizedCategory = tCat(expense.category);
      await sheetRequest("append", {
        row: [expense.id, expense.name || "", localizedCategory, expense.amount, expense.date, expense.slip],
      });
    } catch (e) {
      showToast("⚠️ Saved locally — Sync failed", "error");
    }
  }
  return expense;
}

async function deleteExpense(id) {
  const expenses = getExpenses().filter(e => e.id !== id);
  _saveLocalExpenses(expenses);
  if (isSheetConfigured()) {
    try { await sheetRequest("delete", { id }); } catch (e) { console.warn("Delete sync failed:", e.message); }
  }
}

function getTotalSpent() {
  return getExpenses().reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
}

// ─── BUDGET ──────────────────────────────────────────────────────────────────

function getBudget()       { return parseFloat(localStorage.getItem(KEYS.budget)) || 0; }
function saveBudget(amount){ localStorage.setItem(KEYS.budget, parseFloat(amount)); }

// ─── NUMBER FORMATTING ────────────────────────────────────────────────────────

function formatCurrency(num) {
  return new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("th-TH", { year:"numeric", month:"short", day:"numeric" });
}

// ─── LANGUAGE TOGGLE ──────────────────────────────────────────────────────────

// แก้ไขฟังก์ชัน setupLangToggle ในไฟล์ app.js
function setupLangToggle() {
  const btn = document.getElementById("langToggle");
  const langText = document.getElementById("langText"); // เพิ่มตัวแปรนี้
  if (!btn) return;

  const updateBtn = () => {
    const lang = getLang();
    // เปลี่ยนจากรูปธงเป็นตัวอักษรอย่างเดียว เพราะเราใส่รูปโลกไว้ใน HTML แล้ว
    if (langText) {
      langText.textContent = lang === "en" ? "TH" : "EN"; // บอกภาษาที่จะสลับไป
    }
    btn.title = lang === "en" ? "Switch to Thai" : "Switch to English";
    document.documentElement.lang = lang;
  };

  btn.addEventListener("click", () => {
    const newLang = getLang() === "en" ? "th" : "en";
    setLang(newLang);
    updateBtn();
    applyTranslations();
    ensureSheetHeader();
    if (typeof onLangChange === "function") onLangChange();
  });
  updateBtn();
}

// ─── THEME TOGGLE ─────────────────────────────────────────────────────────────

function setupThemeToggle() {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;
  const updateBtn = () => {
    const theme = getTheme();
    btn.innerHTML  = theme === "dark" ? "☀️" : "🌙";
    btn.title = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  };
  btn.addEventListener("click", () => {
    setTheme(getTheme() === "dark" ? "light" : "dark");
    updateBtn();
  });
  updateBtn();
}

// ─── SETTINGS MODAL ───────────────────────────────────────────────────────────

function openSettingsModal() {
  const modal = document.getElementById("settingsModal");
  if (!modal) return;
  document.getElementById("settingSheetId").value = getSheetId();
  document.getElementById("settingAppsUrl").value = getAppsScriptUrl();
  modal.classList.add("open");
}

function closeSettingsModal() {
  document.getElementById("settingsModal")?.classList.remove("open");
}

function setupSettingsModal() {
  const btn    = document.getElementById("settingsBtn");
  const save   = document.getElementById("saveSettingsBtn");
  const cancel = document.getElementById("cancelSettingsBtn");
  const modal  = document.getElementById("settingsModal");
  if (!modal) return;

  btn?.addEventListener("click", openSettingsModal);
  cancel?.addEventListener("click", closeSettingsModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeSettingsModal(); });

  save?.addEventListener("click", async () => {
    const sheetId = document.getElementById("settingSheetId").value.trim();
    const appsUrl = document.getElementById("settingAppsUrl").value.trim();
    saveSheetConfig(sheetId, appsUrl);
    updateSheetStatusDot();
    closeSettingsModal();

    if (appsUrl) {
      showToast("Testing connection…", "success");
      try {
        await sheetRequest("ping");
        showToast("✅ Google Sheet connected!", "success");
        updateSheetStatusDot(true);
        // สร้าง header row หลังเชื่อมต่อสำเร็จ
        await ensureSheetHeader();
      } catch {
        showToast("⚠️ Connection failed — check URL", "error");
        updateSheetStatusDot(false, true);
      }
    } else {
      showToast("Saved — running in local mode", "success");
    }

    if (typeof onSettingsSaved === "function") onSettingsSaved();
  });
}

function updateSheetStatusDot(ok, err) {
  const dot = document.getElementById("sheetStatusDot");
  if (!dot) return;
  if (!isSheetConfigured()) { dot.className = "status-dot"; dot.title = "Local mode"; return; }
  if (ok)  { dot.className = "status-dot status-dot--ok";  dot.title = "Sheet connected"; return; }
  if (err) { dot.className = "status-dot status-dot--err"; dot.title = "Connection error"; return; }
  dot.className = "status-dot status-dot--ok";
  dot.title = "Sheet configured";
}

function injectSharedUI() {
  updateSheetStatusDot();
  if (document.getElementById("settingsModal")) { setupSettingsModal(); return; }

  const modal = document.createElement("div");
  modal.id = "settingsModal";
  modal.className = "modal-overlay";
  modal.innerHTML = `
    <div class="modal modal--settings">
      <div class="settings-header">
        <div>
          <h2 class="settings-title">⚙️ Settings</h2>
          <p class="settings-sub">Google Sheets backend configuration</p>
        </div>
        <button class="btn btn--ghost btn--sm" id="cancelSettingsBtn">✕</button>
      </div>

      <div class="settings-section">
        <label class="form-label">Google Sheet ID</label>
        <input type="text" id="settingSheetId" class="form-control"
          placeholder="e.g. 1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms" />
        <p class="settings-hint">
          From your Sheet URL: …/spreadsheets/d/<strong>[SHEET_ID]</strong>/edit
        </p>
      </div>

      <div class="settings-section">
        <label class="form-label">Apps Script Web App URL</label>
        <input type="text" id="settingAppsUrl" class="form-control"
          placeholder="https://script.google.com/macros/s/…/exec" />
        <p class="settings-hint">Deploy as Web App → Execute as: Me → Anyone can access.</p>
      </div>

      <div class="settings-section">
        <div class="settings-code-label">📋 Apps Script code to paste &amp; deploy:</div>
        <pre class="settings-code">function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.openById(d.sheetId);
  var sheet = ss.getSheets()[0];
  if (d.action==='ping') return out({ok:true});
  if (d.action==='setHeader') {
    var headers = d.headers;
    var firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    var isEmpty = firstRow.every(function(c){ return c === '' || c === null; });
    if (isEmpty) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#4ECDC4')
        .setFontColor('#ffffff');
    } else {
      // อัปเดต header ถ้าภาษาเปลี่ยน
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
    return out({ok:true});
  }
  if (d.action==='getAll') {
    var rows=sheet.getDataRange().getValues();
    rows.shift(); return out({data:rows});
  }
  if (d.action==='append') { sheet.appendRow(d.row); return out({ok:true}); }
  if (d.action==='delete') {
    var v=sheet.getDataRange().getValues();
    for(var i=1;i&lt;v.length;i++){
      if(String(v[i][0])===String(d.id)){sheet.deleteRow(i+1);break;}
    }
    return out({ok:true});
  }
  return out({error:'Unknown action'});
}
function doGet(e){return out({ok:true});}
function out(o){
  return ContentService
    .createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}</pre>
      </div>

      <div style="display:flex;gap:10px;margin-top:20px;">
        <button class="btn btn--primary btn--full" id="saveSettingsBtn">
          💾 Save &amp; Test Connection
        </button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  setupSettingsModal();
}

// ─── TOAST ───────────────────────────────────────────────────────────────────

function showToast(message, type = "success") {
  document.querySelector(".toast")?.remove();
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("toast--show"));
  setTimeout(() => { toast.classList.remove("toast--show"); setTimeout(() => toast.remove(), 400); }, 2800);
}

// ─── FILE → BASE64 ────────────────────────────────────────────────────────────

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = e => resolve(e.target.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

// ─── OCR ─────────────────────────────────────────────────────────────────────

async function runOCR(imageDataUrl) {
  if (typeof Tesseract === "undefined") return null;
  const worker = await Tesseract.createWorker("tha+eng");
  await worker.setParameters({
    tessedit_char_whitelist: '0123456789.,กขคฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮะาิีึืุูเแโใไำะัี๊๋็ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    tessedit_pageseg_mode: '3',
  });
  const { data: { text } } = await worker.recognize(imageDataUrl);
  await worker.terminate();
  return text;
}

function extractAmount(text) {
  if (!text) return null;
  const clean = text.replace(/\s+/g, " ");
  const anchors = [
    /(?:จำนวนเงิน|ยอดโอน|จำนวน|ยอดเงิน|Amount|Total)[^\d]*(\d[\d,]*\.\d{2})/i,
    /(?:จำนวนเงิน|ยอดโอน|จำนวน|ยอดเงิน|Amount|Total)[^\d]*(\d[\d,]+)/i,
  ];
  for (const p of anchors) {
    const m = clean.match(p);
    if (m) { const n = parseFloat(m[1].replace(/,/g,"")); if (!isNaN(n) && n > 0) return n; }
  }
  const nums = [...clean.matchAll(/(\d[\d,]*\.\d{2})/g)]
    .map(m => parseFloat(m[1].replace(/,/g,"")))
    .filter(n => n > 0 && n < 1000000);
  return nums.length ? Math.max(...nums) : null;
}

// ─── CHARTS ──────────────────────────────────────────────────────────────────

function renderPieChart(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const expenses = getExpenses();
  const catTotals = {};
  expenses.forEach(e => { catTotals[e.category] = (catTotals[e.category]||0) + parseFloat(e.amount||0); });
  const labels = Object.keys(catTotals).map(k => tCat(k));
  const data   = Object.values(catTotals);
  const colors = ["#4ECDC4","#FF6B6B","#FFE66D","#A8DADC","#C77DFF"];
  if (canvas._chartInstance) canvas._chartInstance.destroy();
  canvas._chartInstance = new Chart(canvas, {
    type: "doughnut",
    data: { labels, datasets:[{ data, backgroundColor:colors, borderWidth:0, hoverOffset:8 }] },
    options: {
      responsive:true, maintainAspectRatio:true,
      plugins: {
        legend: { position:"bottom", labels:{ color: getComputedStyle(document.documentElement).getPropertyValue("--text-secondary").trim()||"#888", font:{family:"Outfit",size:12}, padding:16 } },
        tooltip: { callbacks:{ label: ctx => ` ฿${formatCurrency(ctx.raw)}` } },
      },
      cutout:"65%",
    },
  });
}

function renderLineChart(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const expenses = getExpenses();
  const byDate = {};
  expenses.forEach(e => { const d=e.date||new Date().toISOString().slice(0,10); byDate[d]=(byDate[d]||0)+parseFloat(e.amount||0); });
  const sorted = Object.keys(byDate).sort();
  if (canvas._chartInstance) canvas._chartInstance.destroy();
  canvas._chartInstance = new Chart(canvas, {
    type:"line",
    data: { labels:sorted.map(d=>formatDate(d)), datasets:[{ label:getLang()==="en"?"Daily Spending":"ใช้จ่ายรายวัน", data:sorted.map(d=>byDate[d]), borderColor:"#4ECDC4", backgroundColor:"rgba(78,205,196,0.12)", tension:0.4, fill:true, pointBackgroundColor:"#4ECDC4", pointRadius:4, pointHoverRadius:6, borderWidth:2 }] },
    options: {
      responsive:true, maintainAspectRatio:true,
      plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label: ctx => ` ฿${formatCurrency(ctx.raw)}` } } },
      scales: {
        x:{ ticks:{color:"#888",font:{family:"Outfit",size:11}}, grid:{color:"rgba(128,128,128,0.08)"} },
        y:{ ticks:{color:"#888",font:{family:"Outfit",size:11},callback:v=>"฿"+formatCurrency(v)}, grid:{color:"rgba(128,128,128,0.08)"} },
      },
    },
  });
}

// ─── EXPORT CSV ───────────────────────────────────────────────────────────────

function exportCSV() {
  const expenses = getExpenses();
  if (!expenses.length) return;
  const headers = ["Name","Category","Amount (THB)","Date"];
  const rows = expenses.map(e => [`"${(e.name||"").replace(/"/g,'""')}"`, tCat(e.category), e.amount, e.date]);
  const csv = [headers.join(","), ...rows.map(r=>r.join(","))].join("\n");
  const blob = new Blob(["\uFEFF"+csv], { type:"text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href=url; a.download=`fintrack_${new Date().toISOString().slice(0,10)}.csv`;
  a.click(); URL.revokeObjectURL(url);
}
async function updateExpense(id, updatedData) {
  let expenses = getExpenses();
  const index = expenses.findIndex(e => e.id === id);
  if (index === -1) return;

  expenses[index] = { ...expenses[index], ...updatedData };
  _saveLocalExpenses(expenses);

  if (isSheetConfigured()) {
    try {
      const localizedCategory = tCat(expenses[index].category);
      await sheetRequest("update", {
        id: id,
        row: [id, expenses[index].name, localizedCategory, expenses[index].amount, expenses[index].date, expenses[index].slip || ""]
      });
    } catch (e) { console.warn("Update sync failed", e); }
  }
}