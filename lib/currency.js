const CURRENCIES = {
  INR: { symbol: "\u20B9", name: "Indian Rupee", code: "INR" },
};

export function formatCurrency(amount, currency = "INR") {
  const curr = CURRENCIES[currency] || CURRENCIES.INR;
  return `${curr.symbol}${Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export { CURRENCIES };
