"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";
import aj from "@/lib/arcjet";
import { request } from "@arcjet/next";

const serializeAmount = (obj) => ({
  ...obj,
  amount: obj.amount.toNumber(),
});

/**
 * Fetch transaction history for the authenticated user.
 * Optionally filter by UPI ID if provided.
 */
export async function getAutoHistory(identifier) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    // Rate limiting via ArcJet
    try {
      const req = await request();
      const decision = await aj.protect(req, {
        userId,
        requested: 1,
      });

      if (decision.isDenied()) {
        if (decision.reason.isRateLimit()) {
          throw new Error("Too many requests. Please try again later.");
        }
        throw new Error("Request blocked");
      }
    } catch (arcjetError) {
      // If ArcJet is not configured, continue without rate limiting
      if (!arcjetError.message.includes("Too many") && !arcjetError.message.includes("blocked")) {
        console.warn("ArcJet not configured, skipping rate limit check");
      } else {
        throw arcjetError;
      }
    }

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) {
      throw new Error("User not found");
    }

    // Build query filter
    const whereClause = { userId: user.id };

    // If identifier looks like a UPI ID, filter by it
    const isUpi = /^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(identifier || "");
    if (isUpi && identifier) {
      whereClause.upiId = identifier.toLowerCase();
    }

    // Fetch transactions
    const transactions = await db.transaction.findMany({
      where: whereClause,
      include: {
        account: {
          select: {
            name: true,
            type: true,
          },
        },
      },
      orderBy: { date: "desc" },
    });

    const serialized = transactions.map((t) => ({
      ...serializeAmount(t),
      accountName: t.account?.name || "Unknown",
      accountType: t.account?.type || "SAVINGS",
    }));

    // Calculate summary statistics
    const totalIncome = serialized
      .filter((t) => t.type === "INCOME")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = serialized
      .filter((t) => t.type === "EXPENSE")
      .reduce((sum, t) => sum + t.amount, 0);

    const netBalance = totalIncome - totalExpense;

    // Category-wise breakdown
    const categoryBreakdown = serialized.reduce((acc, t) => {
      if (!acc[t.category]) {
        acc[t.category] = { income: 0, expense: 0, count: 0 };
      }
      if (t.type === "INCOME") {
        acc[t.category].income += t.amount;
      } else {
        acc[t.category].expense += t.amount;
      }
      acc[t.category].count += 1;
      return acc;
    }, {});

    // Monthly breakdown for charts
    const monthlyBreakdown = serialized.reduce((acc, t) => {
      const date = new Date(t.date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      if (!acc[key]) {
        acc[key] = { month: key, income: 0, expense: 0 };
      }
      if (t.type === "INCOME") {
        acc[key].income += t.amount;
      } else {
        acc[key].expense += t.amount;
      }
      return acc;
    }, {});

    const monthlyData = Object.values(monthlyBreakdown)
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6); // Last 6 months

    return {
      success: true,
      data: {
        transactions: serialized,
        summary: {
          totalIncome,
          totalExpense,
          netBalance,
          transactionCount: serialized.length,
          incomeCount: serialized.filter((t) => t.type === "INCOME").length,
          expenseCount: serialized.filter((t) => t.type === "EXPENSE").length,
        },
        categoryBreakdown,
        monthlyData,
        identifier: identifier || "all",
        filterType: isUpi ? "UPI" : "MOBILE",
      },
    };
  } catch (error) {
    console.error("Error fetching auto history:", error);
    throw new Error(error.message);
  }
}
