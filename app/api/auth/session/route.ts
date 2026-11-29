import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request);
  if (auth.response) return auth.response;
  return NextResponse.json({ user: auth.user });
}
