import { NextResponse } from "next/server";

function normalizeIndianPhone(input = "") {
  const digits = input.replace(/\D/g, "");

  if (digits.length === 10) {
    return `+91${digits}`;
  }

  if (digits.length === 12 && digits.startsWith("91")) {
    return `+${digits}`;
  }

  if (input.startsWith("+") && digits.length >= 10) {
    return `+${digits}`;
  }

  return null;
}

export async function POST(req) {
  try {
    const body = await req.json();
    const rawPhone = body?.phoneNumber;
    const code = (body?.code || "").trim();
    const to = normalizeIndianPhone(rawPhone);

    if (!to) {
      return NextResponse.json(
        { success: false, error: "Enter a valid mobile number" },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { success: false, error: "Enter valid 6-digit OTP" },
        { status: 400 }
      );
    }

    const authKey = process.env.MSG91_AUTH_KEY;

    if (!authKey) {
      return NextResponse.json(
        { success: false, error: "MSG91 is not configured on server" },
        { status: 500 }
      );
    }

    const twilioRes = await fetch(
      `https://control.msg91.com/api/v5/otp/verify?mobile=${encodeURIComponent(
        to
      )}&otp=${encodeURIComponent(code)}`,
      {
        method: "POST",
        headers: {
          authkey: authKey,
          "Content-Type": "application/json",
        },
      }
    );

    const data = await twilioRes.json();

    if (!twilioRes.ok) {
      return NextResponse.json(
        {
          success: false,
          error: data?.message || "Failed to verify OTP via MSG91",
        },
        { status: twilioRes.status }
      );
    }

    return NextResponse.json({
      success: data?.type === "success",
      status: data?.message || data?.type,
      to,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error?.message || "Unable to verify OTP" },
      { status: 500 }
    );
  }
}
