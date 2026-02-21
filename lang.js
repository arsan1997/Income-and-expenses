// lang.js — Bilingual translations for Thai & English
// Usage: t('key') returns the string in the current language

const translations = {
  en: {
    // Nav
    appName: "FinTrack",
    navDashboard: "Dashboard",
    navAdd: "Add Expense",
    navHistory: "History",

    // Dashboard
    totalBudget: "Total Budget",
    totalSpent: "Total Spent",
    remaining: "Remaining",
    budgetUsage: "Budget Usage",
    overBudgetTitle: "Over Budget",
    setMonthlyBudget: "Set Monthly Budget",
    budgetPlaceholder: "Enter amount (THB)",
    saveBudget: "Save Budget",
    budgetSaved: "Budget saved!",
    recentExpenses: "Recent Expenses",
    noExpenses: "No expenses recorded yet.",
    spendingByCategory: "Spending by Category",
    dailyTrend: "Daily Spending Trend",
    overBudget: "Over Budget!",
    
    // Add Expense
    addExpense: "Add Expense",
    expenseName: "Expense Name",
    expenseNamePlaceholder: "e.g. Lunch at MBK",
    category: "Category",
    amount: "Amount (THB)",
    amountPlaceholder: "0.00",
    date: "Date",
    uploadSlip: "Upload Receipt / Slip",
    uploadHint: "Drag & drop or click to upload",
    ocrScan: "Scan with OCR",
    ocrScanning: "Scanning...",
    ocrResult: "OCR Result",
    ocrAmountFound: "Amount detected",
    ocrNoAmount: "No amount detected. Please enter manually.",
    saveExpense: "Save Expense",
    expenseSaved: "Expense saved successfully!",
    fillRequired: "Please fill in all required fields.",

    // Categories
    catFood: "Food & Drinks",
    catTravel: "Travel",
    catShopping: "Shopping",
    catBills: "Bills & Utilities",
    catOther: "Other",

    // History
    expenseHistory: "Expense History",
    filterCategory: "Filter by Category",
    allCategories: "All Categories",
    searchExpenses: "Search expenses...",
    colName: "Name",
    colCategory: "Category",
    colAmount: "Amount",
    colDate: "Date",
    colSlip: "Slip",
    colAction: "Action",
    deleteConfirm: "Delete this expense?",
    delete: "Delete",
    viewSlip: "View",
    noResults: "No matching expenses found.",
    totalExpenses: "Total",
    exportCSV: "Export CSV",
  },

  th: {
    // Nav
    appName: "FinTrack",
    navDashboard: "แดชบอร์ด",
    navAdd: "เพิ่มรายจ่าย",
    navHistory: "ประวัติ",

    // Dashboard
    totalBudget: "งบประมาณทั้งหมด",
    totalSpent: "ใช้ไปแล้ว",
    remaining: "เงินคงเหลือ",
    overBudgetTitle: "เกินงบ",
    budgetUsage: "การใช้งบประมาณ",
    setMonthlyBudget: "ตั้งงบประมาณรายเดือน",
    budgetPlaceholder: "ระบุจำนวนเงิน (บาท)",
    saveBudget: "บันทึกงบประมาณ",
    budgetSaved: "บันทึกงบประมาณแล้ว!",
    recentExpenses: "รายจ่ายล่าสุด",
    noExpenses: "ยังไม่มีรายการบันทึก",
    spendingByCategory: "รายจ่ายตามหมวดหมู่",
    dailyTrend: "แนวโน้มการใช้จ่ายรายวัน",
    overBudget: "เกินงบประมาณ!",

    // Add Expense
    addExpense: "เพิ่มรายจ่าย",
    expenseName: "ชื่อรายการ",
    expenseNamePlaceholder: "เช่น อาหารกลางวัน MBK",
    category: "หมวดหมู่",
    amount: "จำนวนเงิน (บาท)",
    amountPlaceholder: "0.00",
    date: "วันที่",
    uploadSlip: "อัปโหลดสลิป / ใบเสร็จ",
    uploadHint: "ลากวางหรือคลิกเพื่ออัปโหลด",
    ocrScan: "สแกนด้วย OCR",
    ocrScanning: "กำลังสแกน...",
    ocrResult: "ผลลัพธ์ OCR",
    ocrAmountFound: "พบจำนวนเงิน",
    ocrNoAmount: "ไม่พบจำนวนเงิน กรุณากรอกเอง",
    saveExpense: "บันทึกรายจ่าย",
    expenseSaved: "บันทึกรายจ่ายสำเร็จ!",
    fillRequired: "กรุณากรอกข้อมูลให้ครบ",

    // Categories
    catFood: "อาหาร & เครื่องดื่ม",
    catTravel: "การเดินทาง",
    catShopping: "ช้อปปิ้ง",
    catBills: "ค่าสาธารณูปโภค",
    catOther: "อื่นๆ",

    // History
    expenseHistory: "ประวัติรายจ่าย",
    filterCategory: "กรองตามหมวดหมู่",
    allCategories: "ทุกหมวดหมู่",
    searchExpenses: "ค้นหารายจ่าย...",
    colName: "ชื่อรายการ",
    colCategory: "หมวดหมู่",
    colAmount: "จำนวนเงิน",
    colDate: "วันที่",
    colSlip: "สลิป",
    colAction: "จัดการ",
    deleteConfirm: "ลบรายการนี้?",
    delete: "ลบ",
    viewSlip: "ดู",
    noResults: "ไม่พบรายการที่ค้นหา",
    totalExpenses: "รวมทั้งหมด",
    exportCSV: "ส่งออก CSV",
  }
};

// Category keys mapped to translation keys
const categoryKeys = {
  food: { en: "catFood", th: "catFood" },
  travel: { en: "catTravel", th: "catTravel" },
  shopping: { en: "catShopping", th: "catShopping" },
  bills: { en: "catBills", th: "catBills" },
  other: { en: "catOther", th: "catOther" },
};

// Get current language from localStorage (default: 'en')
function getLang() {
  return localStorage.getItem("fintrack_lang") || "en";
}

// Set language and persist
function setLang(lang) {
  localStorage.setItem("fintrack_lang", lang);
}

// Translate a key to the current language
function t(key) {
  const lang = getLang();
  return (translations[lang] && translations[lang][key]) || key;
}

// Translate category value to current language label
function tCat(value) {
  const map = {
    food: t("catFood"),
    travel: t("catTravel"),
    shopping: t("catShopping"),
    bills: t("catBills"),
    other: t("catOther"),
  };
  return map[value] || value;
}

// Apply all [data-i18n] attributes on the page
function applyTranslations() {
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    el.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    el.placeholder = t(el.getAttribute("data-i18n-placeholder"));
  });
  document.querySelectorAll("[data-i18n-title]").forEach(el => {
    el.title = t(el.getAttribute("data-i18n-title"));
  });
}