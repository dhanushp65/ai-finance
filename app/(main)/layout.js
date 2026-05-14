import React from "react";
import { Chatbot } from "@/components/chatbot";
import { CurrencyProvider } from "@/context/currency-context";
import { getUserCurrency } from "@/actions/currency";

const MainLayout = async ({ children }) => {
  let userCurrency = "INR";
  try {
    userCurrency = await getUserCurrency();
  } catch {
    // Default to INR
  }

  return (
    <CurrencyProvider initialCurrency={userCurrency}>
      <div className="container mx-auto my-32">{children}</div>
      <Chatbot />
    </CurrencyProvider>
  );
};

export default MainLayout;