(function (root) {
  "use strict";

  const STORAGE_KEY = "cashflow_tracker_state_v1";
  const FRANKFURTER_URL = "https://api.frankfurter.dev/v1/latest?from=INR&to=USD";

  function roundCurrency(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  function validateSalaryInput(rawValue) {
    const trimmed = String(rawValue ?? "").trim();
    if (!trimmed) {
      return { valid: false, error: "Please enter a total salary." };
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num)) {
      return { valid: false, error: "Please enter a valid number for salary." };
    }
    if (num < 0) {
      return { valid: false, error: "Salary cannot be negative." };
    }
    if (num === 0) {
      return { valid: false, error: "Salary must be greater than zero." };
    }
    return { valid: true, value: roundCurrency(num), error: "" };
  }

  function validateExpenseInput(rawName, rawAmount) {
    const name = String(rawName ?? "").trim();
    const amountStr = String(rawAmount ?? "").trim();

    let nameError = "";
    let amountError = "";

    if (!name) {
      nameError = "Expense name is required.";
    }

    let parsedAmount = 0;
    if (!amountStr) {
      amountError = "Expense amount is required.";
    } else {
      parsedAmount = Number(amountStr);
      if (!Number.isFinite(parsedAmount)) {
        amountError = "Please enter a valid number for amount.";
      } else if (parsedAmount < 0) {
        amountError = "Expense amount cannot be negative.";
      } else if (parsedAmount === 0) {
        amountError = "Expense amount must be greater than zero.";
      }
    }

    const valid = !nameError && !amountError;
    return {
      valid,
      value: valid ? { name, amount: roundCurrency(parsedAmount) } : null,
      errors: { name: nameError, amount: amountError }
    };
  }

  function calculateTotalExpenses(expenses) {
    if (!Array.isArray(expenses) || expenses.length === 0) {
      return 0;
    }
    const sum = expenses.reduce((acc, item) => {
      const amt = Number(item && item.amount);
      return Number.isFinite(amt) ? acc + amt : acc;
    }, 0);
    return roundCurrency(sum);
  }

  function calculateRemainingBalance(salary, expenses) {
    const numericSalary = Number.isFinite(Number(salary)) ? Number(salary) : 0;
    const totalExpenses = calculateTotalExpenses(expenses);
    return roundCurrency(numericSalary - totalExpenses);
  }

  function generateId() {
    return "exp-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }

  function addExpense(expenses, name, amount) {
    const list = Array.isArray(expenses) ? expenses : [];
    const newItem = {
      id: generateId(),
      name: String(name).trim(),
      amount: roundCurrency(Number(amount))
    };
    return [...list, newItem];
  }

  function deleteExpense(expenses, id) {
    if (!Array.isArray(expenses)) {
      return [];
    }
    return expenses.filter((item) => item.id !== id);
  }

  function isLowBalanceAlert(totalSalary, remainingBalance) {
    const salary = Number(totalSalary);
    const balance = Number(remainingBalance);
    if (!Number.isFinite(salary) || salary <= 0) {
      return false;
    }
    return balance < salary * 0.1;
  }

  function saveState(state) {
    const payload = {
      salary: Number.isFinite(Number(state && state.salary)) ? roundCurrency(state.salary) : 0,
      expenses: Array.isArray(state && state.expenses) ? state.expenses : [],
      currency: state && state.currency === "USD" ? "USD" : "INR"
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }

  function loadState() {
    const fallback = { salary: 0, expenses: [], currency: "INR" };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return fallback;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return fallback;
      }
      return {
        salary: Number.isFinite(Number(parsed.salary)) && Number(parsed.salary) >= 0 ? roundCurrency(parsed.salary) : 0,
        expenses: Array.isArray(parsed.expenses)
          ? parsed.expenses.filter(
              (item) =>
                item &&
                typeof item.id === "string" &&
                typeof item.name === "string" &&
                Number.isFinite(Number(item.amount)) &&
                Number(item.amount) > 0
            )
          : [],
        currency: parsed.currency === "USD" ? "USD" : "INR"
      };
    } catch {
      return fallback;
    }
  }

  function convertAmount(amountInInr, targetCurrency, inrToUsdRate) {
    const numeric = Number(amountInInr);
    if (!Number.isFinite(numeric)) {
      return 0;
    }
    if (targetCurrency === "USD" && Number.isFinite(Number(inrToUsdRate)) && Number(inrToUsdRate) > 0) {
      return roundCurrency(numeric * Number(inrToUsdRate));
    }
    return roundCurrency(numeric);
  }

  function formatCurrency(amount, currency) {
    const numeric = Number.isFinite(Number(amount)) ? Number(amount) : 0;
    if (currency === "USD") {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(numeric);
    }
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(numeric);
  }

  async function fetchInrToUsdRate(fetchFn, timeoutMs = 6000) {
    const requester = typeof fetchFn === "function" ? fetchFn : root.fetch;
    if (typeof requester !== "function") {
      return { ok: false, error: "Fetch API is unavailable in this environment." };
    }

    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

    try {
      const response = await requester(FRANKFURTER_URL, controller ? { signal: controller.signal } : undefined);
      if (!response || !response.ok) {
        const status = response && response.status ? response.status : "unknown";
        return { ok: false, error: `Exchange rate service returned HTTP ${status}.` };
      }
      const data = await response.json();
      const rate = data && data.rates ? Number(data.rates.USD) : NaN;
      if (!Number.isFinite(rate) || rate <= 0) {
        return { ok: false, error: "Invalid exchange rate received from server." };
      }
      return { ok: true, rate, date: data.date || "" };
    } catch (err) {
      if (err && err.name === "AbortError") {
        return { ok: false, error: "Exchange rate request timed out. Please try again." };
      }
      return {
        ok: false,
        error: err && err.message ? err.message : "Unable to reach exchange rate service."
      };
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }

  const api = {
    STORAGE_KEY,
    FRANKFURTER_URL,
    validateSalaryInput,
    validateExpenseInput,
    calculateTotalExpenses,
    calculateRemainingBalance,
    addExpense,
    deleteExpense,
    isLowBalanceAlert,
    saveState,
    loadState,
    convertAmount,
    formatCurrency,
    fetchInrToUsdRate
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.CashFlowCore = api;
})(typeof window !== "undefined" ? window : globalThis);
