import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { createStaffAccount, isSameOrigin } from "@/lib/staff-admin";

export async function POST(request: Request) {
  if (!isSameOrigin(request))
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send the details as JSON." },
      { status: 400 },
    );
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json(
      { error: "Adding staff is not set up on this server yet." },
      { status: 500 },
    );
  }

  const result = await createStaffAccount(
    await createServerSupabase(),
    admin,
    body,
  );
  return NextResponse.json(result.body, { status: result.status });
}
