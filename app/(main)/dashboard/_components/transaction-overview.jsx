"use client";

import { useMemo, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import { format } from "date-fns";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/context/language-context";

const COLORS = [
  "#FF6B6B",
  "#4ECDC4",
  "#45B7D1",
  "#96CEB4",
  "#FFEEAD",
  "#D4A5A5",
  "#9FA8DA",
];

export function DashboardOverview({ accounts, transactions }) {
  const { t, language } = useLanguage();
  const tf = (key, fallback) => {
    const translated = t(key);
    if (translated) return translated;
    return language === "en" ? fallback : "";
  };
  const [selectedAccountId, setSelectedAccountId] = useState(
    accounts.find((a) => a.isDefault)?.id || accounts[0]?.id
  );
  const [upiSearch, setUpiSearch] = useState("");

  const normalizedUpiSearch = upiSearch.trim().toLowerCase();

  const accountTransactions = transactions.filter(
    (entry) => entry.accountId === selectedAccountId
  );

  const recentTransactions = accountTransactions
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  const currentDate = new Date();

  const currentMonthExpenses = accountTransactions.filter((entry) => {
    const transactionDate = new Date(entry.date);

    return (
      entry.type === "EXPENSE" &&
      transactionDate.getMonth() === currentDate.getMonth() &&
      transactionDate.getFullYear() === currentDate.getFullYear()
    );
  });

  const expensesByCategory = currentMonthExpenses.reduce((acc, entry) => {
    const category = entry.category;

    if (!acc[category]) {
      acc[category] = 0;
    }

    acc[category] += entry.amount;
    return acc;
  }, {});

  const pieChartData = Object.entries(expensesByCategory).map(
    ([category, amount]) => ({
      name: category,
      value: amount,
    })
  );

  const upiMatchedTransactions = useMemo(() => {
    if (!normalizedUpiSearch) return [];

    return transactions
      .filter((entry) => (entry.upiId || "").toLowerCase() === normalizedUpiSearch)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [transactions, normalizedUpiSearch]);

  const upiIncomeTotal = upiMatchedTransactions
    .filter((entry) => entry.type === "INCOME")
    .reduce((sum, entry) => sum + entry.amount, 0);

  const upiExpenseTotal = upiMatchedTransactions
    .filter((entry) => entry.type === "EXPENSE")
    .reduce((sum, entry) => sum + entry.amount, 0);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-normal">
            UPI Income & Expense Tracker
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Enter your UPI ID to track complete income and expense history.
            </p>
            <Input
              placeholder="name@bank"
              value={upiSearch}
              onChange={(event) => setUpiSearch(event.target.value)}
            />
          </div>

          {normalizedUpiSearch && (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border bg-emerald-50 p-3">
                  <p className="text-xs text-emerald-700">Total Income</p>
                  <p className="text-lg font-semibold text-emerald-700">
                    +{formatCurrency(upiIncomeTotal)}
                  </p>
                </div>
                <div className="rounded-lg border bg-rose-50 p-3">
                  <p className="text-xs text-rose-700">Total Expense</p>
                  <p className="text-lg font-semibold text-rose-700">
                    -{formatCurrency(upiExpenseTotal)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium">UPI Transaction History</p>
                {upiMatchedTransactions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No transaction history found for this UPI ID yet.
                  </p>
                ) : (
                  upiMatchedTransactions.slice(0, 8).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {entry.description || "UPI Transaction"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(entry.date), "PP")}
                        </p>
                      </div>
                      <p
                        className={cn(
                          "text-sm font-semibold",
                          entry.type === "INCOME" ? "text-emerald-700" : "text-rose-700"
                        )}
                      >
                        {entry.type === "INCOME" ? "+" : "-"}
                        {formatCurrency(entry.amount)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-base font-normal">
              {tf("transactions_tracked", "Recent Transactions")}
            </CardTitle>

            <Select
              value={selectedAccountId}
              onValueChange={setSelectedAccountId}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder={tf("select_account", "Select account")} />
              </SelectTrigger>

              <SelectContent>
                {accounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardHeader>

          <CardContent>
            <div className="space-y-4">
              {recentTransactions.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">
                  {tf("no_recent_transactions", "No recent transactions")}
                </p>
              ) : (
                recentTransactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {transaction.description || tf("untitled_transaction", "Untitled Transaction")}
                      </p>

                      <p className="text-sm text-muted-foreground">
                        {format(new Date(transaction.date), "PP")}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          "flex items-center",
                          transaction.type === "EXPENSE"
                            ? "text-red-500"
                            : "text-green-500"
                        )}
                      >
                        {transaction.type === "EXPENSE" ? (
                          <ArrowDownRight className="mr-1 h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="mr-1 h-4 w-4" />
                        )}

                        {formatCurrency(transaction.amount)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-normal">
              {tf("analytics_title", "Monthly Expense Breakdown")}
            </CardTitle>
          </CardHeader>

          <CardContent className="p-0 pb-5">
            {pieChartData.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">
                {tf("no_expenses_this_month", "No expenses this month")}
              </p>
            ) : (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="value"
                      label={({ name, value }) =>
                        `${name}: ${formatCurrency(value)}`
                      }
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={(value) => formatCurrency(value)}
                      contentStyle={{
                        backgroundColor: "hsl(var(--popover))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "var(--radius)",
                      }}
                    />

                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
