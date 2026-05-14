"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function updateUserCurrency(currency) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.update({
      where: { clerkUserId: userId },
      data: { currency },
    });

    revalidatePath("/dashboard");
    return { success: true, currency: user.currency };
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getUserCurrency() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      select: { currency: true },
    });

    return user?.currency || "INR";
  } catch (error) {
    throw new Error(error.message);
  }
}