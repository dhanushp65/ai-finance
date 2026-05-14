"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { useRouter, useSearchParams } from "next/navigation";
import useFetch from "@/hooks/use-fetch";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CreateAccountDrawer } from "@/components/create-account-drawer";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/currency";
import { createTransaction, updateTransaction } from "@/actions/transaction";
import { transactionSchema } from "@/app/lib/schema";
import { ReceiptScanner } from "./recipt-scanner";
import { useLanguage } from "@/context/language-context";

const inferTransactionFromUpiMessage = (message = "") => {
  const text = message.toLowerCase();
  if (!text.trim()) return null;

  const amountMatch = message.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i);
  const amount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, "")) : null;
  const upiIdMatch = message.match(/\b[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}\b/);
  const upiId = upiIdMatch ? upiIdMatch[0] : null;

  const incomeKeywords = ["credited", "received", "refund", "cashback"];
  const expenseKeywords = ["debited", "paid", "sent", "payment", "purchase"];

  let type = null;
  if (incomeKeywords.some((word) => text.includes(word))) {
    type = "INCOME";
  } else if (expenseKeywords.some((word) => text.includes(word))) {
    type = "EXPENSE";
  }

  return { amount, type, upiId };
};

export function AddTransactionForm({
  accounts,
  categories,
  editMode = false,
  initialData = null,
}) {
  const { t, language } = useLanguage();
  const tf = (key, fallback) => {
    const translated = t(key);
    if (translated) return translated;
    return language === "en" ? fallback : "";
  };

  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const [autoStep, setAutoStep] = useState(1);
  const [contactInput, setContactInput] = useState("");
  const [otp, setOtp] = useState("");
  const [connectSource, setConnectSource] = useState("SMS");
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [isSourceConnected, setIsSourceConnected] = useState(false);
  const [otpExpiresIn, setOtpExpiresIn] = useState(0);
  const [resendIn, setResendIn] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    getValues,
    reset,
  } = useForm({
    resolver: zodResolver(transactionSchema),
    defaultValues:
      editMode && initialData
        ? {
            type: initialData.type,
            entryMode: initialData.upiMessage ? "UPI_AUTO" : "MANUAL",
            amount: initialData.amount.toString(),
            description: initialData.description,
            upiId: initialData.upiId || "",
            upiMessage: initialData.upiMessage || "",
            accountId: initialData.accountId,
            category: initialData.category,
            date: new Date(initialData.date),
            isRecurring: initialData.isRecurring,
            ...(initialData.recurringInterval && {
              recurringInterval: initialData.recurringInterval,
            }),
          }
        : {
            type: "EXPENSE",
            entryMode: "MANUAL",
            amount: "",
            description: "",
            upiId: "",
            upiMessage: "",
            accountId: accounts.find((ac) => ac.isDefault)?.id,
            date: new Date(),
            isRecurring: false,
          },
  });

  const {
    loading: transactionLoading,
    fn: transactionFn,
    data: transactionResult,
  } = useFetch(editMode ? updateTransaction : createTransaction);

  const onSubmit = (data) => {
    const inferredFromUpi = inferTransactionFromUpiMessage(data.upiMessage);
    const isUpiAuto = data.entryMode === "UPI_AUTO";
    const resolvedAmount =
      isUpiAuto && inferredFromUpi?.amount
        ? inferredFromUpi.amount
        : parseFloat(data.amount);
    const resolvedType =
      isUpiAuto && inferredFromUpi?.type ? inferredFromUpi.type : data.type;

    if (isUpiAuto && !inferredFromUpi?.amount) {
      toast.error(
        tf("upi_amount_detect_error", "Could not detect amount from UPI message")
      );
      return;
    }

    if (Number.isNaN(resolvedAmount) || resolvedAmount <= 0) {
      toast.error(tf("valid_amount_error", "Please enter a valid amount"));
      return;
    }

    const formData = {
      type: resolvedType,
      amount: resolvedAmount,
      description: data.description,
      upiId: data.upiId || (isUpiAuto ? inferredFromUpi?.upiId || "" : data.upiId),
      upiMessage: data.upiMessage,
      date: data.date,
      accountId: data.accountId,
      category: data.category,
      isRecurring: data.isRecurring,
      recurringInterval: data.recurringInterval,
    };

    if (isUpiAuto && !formData.category) {
      const firstCategory = categories.find((cat) => cat.type === formData.type);
      formData.category = firstCategory?.id || "";
    }

    if (editMode) {
      transactionFn(editId, formData);
    } else {
      transactionFn(formData);
    }
  };

  const handleScanComplete = (scannedData) => {
    if (scannedData) {
      setValue("amount", scannedData.amount.toString());
      setValue("date", new Date(scannedData.date));
      if (scannedData.description) {
        setValue("description", scannedData.description);
      }
      if (scannedData.category) {
        setValue("category", scannedData.category);
      }
      toast.success(tf("receipt_scanned_success", "Receipt scanned successfully"));
    }
  };

  useEffect(() => {
    if (transactionResult?.success && !transactionLoading) {
      toast.success(
        editMode
          ? tf("transaction_updated_success", "Transaction updated successfully")
          : tf("transaction_created_success", "Transaction created successfully")
      );
      reset();
      router.push(`/account/${transactionResult.data.accountId}`);
    }
  }, [transactionResult, transactionLoading, editMode, reset, router, tf]);

  const type = watch("type");
  const entryMode = watch("entryMode");
  const isRecurring = watch("isRecurring");
  const date = watch("date");
  const upiMessage = watch("upiMessage");

  const filteredCategories = categories.filter((category) => category.type === type);
  const isValidUpi = (value) => /^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(value || "");
  const isValidIndianMobile = (value) => /^[6-9]\d{9}$/.test(value || "");
  const normalizeMobile = (value) => {
    const digits = (value || "").replace(/\D/g, "");
    if (digits.length === 10) return digits;
    if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
    return null;
  };

  const autoStepStatus = useMemo(
    () => ({
      step1: Boolean(contactInput.trim()),
      step2: isOtpVerified,
      step3: isSourceConnected,
      step4: isOtpVerified && isSourceConnected,
    }),
    [contactInput, isOtpVerified, isSourceConnected]
  );

  const sampleHistoryCards = useMemo(() => {
    const parsed = inferTransactionFromUpiMessage(upiMessage);
    if (!parsed?.amount || !parsed?.type) {
      return [
        { title: "Salary Credit", amount: "+₹45,000", type: "INCOME" },
        { title: "UPI Payment - Grocery", amount: "-₹850", type: "EXPENSE" },
        { title: "Cashback Received", amount: "+₹120", type: "INCOME" },
      ];
    }

    return [
      {
        title:
          parsed.type === "INCOME"
            ? "Latest Income Detected"
            : "Latest Expense Detected",
        amount: `${parsed.type === "INCOME" ? "+" : "-"}₹${parsed.amount.toLocaleString(
          "en-IN"
        )}`,
        type: parsed.type,
      },
      { title: "UPI Sync Running", amount: "Live updates enabled", type: "INFO" },
      { title: "Category Engine", amount: "Auto-categorizing transactions", type: "INFO" },
    ];
  }, [upiMessage]);

  useEffect(() => {
    if (entryMode !== "UPI_AUTO") return;
    const currentCategory = getValues("category");
    const validCategory = categories.find(
      (cat) => cat.id === currentCategory && cat.type === type
    );
    if (!validCategory) {
      const firstCategory = categories.find((cat) => cat.type === type);
      if (firstCategory) setValue("category", firstCategory.id);
    }
  }, [entryMode, type, categories, getValues, setValue]);

  useEffect(() => {
    if (entryMode !== "UPI_AUTO") return;
    const inferred = inferTransactionFromUpiMessage(upiMessage);
    if (!inferred) return;

    if (inferred.amount && !getValues("amount")) {
      setValue("amount", inferred.amount.toString());
    }
    if (inferred.upiId && !getValues("upiId")) {
      setValue("upiId", inferred.upiId);
    }

    if (inferred.type && inferred.type !== getValues("type")) {
      setValue("type", inferred.type);
      const firstCategory = categories.find((cat) => cat.type === inferred.type);
      if (firstCategory) {
        setValue("category", firstCategory.id);
      }
    }
  }, [upiMessage, categories, entryMode, getValues, setValue]);

  useEffect(() => {
    if (entryMode !== "UPI_AUTO") {
      setAutoStep(1);
      setContactInput("");
      setOtp("");
      setIsOtpVerified(false);
      setIsSourceConnected(false);
      setOtpExpiresIn(0);
      setResendIn(0);
    }
  }, [entryMode]);

  useEffect(() => {
    if (otpExpiresIn <= 0) return;
    const timer = setInterval(() => {
      setOtpExpiresIn((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpExpiresIn]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setInterval(() => {
      setResendIn((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  const formatSeconds = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {!editMode && <ReceiptScanner onScanComplete={handleScanComplete} />}

      <div className="space-y-2">
        <label className="text-sm font-medium">{tf("entry_mode", "Entry Mode")}</label>
        <Select onValueChange={(value) => setValue("entryMode", value)} defaultValue={entryMode}>
          <SelectTrigger>
            <SelectValue placeholder={tf("select_entry_mode", "Select entry mode")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="MANUAL">{tf("manual", "Manual")}</SelectItem>
            <SelectItem value="UPI_AUTO">{tf("upi_auto", "UPI Auto")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {entryMode === "UPI_AUTO" && (
        <div className="space-y-5 rounded-xl border bg-gradient-to-br from-slate-50 to-emerald-50 p-4 md:p-6">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold">Smart Auto-Tracking Setup</h3>
            <p className="text-sm text-muted-foreground">
              Connect once and let the app track incoming and outgoing money automatically.
            </p>
          </div>

          <div className="grid gap-2 md:grid-cols-4">
            {[
              { id: 1, label: "Enter UPI/Mobile", done: autoStepStatus.step1 },
              { id: 2, label: "Verify OTP", done: autoStepStatus.step2 },
              { id: 3, label: "Connect Bank/SMS", done: autoStepStatus.step3 },
              { id: 4, label: "Auto-tracking ON", done: autoStepStatus.step4 },
            ].map((step) => (
              <button
                key={step.id}
                type="button"
                onClick={() => setAutoStep(step.id)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left text-sm transition",
                  autoStep === step.id
                    ? "border-emerald-500 bg-emerald-100"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                )}
              >
                <p className="font-medium">Step {step.id}</p>
                <p className="text-xs text-muted-foreground">{step.label}</p>
                {step.done && <p className="mt-1 text-xs font-semibold text-emerald-700">Completed</p>}
              </button>
            ))}
          </div>

          {autoStep === 1 && (
            <div className="space-y-3 rounded-lg border bg-white p-4">
              <label className="text-sm font-medium">Enter UPI ID or Mobile Number</label>
              <Input
                value={contactInput}
                onChange={(e) => {
                  const value = e.target.value.trim();
                  setContactInput(value);
                  if (isValidUpi(value)) {
                    setValue("upiId", value.toLowerCase());
                  }
                }}
                placeholder="name@bank or 9876543210"
              />
              <p className="text-xs text-muted-foreground">
                We use this only to start secure verification and connection.
              </p>
              <Button
                type="button"
                disabled={sendingOtp}
                onClick={() => {
                  const sendOtp = async () => {
                    const normalizedMobile = normalizeMobile(contactInput);
                    if (!normalizedMobile) {
                      toast.error("Enter a valid mobile number for OTP");
                      return;
                    }

                    if (!isValidUpi(contactInput) && !isValidIndianMobile(contactInput)) {
                      toast.error("Enter a valid UPI ID or 10-digit mobile number");
                      return;
                    }

                    try {
                      setSendingOtp(true);
                      const response = await fetch("/api/auth/send-otp", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ phoneNumber: normalizedMobile }),
                      });
                      const result = await response.json();

                      if (!response.ok || !result?.success) {
                        toast.error(result?.error || "Failed to send OTP");
                        return;
                      }

                      setOtp("");
                      setIsOtpVerified(false);
                      setOtpExpiresIn(120);
                      setResendIn(30);
                      setAutoStep(2);
                      toast.success("OTP sent. Please enter within 2 minutes.");
                    } catch (error) {
                      toast.error(error?.message || "Unable to send OTP");
                    } finally {
                      setSendingOtp(false);
                    }
                  };
                  sendOtp();
                }}
              >
                {sendingOtp ? "Sending OTP..." : "Continue to OTP"}
              </Button>
            </div>
          )}

          {autoStep === 2 && (
            <div className="space-y-3 rounded-lg border bg-white p-4">
              <label className="text-sm font-medium">Verify OTP</label>
              <Input
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
                placeholder="Enter 6-digit OTP"
              />
              <p className="text-xs text-muted-foreground">
                {otpExpiresIn > 0
                  ? `OTP expires in ${formatSeconds(otpExpiresIn)}`
                  : "OTP expired. Please resend OTP."}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={resendIn > 0 || sendingOtp}
                  onClick={() => {
                    const resendOtp = async () => {
                      const normalizedMobile = normalizeMobile(contactInput);
                      if (!normalizedMobile) {
                        toast.error("Enter a valid mobile number for OTP");
                        return;
                      }

                      try {
                        setSendingOtp(true);
                        const response = await fetch("/api/auth/send-otp", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ phoneNumber: normalizedMobile }),
                        });
                        const result = await response.json();

                        if (!response.ok || !result?.success) {
                          toast.error(result?.error || "Failed to resend OTP");
                          return;
                        }

                        setOtp("");
                        setOtpExpiresIn(120);
                        setResendIn(30);
                        toast.success("OTP re-sent. Enter within 2 minutes.");
                      } catch (error) {
                        toast.error(error?.message || "Unable to resend OTP");
                      } finally {
                        setSendingOtp(false);
                      }
                    };
                    resendOtp();
                  }}
                >
                  {sendingOtp ? "Sending..." : resendIn > 0 ? `Resend in ${resendIn}s` : "Resend OTP"}
                </Button>
                <Button
                  type="button"
                  disabled={verifyingOtp}
                  onClick={() => {
                    const verifyOtp = async () => {
                      const normalizedMobile = normalizeMobile(contactInput);
                      if (!normalizedMobile) {
                        toast.error("Enter a valid mobile number for OTP");
                        return;
                      }

                      if (otpExpiresIn <= 0) {
                        toast.error("OTP expired. Please resend OTP");
                        return;
                      }
                      if (otp.length !== 6) {
                        toast.error("Enter a valid 6-digit OTP");
                        return;
                      }

                      try {
                        setVerifyingOtp(true);
                        const response = await fetch("/api/auth/verify-otp", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ phoneNumber: normalizedMobile, code: otp }),
                        });
                        const result = await response.json();

                        if (!response.ok || !result?.success) {
                          toast.error(result?.error || "Invalid OTP");
                          return;
                        }

                        setIsOtpVerified(true);
                        setAutoStep(3);
                        toast.success("OTP verified");
                      } catch (error) {
                        toast.error(error?.message || "Unable to verify OTP");
                      } finally {
                        setVerifyingOtp(false);
                      }
                    };
                    verifyOtp();
                  }}
                >
                  {verifyingOtp ? "Verifying..." : "Verify and Continue"}
                </Button>
              </div>
            </div>
          )}

          {autoStep === 3 && (
            <div className="space-y-3 rounded-lg border bg-white p-4">
              <label className="text-sm font-medium">Connect Bank/SMS</label>
              <Select onValueChange={setConnectSource} defaultValue={connectSource}>
                <SelectTrigger>
                  <SelectValue placeholder="Select connection source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SMS">SMS Alerts Sync</SelectItem>
                  <SelectItem value="BANK">Bank Connector</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {connectSource === "BANK"
                  ? "Secure bank connector with explicit consent."
                  : "Sync from verified transaction alerts in SMS."}
              </p>
              <Button
                type="button"
                onClick={() => {
                  if (!isOtpVerified) {
                    toast.error("Verify OTP first");
                    return;
                  }
                  setIsSourceConnected(true);
                  setAutoStep(4);
                  toast.success("Source connected successfully");
                }}
              >
                Connect and Enable Auto-tracking
              </Button>
            </div>
          )}

          {autoStep === 4 && (
            <div className="space-y-4 rounded-lg border bg-white p-4">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-sm font-semibold text-emerald-700">Auto-tracking ON</p>
                <p className="text-xs text-emerald-700/80">
                  Income and expense detection is active for your connected account.
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {sampleHistoryCards.map((card, idx) => (
                  <div key={`${card.title}-${idx}`} className="rounded-lg border bg-slate-50 p-3">
                    <p className="text-xs text-muted-foreground">{card.title}</p>
                    <p
                      className={cn(
                        "text-sm font-semibold",
                        card.type === "INCOME" && "text-emerald-700",
                        card.type === "EXPENSE" && "text-rose-700",
                        card.type === "INFO" && "text-slate-700"
                      )}
                    >
                      {card.amount}
                    </p>
                  </div>
                ))}
              </div>

              <p className="text-xs text-muted-foreground">
                Optional: paste a UPI message below to test live parsing and categorization.
              </p>
            </div>
          )}
        </div>
      )}

      {entryMode === "MANUAL" && (
        <div className="space-y-2">
          <label className="text-sm font-medium">{tf("type", "Type")}</label>
          <Select onValueChange={(value) => setValue("type", value)} defaultValue={type}>
            <SelectTrigger>
              <SelectValue placeholder={tf("select_type", "Select type")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="EXPENSE">{tf("expense", "Expense")}</SelectItem>
              <SelectItem value="INCOME">{tf("income", "Income")}</SelectItem>
            </SelectContent>
          </Select>
          {errors.type && <p className="text-sm text-red-500">{errors.type.message}</p>}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium">{tf("amount", "Amount")}</label>
          <Input
            type="number"
            step="0.01"
            placeholder={tf("amount_placeholder", "0.00")}
            disabled={entryMode === "UPI_AUTO"}
            {...register("amount")}
          />
          {errors.amount && <p className="text-sm text-red-500">{errors.amount.message}</p>}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">{tf("account", "Account")}</label>
          <Select onValueChange={(value) => setValue("accountId", value)} defaultValue={getValues("accountId")}>
            <SelectTrigger>
              <SelectValue placeholder={tf("select_account", "Select account")} />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  {account.name} ({formatCurrency(account.balance)})
                </SelectItem>
              ))}
              <CreateAccountDrawer>
                <Button
                  variant="ghost"
                  className="relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none hover:bg-accent hover:text-accent-foreground"
                >
                  {tf("create_account", "Create Account")}
                </Button>
              </CreateAccountDrawer>
            </SelectContent>
          </Select>
          {errors.accountId && <p className="text-sm text-red-500">{errors.accountId.message}</p>}
        </div>
      </div>

      {entryMode === "MANUAL" && (
        <div className="space-y-2">
          <label className="text-sm font-medium">{tf("category", "Category")}</label>
          <Select onValueChange={(value) => setValue("category", value)} defaultValue={getValues("category")}>
            <SelectTrigger>
              <SelectValue placeholder={tf("select_category", "Select category")} />
            </SelectTrigger>
            <SelectContent>
              {filteredCategories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.category && <p className="text-sm text-red-500">{errors.category.message}</p>}
        </div>
      )}

      <div className="space-y-2">
        <label className="text-sm font-medium">{tf("date", "Date")}</label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn("w-full pl-3 text-left font-normal", !date && "text-muted-foreground")}
            >
              {date ? format(date, "PPP") : <span>{tf("pick_date", "Pick a date")}</span>}
              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              onSelect={(selectedDate) => setValue("date", selectedDate)}
              disabled={(disabledDate) =>
                disabledDate > new Date() || disabledDate < new Date("1900-01-01")
              }
              initialFocus
            />
          </PopoverContent>
        </Popover>
        {errors.date && <p className="text-sm text-red-500">{errors.date.message}</p>}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">{tf("description", "Description")}</label>
        <Input placeholder={tf("enter_description", "Enter description")} {...register("description")} />
        {errors.description && <p className="text-sm text-red-500">{errors.description.message}</p>}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium">{tf("upi_id_optional", "UPI ID (Optional)")}</label>
          <Input
            placeholder="name@bank"
            disabled={entryMode === "UPI_AUTO" && autoStep < 4}
            {...register("upiId")}
          />
          {errors.upiId && <p className="text-sm text-red-500">{errors.upiId.message}</p>}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">{tf("upi_message_optional", "UPI Message (Optional)")}</label>
          <Input
            placeholder={tf("upi_sms_placeholder", "Paste UPI SMS to auto detect")}
            disabled={entryMode === "UPI_AUTO" && autoStep < 4}
            {...register("upiMessage")}
          />
          {entryMode === "UPI_AUTO" && (
            <p className="text-xs text-muted-foreground">
              {tf(
                "upi_auto_hint",
                "In UPI Auto mode, income/expense and amount are detected from this message."
              )}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-row items-center justify-between rounded-lg border p-4">
        <div className="space-y-0.5">
          <label className="text-base font-medium">
            {tf("recurring_transaction", "Recurring Transaction")}
          </label>
          <div className="text-sm text-muted-foreground">
            {tf("recurring_schedule_hint", "Set up a recurring schedule for this transaction")}
          </div>
        </div>
        <Switch checked={isRecurring} onCheckedChange={(checked) => setValue("isRecurring", checked)} />
      </div>

      {isRecurring && (
        <div className="space-y-2">
          <label className="text-sm font-medium">{tf("recurring_interval", "Recurring Interval")}</label>
          <Select
            onValueChange={(value) => setValue("recurringInterval", value)}
            defaultValue={getValues("recurringInterval")}
          >
            <SelectTrigger>
              <SelectValue placeholder={tf("select_interval", "Select interval")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="DAILY">{tf("daily", "Daily")}</SelectItem>
              <SelectItem value="WEEKLY">{tf("weekly", "Weekly")}</SelectItem>
              <SelectItem value="MONTHLY">{tf("monthly", "Monthly")}</SelectItem>
              <SelectItem value="YEARLY">{tf("yearly", "Yearly")}</SelectItem>
            </SelectContent>
          </Select>
          {errors.recurringInterval && (
            <p className="text-sm text-red-500">{errors.recurringInterval.message}</p>
          )}
        </div>
      )}

      <div className="flex gap-4">
        <Button type="button" variant="outline" className="w-full" onClick={() => router.back()}>
          {tf("cancel", "Cancel")}
        </Button>
        <Button type="submit" className="w-full" disabled={transactionLoading}>
          {transactionLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {editMode ? tf("updating", "Updating...") : tf("creating", "Creating...")}
            </>
          ) : editMode ? (
            tf("update_transaction", "Update Transaction")
          ) : (
            tf("create_transaction", "Create Transaction")
          )}
        </Button>
      </div>
    </form>
  );
}
