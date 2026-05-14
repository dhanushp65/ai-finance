"use client";

import { useMemo, useState } from "react";
import { formatCurrency } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function toMonthInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function normalizeDate(value) {
  return new Date(value);
}

export function MonthlyDownloads({ transactions, accountName }) {
  const [month, setMonth] = useState(toMonthInputValue());

  const monthlyTransactions = useMemo(() => {
    const [year, monthIndex] = month.split("-").map(Number);
    return transactions.filter((tx) => {
      const date = normalizeDate(tx.date);
      return (
        date.getFullYear() === year && date.getMonth() + 1 === monthIndex
      );
    });
  }, [transactions, month]);

  const summary = useMemo(() => {
    return monthlyTransactions.reduce(
      (acc, tx) => {
        if (tx.type === "INCOME") acc.income += Number(tx.amount);
        if (tx.type === "EXPENSE") acc.expense += Number(tx.amount);
        return acc;
      },
      { income: 0, expense: 0 }
    );
  }, [monthlyTransactions]);

  const net = summary.income - summary.expense;

  const downloadCsv = () => {
    const header = ["Date", "Type", "Category", "Amount", "Description"];
    const rows = monthlyTransactions.map((tx) => [
      new Date(tx.date).toISOString().slice(0, 10),
      tx.type,
      tx.category,
      Number(tx.amount).toFixed(2),
      (tx.description || "").replace(/"/g, '""'),
    ]);

    const summaryRows = [
      [],
      ["Summary"],
      ["Total Income", summary.income.toFixed(2)],
      ["Total Expense", summary.expense.toFixed(2)],
      ["Net Savings", net.toFixed(2)],
    ];

    const csv = [header, ...rows, ...summaryRows]
      .map((line) => line.map((v) => `"${String(v)}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${accountName}-${month}-report.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadPdf = () => {
    const reportRows = monthlyTransactions
      .map(
        (tx) =>
          `<tr><td>${new Date(tx.date).toISOString().slice(0, 10)}</td><td>${tx.type}</td><td>${tx.category}</td><td>${Number(tx.amount).toFixed(2)}</td><td>${tx.description || ""}</td></tr>`
      )
      .join("");

    const html = `
      <html>
        <head>
          <title>${accountName} ${month} Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
            h1 { margin: 0 0 6px; }
            p { margin: 0 0 12px; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; }
            th, td { border: 1px solid #ddd; padding: 8px; font-size: 12px; }
            th { background: #f5f5f5; text-align: left; }
          </style>
        </head>
        <body>
          <h1>Monthly Income & Expense Report</h1>
          <p><strong>Account:</strong> ${accountName}</p>
          <p><strong>Month:</strong> ${month}</p>
          <p><strong>Total Income:</strong> ${summary.income.toFixed(2)}</p>
          <p><strong>Total Expense:</strong> ${summary.expense.toFixed(2)}</p>
          <p><strong>Net Savings:</strong> ${net.toFixed(2)}</p>
          <table>
            <thead>
              <tr><th>Date</th><th>Type</th><th>Category</th><th>Amount</th><th>Description</th></tr>
            </thead>
            <tbody>${reportRows}</tbody>
          </table>
        </body>
      </html>
    `;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Download</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Month</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>
          <Button onClick={downloadCsv}>Download CSV</Button>
          <Button variant="outline" onClick={downloadPdf}>
            Download PDF
          </Button>
        </div>
        <div className="text-sm text-muted-foreground">
          Income: {formatCurrency(summary.income)} | Expense:{" "}
          {formatCurrency(summary.expense)} | Net: {formatCurrency(net)}
        </div>
      </CardContent>
    </Card>
  );
}

