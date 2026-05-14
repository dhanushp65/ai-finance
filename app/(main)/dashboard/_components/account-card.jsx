"use client";

import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useEffect } from "react";
import useFetch from "@/hooks/use-fetch";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { updateDefaultAccount } from "@/actions/account";
import { toast } from "sonner";
import { useCurrency } from "@/context/currency-context";
import { useLanguage } from "@/context/language-context";

export function AccountCard({ account }) {
  const { name, type, balance, id, isDefault } = account;
  const { formatCurrency } = useCurrency();
  const { t, language } = useLanguage();
  const tf = (key, fallback) => {
    const translated = t(key);
    if (translated) return translated;
    return language === "en" ? fallback : "";
  };

  const {
    loading: updateDefaultLoading,
    fn: updateDefaultFn,
    data: updatedAccount,
    error,
  } = useFetch(updateDefaultAccount);

  const handleDefaultChange = async (event) => {
    event.preventDefault(); // Prevent navigation

    if (isDefault) {
      toast.warning(tf("default_account_required", "You need atleast 1 default account"));
      return; // Don't allow toggling off the default account
    }

    await updateDefaultFn(id);
  };

  useEffect(() => {
    if (updatedAccount?.success) {
      toast.success(tf("default_account_updated", "Default account updated successfully"));
    }
  }, [updatedAccount]);

  useEffect(() => {
    if (error) {
      toast.error(error.message || tf("default_account_update_failed", "Failed to update default account"));
    }
  }, [error]);

  return (
    <Card className="hover:shadow-md transition-shadow group relative">
      <Link href={`/account/${id}`}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium capitalize">
            {name}
          </CardTitle>
          <Switch
            checked={isDefault}
            onClick={handleDefaultChange}
            disabled={updateDefaultLoading}
          />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(balance)}</div>
          <p className="text-xs text-muted-foreground">
            {`${type.charAt(0) + type.slice(1).toLowerCase()} ${tf("account", "Account")}`}
          </p>
        </CardContent>
        <CardFooter className="flex justify-between text-sm text-muted-foreground">
          <div className="flex items-center">
            <ArrowUpRight className="mr-1 h-4 w-4 text-green-500" />
            {tf("income", "Income")}
          </div>
          <div className="flex items-center">
            <ArrowDownRight className="mr-1 h-4 w-4 text-red-500" />
            {tf("expense", "Expense")}
          </div>
        </CardFooter>
      </Link>
    </Card>
  );
}
