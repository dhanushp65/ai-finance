"use client";

import { createContext, useContext, useState, useEffect } from "react";

const CURRENCIES = {
  INR: { symbol: "\u20B9", name: "Indian Rupee", code: "INR" },
};

const CurrencyContext = createContext({
  currency: "INR",
  setCurrency: () => {},
  formatCurrency: () => "",
  currencies: CURRENCIES,
});

export function CurrencyProvider({ children, initialCurrency = "INR" }) {
  const [currency, setCurrency] = useState(initialCurrency === "INR" ? "INR" : "INR");

  useEffect(() => {
    const stored = localStorage.getItem("user-currency");
    if (stored === "INR") {
      setCurrency("INR");
    }
  }, []);

  const updateCurrency = () => {
    setCurrency("INR");
    localStorage.setItem("user-currency", "INR");
  };

  const formatCurrency = (amount) => {
    return `${CURRENCIES.INR.symbol}${Number(amount).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <CurrencyContext.Provider
      value={{ currency, setCurrency: updateCurrency, formatCurrency, currencies: CURRENCIES }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
