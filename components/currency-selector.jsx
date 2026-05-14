"use client";

import { useCurrency } from "@/context/currency-context";
import { Button } from "@/components/ui/button";
import { Globe } from "lucide-react";

export function CurrencySelector() {
  const { currencies } = useCurrency();
  const currentCurrency = currencies.INR;

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        className="flex items-center gap-1 h-8 px-2"
        disabled
        aria-label="Currency fixed to INR"
      >
        <Globe className="h-4 w-4" />
        <span className="text-xs font-medium">{currentCurrency?.code}</span>
      </Button>
    </div>
  );
}
