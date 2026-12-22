(function () {
  "use strict";

  const Core = window.CashFlowCore;

  const state = {
    salary: 0,
    expenses: [],
    currency: "INR",
    usdRate: null,
    rateDate: ""
  };

  let chartInstance = null;

  const els = {
    salaryForm: document.getElementById("salary-form"),
    salaryInput: document.getElementById("salary-input"),
    salaryError: document.getElementById("salary-error"),

    expenseForm: document.getElementById("expense-form"),
    expenseNameInput: document.getElementById("expense-name"),
    expenseNameError: document.getElementById("expense-name-error"),
    expenseAmountInput: document.getElementById("expense-amount"),
    expenseAmountError: document.getElementById("expense-amount-error"),

    displaySalary: document.getElementById("display-salary"),
    displayExpenses: document.getElementById("display-expenses"),
    displayBalance: document.getElementById("display-balance"),

    thresholdBanner: document.getElementById("threshold-alert-banner"),
    thresholdText: document.getElementById("threshold-alert-text"),

    expenseList: document.getElementById("expense-list"),
    expenseCount: document.getElementById("expense-count"),
    emptyExpensesState: document.getElementById("empty-expenses-state"),

    chartCanvas: document.getElementById("cashflow-chart"),
    chartEmptyState: document.getElementById("chart-empty-state"),

    btnCurrencyInr: document.getElementById("btn-currency-inr"),
    btnCurrencyUsd: document.getElementById("btn-currency-usd"),
    currencyStatus: document.getElementById("currency-status"),

    btnDownloadPdf: document.getElementById("btn-download-pdf")
  };

  function formatDisplayAmount(amountInInr) {
    const converted = Core.convertAmount(amountInInr, state.currency, state.usdRate);
    return Core.formatCurrency(converted, state.currency);
  }

  function setFieldError(inputEl, errorEl, message) {
    if (message) {
      inputEl.classList.add("input-invalid");
      inputEl.setAttribute("aria-invalid", "true");
      errorEl.textContent = message;
    } else {
      inputEl.classList.remove("input-invalid");
      inputEl.removeAttribute("aria-invalid");
      errorEl.textContent = "";
    }
  }

  function updateCurrencyUI() {
    const isUsd = state.currency === "USD";
    els.btnCurrencyInr.classList.toggle("active", !isUsd);
    els.btnCurrencyInr.setAttribute("aria-pressed", String(!isUsd));
    els.btnCurrencyUsd.classList.toggle("active", isUsd);
    els.btnCurrencyUsd.setAttribute("aria-pressed", String(isUsd));
  }

  function setCurrencyStatus(message, isError) {
    els.currencyStatus.textContent = message;
    els.currencyStatus.classList.toggle("error", Boolean(isError));
  }

  function renderSummaryAndAlert() {
    const totalExpenses = Core.calculateTotalExpenses(state.expenses);
    const remainingBalance = Core.calculateRemainingBalance(state.salary, state.expenses);

    els.displaySalary.textContent = formatDisplayAmount(state.salary);
    els.displayExpenses.textContent = formatDisplayAmount(totalExpenses);
    els.displayBalance.textContent = formatDisplayAmount(remainingBalance);

    const isCritical = Core.isLowBalanceAlert(state.salary, remainingBalance);
    els.displayBalance.classList.toggle("balance-critical", isCritical);
    els.thresholdBanner.classList.toggle("hidden", !isCritical);

    if (isCritical) {
      const pct = state.salary > 0 ? ((remainingBalance / state.salary) * 100).toFixed(1) : "0.0";
      els.thresholdText.textContent =
        remainingBalance < 0
          ? "Your expenses exceed your total salary (" + formatDisplayAmount(remainingBalance) + ")."
          : "Remaining balance is " + pct + "% of your total salary (below the 10% threshold).";
    }
  }

  function renderExpenseList() {
    const count = state.expenses.length;
    els.expenseCount.textContent = count === 1 ? "1 item" : count + " items";
    els.emptyExpensesState.classList.toggle("hidden", count > 0);
    els.expenseList.innerHTML = "";

    const fragment = document.createDocumentFragment();
    state.expenses.forEach((expense) => {
      const li = document.createElement("li");
      li.className = "expense-item";
      li.dataset.id = expense.id;

      const nameSpan = document.createElement("span");
      nameSpan.className = "expense-name";
      nameSpan.textContent = expense.name;

      const rightDiv = document.createElement("div");
      rightDiv.className = "expense-item-right";

      const amountSpan = document.createElement("span");
      amountSpan.className = "expense-amount mono";
      amountSpan.textContent = formatDisplayAmount(expense.amount);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn-delete";
      deleteBtn.dataset.deleteId = expense.id;
      deleteBtn.setAttribute("aria-label", "Delete expense " + expense.name);
      deleteBtn.title = "Delete expense";
      deleteBtn.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<polyline points="3 6 5 6 21 6"></polyline>' +
        '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>' +
        '<path d="M10 11v6"></path><path d="M14 11v6"></path>' +
        '<path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>' +
        "</svg>";

      rightDiv.appendChild(amountSpan);
      rightDiv.appendChild(deleteBtn);
      li.appendChild(nameSpan);
      li.appendChild(rightDiv);
      fragment.appendChild(li);
    });

    els.expenseList.appendChild(fragment);
  }

  function renderChart() {
    if (typeof Chart === "undefined") {
      return;
    }

    const totalExpenses = Core.calculateTotalExpenses(state.expenses);
    const remainingBalance = Core.calculateRemainingBalance(state.salary, state.expenses);
    const hasData = state.salary > 0 || totalExpenses > 0;

    els.chartEmptyState.classList.toggle("hidden", hasData);
    els.chartCanvas.classList.toggle("hidden", !hasData);

    if (!hasData) {
      if (chartInstance) {
        chartInstance.destroy();
        chartInstance = null;
      }
      return;
    }

    const chartBalance = Math.max(0, Core.convertAmount(remainingBalance, state.currency, state.usdRate));
    const chartExpenses = Math.max(0, Core.convertAmount(totalExpenses, state.currency, state.usdRate));
    const isCritical = Core.isLowBalanceAlert(state.salary, remainingBalance);

    const balanceColor = isCritical ? "#DC2626" : "#059669";
    const expenseColor = "#0F172A";

    if (chartInstance) {
      chartInstance.data.datasets[0].data = [chartBalance, chartExpenses];
      chartInstance.data.datasets[0].backgroundColor = [balanceColor, expenseColor];
      chartInstance.update();
      return;
    }

    const ctx = els.chartCanvas.getContext("2d");
    chartInstance = new Chart(ctx, {
      type: "pie",
      data: {
        labels: ["Remaining Balance", "Total Expenses"],
        datasets: [
          {
            data: [chartBalance, chartExpenses],
            backgroundColor: [balanceColor, expenseColor],
            borderColor: "#FFFFFF",
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              padding: 18,
              font: {
                family: "Inter, sans-serif",
                size: 13,
                weight: "600"
              },
              color: "#0F172A"
            }
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                const value = Number(context.raw || 0);
                return " " + context.label + ": " + Core.formatCurrency(value, state.currency);
              }
            }
          }
        }
      }
    });
  }

  function renderAll() {
    updateCurrencyUI();
    renderSummaryAndAlert();
    renderExpenseList();
    renderChart();
  }

  function persistState() {
    Core.saveState({
      salary: state.salary,
      expenses: state.expenses,
      currency: state.currency
    });
  }

  function handleSalarySubmit(event) {
    event.preventDefault();
    const result = Core.validateSalaryInput(els.salaryInput.value);
    if (!result.valid) {
      setFieldError(els.salaryInput, els.salaryError, result.error);
      els.salaryInput.focus();
      return;
    }

    setFieldError(els.salaryInput, els.salaryError, "");
    state.salary = result.value;
    persistState();
    renderAll();
  }

  function handleExpenseSubmit(event) {
    event.preventDefault();
    const result = Core.validateExpenseInput(
      els.expenseNameInput.value,
      els.expenseAmountInput.value
    );

    setFieldError(els.expenseNameInput, els.expenseNameError, result.errors.name);
    setFieldError(els.expenseAmountInput, els.expenseAmountError, result.errors.amount);

    if (!result.valid) {
      if (result.errors.name) {
        els.expenseNameInput.focus();
      } else {
        els.expenseAmountInput.focus();
      }
      return;
    }

    state.expenses = Core.addExpense(state.expenses, result.value.name, result.value.amount);
    persistState();
    renderAll();

    els.expenseNameInput.value = "";
    els.expenseAmountInput.value = "";
    els.expenseNameInput.focus();
  }

  function handleExpenseListClick(event) {
    const deleteBtn = event.target.closest("[data-delete-id]");
    if (!deleteBtn) {
      return;
    }
    const id = deleteBtn.dataset.deleteId;
    state.expenses = Core.deleteExpense(state.expenses, id);
    persistState();
    renderAll();
  }

  async function handleCurrencySwitch(targetCurrency) {
    if (targetCurrency === "INR") {
      state.currency = "INR";
      setCurrencyStatus("Base currency: INR", false);
      persistState();
      renderAll();
      return;
    }

    if (targetCurrency === state.currency) {
      return;
    }

    // Switching to USD
    if (state.usdRate && state.usdRate > 0) {
      state.currency = "USD";
      setCurrencyStatus("1 INR = " + state.usdRate.toFixed(4) + " USD (" + state.rateDate + ")", false);
      persistState();
      renderAll();
      return;
    }

    setCurrencyStatus("Fetching live INR -> USD rate...", false);
    els.btnCurrencyUsd.disabled = true;

    const result = await Core.fetchInrToUsdRate();
    els.btnCurrencyUsd.disabled = false;

    if (!result.ok) {
      state.currency = "INR";
      setCurrencyStatus("Rate unavailable (" + result.error + "). Showing INR.", true);
      persistState();
      renderAll();
      return;
    }

    state.usdRate = result.rate;
    state.rateDate = result.date || "latest";
    state.currency = "USD";
    setCurrencyStatus("1 INR = " + state.usdRate.toFixed(4) + " USD (" + state.rateDate + ")", false);
    persistState();
    renderAll();
  }

  function handleDownloadPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      setCurrencyStatus("PDF library failed to load. Please check your connection.", true);
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const totalExpenses = Core.calculateTotalExpenses(state.expenses);
    const remainingBalance = Core.calculateRemainingBalance(state.salary, state.expenses);
    const isCritical = Core.isLowBalanceAlert(state.salary, remainingBalance);

    doc.setFontSize(18);
    doc.text("Cash-Flow - Salary & Expense Report", 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text("Generated: " + new Date().toLocaleString() + " | Currency: " + state.currency, 14, 27);

    doc.setTextColor(15);
    doc.setFontSize(12);
    doc.text("Total Salary: " + formatDisplayAmount(state.salary), 14, 40);
    doc.text("Total Expenses: " + formatDisplayAmount(totalExpenses), 14, 48);

    if (isCritical) {
      doc.setTextColor(220, 38, 38);
    }
    doc.text("Remaining Balance: " + formatDisplayAmount(remainingBalance), 14, 56);
    doc.setTextColor(15);

    if (isCritical) {
      doc.setFontSize(10);
      doc.setTextColor(220, 38, 38);
      doc.text("ALERT: Remaining balance is below 10% of total salary.", 14, 63);
      doc.setTextColor(15);
    }

    doc.setFontSize(13);
    doc.text("Expense Breakdown", 14, 75);

    let y = 83;
    doc.setFontSize(11);
    if (state.expenses.length === 0) {
      doc.text("No expenses recorded.", 14, y);
    } else {
      state.expenses.forEach((item, index) => {
        if (y > 275) {
          doc.addPage();
          y = 20;
        }
        doc.text(index + 1 + ". " + item.name, 14, y);
        doc.text(formatDisplayAmount(item.amount), 196, y, { align: "right" });
        y += 8;
      });
    }

    doc.save("cash-flow-report.pdf");
  }

  async function init() {
    const saved = Core.loadState();
    state.salary = saved.salary;
    state.expenses = saved.expenses;
    state.currency = saved.currency;

    if (state.salary > 0) {
      els.salaryInput.value = String(state.salary);
    }

    els.salaryForm.addEventListener("submit", handleSalarySubmit);
    els.expenseForm.addEventListener("submit", handleExpenseSubmit);
    els.expenseList.addEventListener("click", handleExpenseListClick);

    els.salaryInput.addEventListener("input", () => {
      if (els.salaryError.textContent) {
        setFieldError(els.salaryInput, els.salaryError, "");
      }
    });
    els.expenseNameInput.addEventListener("input", () => {
      if (els.expenseNameError.textContent) {
        setFieldError(els.expenseNameInput, els.expenseNameError, "");
      }
    });
    els.expenseAmountInput.addEventListener("input", () => {
      if (els.expenseAmountError.textContent) {
        setFieldError(els.expenseAmountInput, els.expenseAmountError, "");
      }
    });

    els.btnCurrencyInr.addEventListener("click", () => handleCurrencySwitch("INR"));
    els.btnCurrencyUsd.addEventListener("click", () => handleCurrencySwitch("USD"));
    els.btnDownloadPdf.addEventListener("click", handleDownloadPdf);

    if (state.currency === "USD") {
      state.currency = "INR";
      renderAll();
      await handleCurrencySwitch("USD");
    } else {
      renderAll();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
