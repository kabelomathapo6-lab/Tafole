import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSameOrigin, removeStaffAccount } from "@/lib/staff-admin";

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/staff/[userId]">,
) {
  if (!isSameOrigin(request))
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const { userId } = await context.params;

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json(
      { error: "Removing staff is not set up on this server yet." },
      { status: 500 },
    );
  }

  const result = await removeStaffAccount(
    await createServerSupabase(),
    admin,
    userId,
  );
  return NextResponse.json(result.body, { status: result.status });
}
