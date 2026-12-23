import { describe, it, expect, beforeEach, vi } from "vitest";
import core from "../js/cashflow-core.js";

const {
  STORAGE_KEY,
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
} = core;

describe("Cash-Flow Core Logic (TDD)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  describe("1. Salary & Expense Calculations", () => {
    it("calculates total expenses accurately including decimals", () => {
      const expenses = [
        { id: "1", name: "Rent", amount: 15000.5 },
        { id: "2", name: "Groceries", amount: 3499.5 },
        { id: "3", name: "Internet", amount: 999 }
      ];
      expect(calculateTotalExpenses(expenses)).toBe(19499);
    });

    it("returns 0 total expenses for empty or invalid list", () => {
      expect(calculateTotalExpenses([])).toBe(0);
      expect(calculateTotalExpenses(null)).toBe(0);
    });

    it("calculates remaining balance as Total Salary - Total Expenses", () => {
      const expenses = [
        { id: "1", name: "Rent", amount: 20000 },
        { id: "2", name: "Utilities", amount: 5000 }
      ];
      expect(calculateRemainingBalance(80000, expenses)).toBe(55000);
    });

    it("allows negative remaining balance when expenses exceed salary", () => {
      const expenses = [{ id: "1", name: "Emergency", amount: 12000 }];
      expect(calculateRemainingBalance(10000, expenses)).toBe(-2000);
    });
  });

  describe("2. Expense Addition and Deletion", () => {
    it("adds a valid expense with unique id, trimmed name, and numeric amount", () => {
      const initial = [{ id: "1", name: "Rent", amount: 10000 }];
      const updated = addExpense(initial, "  Coffee  ", "250.75");

      expect(updated).toHaveLength(2);
      expect(updated[1].name).toBe("Coffee");
      expect(updated[1].amount).toBe(250.75);
      expect(typeof updated[1].id).toBe("string");
      expect(updated[1].id.length).toBeGreaterThan(0);
      // Pure function: does not mutate input array
      expect(initial).toHaveLength(1);
    });

    it("deletes an expense by id without mutating original array", () => {
      const initial = [
        { id: "exp-1", name: "Rent", amount: 10000 },
        { id: "exp-2", name: "Food", amount: 2000 }
      ];
      const updated = deleteExpense(initial, "exp-1");

      expect(updated).toHaveLength(1);
      expect(updated[0].id).toBe("exp-2");
      expect(initial).toHaveLength(2);
    });
  });

  describe("3. Input Validation (Empty & Negative Inputs)", () => {
    it("rejects empty, whitespace, NaN, zero, or negative salary", () => {
      expect(validateSalaryInput("")).toEqual({
        valid: false,
        error: "Please enter a total salary."
      });
      expect(validateSalaryInput("   ")).toEqual({
        valid: false,
        error: "Please enter a total salary."
      });
      expect(validateSalaryInput("-5000")).toEqual({
        valid: false,
        error: "Salary cannot be negative."
      });
      expect(validateSalaryInput("0")).toEqual({
        valid: false,
        error: "Salary must be greater than zero."
      });
      expect(validateSalaryInput("abc")).toEqual({
        valid: false,
        error: "Please enter a valid number for salary."
      });
    });

    it("accepts valid positive salary", () => {
      expect(validateSalaryInput("75000")).toEqual({
        valid: true,
        value: 75000,
        error: ""
      });
    });

    it("rejects empty expense name, empty amount, or negative/zero amount", () => {
      const emptyBoth = validateExpenseInput("", "");
      expect(emptyBoth.valid).toBe(false);
      expect(emptyBoth.errors.name).toBe("Expense name is required.");
      expect(emptyBoth.errors.amount).toBe("Expense amount is required.");

      const negativeAmt = validateExpenseInput("Rent", "-100");
      expect(negativeAmt.valid).toBe(false);
      expect(negativeAmt.errors.name).toBe("");
      expect(negativeAmt.errors.amount).toBe("Expense amount cannot be negative.");

      const zeroAmt = validateExpenseInput("Rent", "0");
      expect(zeroAmt.valid).toBe(false);
      expect(zeroAmt.errors.amount).toBe("Expense amount must be greater than zero.");
    });

    it("accepts valid expense name and positive amount", () => {
      expect(validateExpenseInput("Groceries", "1450.5")).toEqual({
        valid: true,
        value: { name: "Groceries", amount: 1450.5 },
        errors: { name: "", amount: "" }
      });
    });
  });

  describe("4. LocalStorage Save & Retrieval", () => {
    it("saves salary and expenses using JSON.stringify and restores with JSON.parse", () => {
      const stateToSave = {
        salary: 60000,
        expenses: [
          { id: "a1", name: "Rent", amount: 18000 },
          { id: "a2", name: "Travel", amount: 3000 }
        ],
        currency: "INR"
      };

      saveState(stateToSave);
      const raw = localStorage.getItem(STORAGE_KEY);
      expect(raw).not.toBeNull();
      expect(JSON.parse(raw)).toEqual(stateToSave);

      const restored = loadState();
      expect(restored).toEqual(stateToSave);
    });

    it("returns default state when LocalStorage is empty or corrupted", () => {
      expect(loadState()).toEqual({
        salary: 0,
        expenses: [],
        currency: "INR"
      });

      localStorage.setItem(STORAGE_KEY, "{not-valid-json");
      expect(loadState()).toEqual({
        salary: 0,
        expenses: [],
        currency: "INR"
      });
    });
  });

  describe("5. Threshold Alerts (< 10% of Total Salary)", () => {
    it("triggers alert when remaining balance is strictly below 10% of total salary", () => {
      // 10% of 50000 is 5000 -> 4999 should trigger
      expect(isLowBalanceAlert(50000, 4999)).toBe(true);
      // Negative balance should trigger
      expect(isLowBalanceAlert(50000, -100)).toBe(true);
    });

    it("does not trigger alert when remaining balance is >= 10% or salary is 0", () => {
      expect(isLowBalanceAlert(50000, 5000)).toBe(false);
      expect(isLowBalanceAlert(50000, 25000)).toBe(false);
      expect(isLowBalanceAlert(0, 0)).toBe(false);
    });
  });

  describe("6. Currency Conversion (INR <-> USD via Frankfurter API)", () => {
    it("converts INR to USD using provided exchange rate and formats currencies", () => {
      expect(convertAmount(1000, "USD", 0.012)).toBe(12);
      expect(convertAmount(1000, "INR", 0.012)).toBe(1000);

      expect(formatCurrency(50000, "INR")).toContain("₹");
      expect(formatCurrency(600, "USD")).toContain("$");
    });

    it("fetches INR to USD rate from Frankfurter API successfully", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ amount: 1, base: "INR", date: "2026-12-22", rates: { USD: 0.0118 } })
      });

      const result = await fetchInrToUsdRate(mockFetch);
      expect(mockFetch).toHaveBeenCalledWith(
        "https://api.frankfurter.dev/v1/latest?from=INR&to=USD",
        expect.objectContaining({ signal: expect.any(Object) })
      );
      expect(result).toEqual({
        ok: true,
        rate: 0.0118,
        date: "2026-12-22"
      });
    });

    it("handles HTTP errors gracefully without throwing", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 503
      });

      const result = await fetchInrToUsdRate(mockFetch);
      expect(result.ok).toBe(false);
      expect(result.error).toMatch(/503/);
    });

    it("handles request timeouts gracefully", async () => {
      const abortErr = new Error("Aborted");
      abortErr.name = "AbortError";
      const timeoutFetch = vi.fn().mockRejectedValue(abortErr);

      const result = await fetchInrToUsdRate(timeoutFetch);
      expect(result.ok).toBe(false);
      expect(result.error).toContain("timed out");
    });

    it("handles network failures and invalid payloads gracefully", async () => {
      const failingFetch = vi.fn().mockRejectedValue(new Error("Network offline"));
      const networkResult = await fetchInrToUsdRate(failingFetch);
      expect(networkResult.ok).toBe(false);
      expect(networkResult.error).toContain("Network offline");

      const badPayloadFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ rates: {} })
      });
      const payloadResult = await fetchInrToUsdRate(badPayloadFetch);
      expect(payloadResult.ok).toBe(false);
      expect(payloadResult.error).toContain("Invalid exchange rate");
    });
  });
});
