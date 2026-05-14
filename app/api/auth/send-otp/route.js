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
    const to = normalizeIndianPhone(rawPhone);

    if (!to) {
      return NextResponse.json(
        { success: false, error: "Enter a valid mobile number" },
        { status: 400 }
      );
    }

    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_TEMPLATE_ID;

    if (!authKey || !templateId) {
      return NextResponse.json(
        { success: false, error: "MSG91 is not configured on server" },
        { status: 500 }
      );
    }

    const twilioRes = await fetch(
      `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(
        templateId
      )}&mobile=${encodeURIComponent(to)}`,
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
          error: data?.message || "Failed to send OTP via MSG91",
        },
        { status: twilioRes.status }
      );
    }

    return NextResponse.json({
      success: true,
      status: data?.type || "success",
      to,
      requestId: data?.request_id || null,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error?.message || "Unable to send OTP" },
      { status: 500 }
    );
  }
}
