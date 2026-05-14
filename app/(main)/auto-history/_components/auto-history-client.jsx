"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import {
  Smartphone, ShieldCheck, History, ArrowUpRight, ArrowDownRight,
  Search, Loader2, TrendingUp, TrendingDown, Wallet, Hash,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/currency";
import { categoryColors } from "@/data/categories";
import { getAutoHistory } from "@/actions/auto-history";
import { useLanguage } from "@/context/language-context";

export function AutoHistoryClient() {
  const { t, language } = useLanguage();
  const tf = (key, fallback) => {
    const translated = t(key);
    return translated && translated !== key ? translated : fallback;
  };

  // Flow state: "input" | "otp" | "history"
  const [step, setStep] = useState("input");
  const [contactInput, setContactInput] = useState("");
  const [otp, setOtp] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpExpiresIn, setOtpExpiresIn] = useState(0);
  const [resendIn, setResendIn] = useState(0);

  // History state
  const [loading, setLoading] = useState(false);
  const [historyData, setHistoryData] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const isValidUpi = (v) => /^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(v || "");
  const isValidMobile = (v) => /^[6-9]\d{9}$/.test(v || "");
  const normalizeMobile = (v) => {
    const d = (v || "").replace(/\D/g, "");
    if (d.length === 10) return d;
    if (d.length === 12 && d.startsWith("91")) return d.slice(2);
    return null;
  };

  // Countdown timers
  useEffect(() => {
    if (otpExpiresIn <= 0) return;
    const t = setInterval(() => setOtpExpiresIn((p) => (p > 0 ? p - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [otpExpiresIn]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setInterval(() => setResendIn((p) => (p > 0 ? p - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [resendIn]);

  const formatSec = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  // Send OTP
  const handleSendOtp = async () => {
    const mobile = normalizeMobile(contactInput);
    if (!mobile && !isValidUpi(contactInput)) {
      toast.error("Enter a valid UPI ID or 10-digit mobile number");
      return;
    }
    if (!mobile) {
      toast.error("Enter a valid mobile number to receive OTP");
      return;
    }
    try {
      setSendingOtp(true);
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: mobile }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        toast.error(data?.error || "Failed to send OTP");
        return;
      }
      setOtp("");
      setOtpExpiresIn(120);
      setResendIn(30);
      setStep("otp");
      toast.success("OTP sent successfully!");
    } catch (err) {
      toast.error(err?.message || "Unable to send OTP");
    } finally {
      setSendingOtp(false);
    }
  };

  // Verify OTP
  const handleVerifyOtp = async () => {
    const mobile = normalizeMobile(contactInput);
    if (!mobile) { toast.error("Invalid mobile number"); return; }
    if (otpExpiresIn <= 0) { toast.error("OTP expired. Please resend."); return; }
    if (otp.length !== 6) { toast.error("Enter a valid 6-digit OTP"); return; }
    try {
      setVerifyingOtp(true);
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: mobile, code: otp }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        toast.error(data?.error || "Invalid OTP");
        return;
      }
      toast.success("OTP verified! Fetching your history...");
      setStep("history");
      fetchHistory();
    } catch (err) {
      toast.error(err?.message || "Unable to verify OTP");
    } finally {
      setVerifyingOtp(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    const mobile = normalizeMobile(contactInput);
    if (!mobile) return;
    try {
      setSendingOtp(true);
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: mobile }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        toast.error(data?.error || "Failed to resend OTP");
        return;
      }
      setOtp("");
      setOtpExpiresIn(120);
      setResendIn(30);
      toast.success("OTP re-sent!");
    } catch (err) {
      toast.error(err?.message || "Unable to resend OTP");
    } finally {
      setSendingOtp(false);
    }
  };

  // Fetch transaction history
  const fetchHistory = async () => {
    try {
      setLoading(true);
      const result = await getAutoHistory(
        isValidUpi(contactInput) ? contactInput : contactInput
      );
      if (result?.success) {
        setHistoryData(result.data);
      }
    } catch (err) {
      toast.error(err?.message || "Failed to fetch history");
    } finally {
      setLoading(false);
    }
  };

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    if (!historyData?.transactions) return [];
    let result = [...historyData.transactions];
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      result = result.filter(
        (t) =>
          t.description?.toLowerCase().includes(s) ||
          t.category?.toLowerCase().includes(s) ||
          t.accountName?.toLowerCase().includes(s)
      );
    }
    if (typeFilter !== "ALL") {
      result = result.filter((t) => t.type === typeFilter);
    }
    return result;
  }, [historyData, searchTerm, typeFilter]);

  // STEP 1: Input
  if (step === "input") {
    return (
      <div className="max-w-lg mx-auto">
        <Card className="border-2 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-emerald-500" />
          <CardHeader className="text-center pb-2">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-emerald-100">
              <Smartphone className="h-8 w-8 text-blue-600" />
            </div>
            <CardTitle className="text-xl">Authenticate to View History</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Enter your mobile number or UPI ID to verify your identity and access your complete transaction history.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Mobile Number or UPI ID</label>
              <Input
                value={contactInput}
                onChange={(e) => setContactInput(e.target.value.trim())}
                placeholder="9876543210 or name@bank"
                className="h-11"
              />
              <p className="text-xs text-muted-foreground">
                We&apos;ll send a 6-digit OTP to verify your identity.
              </p>
            </div>
            <Button
              className="w-full h-11 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              disabled={sendingOtp || (!isValidMobile(contactInput) && !isValidUpi(contactInput))}
              onClick={handleSendOtp}
            >
              {sendingOtp ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Sending OTP...</>
              ) : (
                "Send OTP"
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Feature highlights */}
        <div className="grid grid-cols-3 gap-3 mt-6">
          {[
            { icon: ShieldCheck, label: "Secure OTP", color: "text-emerald-600" },
            { icon: History, label: "Full History", color: "text-blue-600" },
            { icon: TrendingUp, label: "Smart Insights", color: "text-purple-600" },
          ].map((f) => (
            <div key={f.label} className="flex flex-col items-center gap-1.5 rounded-lg border p-3 bg-slate-50">
              <f.icon className={cn("h-5 w-5", f.color)} />
              <span className="text-xs font-medium text-muted-foreground">{f.label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // STEP 2: OTP Verification
  if (step === "otp") {
    return (
      <div className="max-w-lg mx-auto">
        <Card className="border-2 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-purple-500 via-emerald-500 to-blue-500" />
          <CardHeader className="text-center pb-2">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-purple-100 to-emerald-100">
              <ShieldCheck className="h-8 w-8 text-purple-600" />
            </div>
            <CardTitle className="text-xl">Verify OTP</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Enter the 6-digit code sent to your mobile number.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">6-Digit OTP</label>
              <Input
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
                placeholder="Enter OTP"
                className="h-11 text-center text-lg tracking-[0.5em] font-mono"
                maxLength={6}
              />
              <p className="text-xs text-muted-foreground text-center">
                {otpExpiresIn > 0
                  ? `OTP expires in ${formatSec(otpExpiresIn)}`
                  : "OTP expired. Please resend."}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                disabled={resendIn > 0 || sendingOtp}
                onClick={handleResendOtp}
              >
                {sendingOtp ? "Sending..." : resendIn > 0 ? `Resend in ${resendIn}s` : "Resend OTP"}
              </Button>
              <Button
                className="flex-1 bg-gradient-to-r from-purple-600 to-emerald-600 hover:from-purple-700 hover:to-emerald-700"
                disabled={verifyingOtp || otp.length !== 6 || otpExpiresIn <= 0}
                onClick={handleVerifyOtp}
              >
                {verifyingOtp ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Verifying...</>
                ) : (
                  "Verify & Continue"
                )}
              </Button>
            </div>
            <Button variant="ghost" className="w-full text-sm" onClick={() => setStep("input")}>
              ← Change number
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // STEP 3: History Dashboard
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-purple-600" />
        <p className="text-muted-foreground">Fetching your transaction history...</p>
      </div>
    );
  }

  if (!historyData) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">No data available. Please try again.</p>
        <Button className="mt-4" onClick={() => setStep("input")}>Start Over</Button>
      </div>
    );
  }

  const { summary, monthlyData } = historyData;

  return (
    <div className="space-y-6">
      {/* Verified badge */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 gap-1.5 px-3 py-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified: {contactInput}
          </Badge>
        </div>
        <Button variant="outline" size="sm" onClick={() => { setStep("input"); setHistoryData(null); }}>
          Change Account
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Income", value: summary.totalIncome, icon: TrendingUp, color: "emerald", prefix: "+" },
          { label: "Total Expenses", value: summary.totalExpense, icon: TrendingDown, color: "rose", prefix: "-" },
          { label: "Net Balance", value: summary.netBalance, icon: Wallet, color: summary.netBalance >= 0 ? "blue" : "red", prefix: "" },
          { label: "Transactions", value: summary.transactionCount, icon: Hash, color: "purple", isCount: true },
        ].map((card) => (
          <Card key={card.label} className="overflow-hidden">
            <div className={`h-1 bg-${card.color}-500`} />
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-muted-foreground">{card.label}</span>
                <card.icon className={`h-4 w-4 text-${card.color}-500`} />
              </div>
              <p className={cn("text-xl font-bold", card.color === "emerald" && "text-emerald-600", card.color === "rose" && "text-rose-600", card.color === "blue" && "text-blue-600", card.color === "purple" && "text-purple-600", card.color === "red" && "text-red-600")}>
                {card.isCount ? card.value : `${card.prefix}${formatCurrency(Math.abs(card.value))}`}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Monthly Chart */}
      {monthlyData && monthlyData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-normal">Income vs Expenses (Monthly)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <ReTooltip
                    formatter={(value) => formatCurrency(value)}
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search transactions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Types</SelectItem>
            <SelectItem value="INCOME">Income Only</SelectItem>
            <SelectItem value="EXPENSE">Expense Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Transaction List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-normal">
            Transaction History ({filteredTransactions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredTransactions.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No transactions found.</p>
          ) : (
            <div className="space-y-2">
              {filteredTransactions.slice(0, 50).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between rounded-lg border p-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                      tx.type === "INCOME" ? "bg-emerald-100" : "bg-rose-100"
                    )}>
                      {tx.type === "INCOME" ? (
                        <ArrowUpRight className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <ArrowDownRight className="h-4 w-4 text-rose-600" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {tx.description || "Transaction"}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(tx.date), "PP")}
                        </span>
                        <span
                          style={{ background: categoryColors[tx.category] || "#94a3b8" }}
                          className="px-1.5 py-0.5 rounded text-white text-[10px] capitalize"
                        >
                          {tx.category}
                        </span>
                        <span className="text-xs text-muted-foreground">{tx.accountName}</span>
                      </div>
                    </div>
                  </div>
                  <p className={cn(
                    "text-sm font-semibold whitespace-nowrap ml-3",
                    tx.type === "INCOME" ? "text-emerald-600" : "text-rose-600"
                  )}>
                    {tx.type === "INCOME" ? "+" : "-"}{formatCurrency(tx.amount)}
                  </p>
                </div>
              ))}
              {filteredTransactions.length > 50 && (
                <p className="text-center text-xs text-muted-foreground pt-2">
                  Showing 50 of {filteredTransactions.length} transactions
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
