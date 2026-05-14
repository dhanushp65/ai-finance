"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";

const INR_RATE = 83;

function formatINR(amount) {
  return "\u20b9" + (amount * INR_RATE).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export async function sendChatMessage(messages, language = "en") {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) {
      await db.user.create({
        data: {
          clerkUserId: userId,
          name: "User",
          imageUrl: "",
          email: `user_${userId.slice(0, 10)}@example.com`,
        },
      });

      return { success: false, message: "Your account was just created. Try your question again!" };
    }

    const [accounts, transactions, budgets] = await Promise.all([
      db.account.findMany({
        where: { userId: user.id },
        select: {
          name: true,
          balance: true,
          type: true,
          isDefault: true,
        },
      }),
      db.transaction.findMany({
        where: { userId: user.id },
        select: {
          amount: true,
          type: true,
          category: true,
          description: true,
          date: true,
        },
        orderBy: { date: "desc" },
        take: 50,
      }),
      db.budget.findMany({
        where: { userId: user.id },
        select: {
          amount: true,
          lastAlertSent: true,
        },
      }),
    ]);

    const formattedAccounts = accounts.map(function (a) {
      return {
        name: a.name,
        balance: formatINR(a.balance.toNumber()),
        type: a.type,
        isDefault: a.isDefault,
      };
    });

    const formattedTransactions = transactions.map(function (t) {
      return {
        amount: formatINR(t.amount.toNumber()),
        type: t.type,
        category: t.category,
        description: t.description,
        date: t.date.toISOString().split("T")[0],
      };
    });

    const formattedBudgets = budgets.map(function (b) {
      return {
        amount: formatINR(b.amount.toNumber()),
        lastAlertSent: b.lastAlertSent ? b.lastAlertSent.toISOString().split("T")[0] : "Not set",
      };
    });

    const userMessages = Array.isArray(messages)
      ? messages.filter((m) => m && m.role && typeof m.content === "string")
      : [];

    const languageNames = {
      en: "English",
      hi: "Hindi",
      ta: "Tamil",
      te: "Telugu",
      bn: "Bengali",
      mr: "Marathi",
      gu: "Gujarati",
      kn: "Kannada",
      ml: "Malayalam",
      pa: "Punjabi",
      ur: "Urdu",
      or: "Odia",
      as: "Assamese",
    };

    const selectedLanguageCode = typeof language === "string" ? language : "en";
    const selectedLanguage = languageNames[selectedLanguageCode] || "English";

    const systemPrompt =
      "You are Welth AI, a helpful financial assistant for the Welth finance platform.\n" +
      "You help users with their personal finance questions - including accounts, transactions, budgets, spending patterns, and financial advice.\n\n" +
      "Current user financial data:\n" +
      "- Accounts: " + JSON.stringify(formattedAccounts) + "\n" +
      "- Recent Transactions: " + JSON.stringify(formattedTransactions) + "\n" +
      "- Budgets: " + JSON.stringify(formattedBudgets) + "\n\n" +
      "Guidelines:\n" +
      "1. Only answer questions related to finance, accounts, budgets, and spending\n" +
      "2. If asked non-finance questions, politely redirect to finance topics\n" +
      "3. Be concise and helpful\n" +
      "4. Use the user's actual financial data when answering\n" +
      "5. Always use Indian Rupees (\u20b9) for currency, not dollars\n" +
      "6. Don't make up data that isn't provided\n" +
      `7. Respond in ${selectedLanguage}. If user message is mixed language, still prioritize ${selectedLanguage}\n\n` +
      "Please give helpful answers based on the financial data above.";

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey || !apiKey.startsWith("sk-or-v1-")) {
      throw new Error("OpenRouter API key is not configured. Please add a valid key to .env");
    }

    const candidateModels = [
      "openrouter/auto",
      "meta-llama/llama-3.1-8b-instruct:free",
      "mistralai/mistral-7b-instruct:free",
      "google/gemma-2-9b-it:free",
    ];

    let text = "";
    let lastError = "";

    for (const model of candidateModels) {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
          "X-Title": "Welth AI",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            ...userMessages.slice(-10),
          ],
          max_tokens: 700,
          temperature: 0.3,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        lastError = errorData.error?.message || `OpenRouter API error: ${response.status}`;
        continue;
      }

      const data = await response.json();
      text = data.choices?.[0]?.message?.content?.trim() || "";
      if (text) break;
    }

    if (!text) {
      throw new Error(lastError || "No response from AI");
    }

    return { success: true, message: text };
  } catch (error) {
    console.error("Error in chat:", error);
    return { success: false, message: "Error: " + error.message };
  }
}
