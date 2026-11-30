import { redirect } from "next/navigation";
import LoginForm from "@/components/login-form";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (process.env.TP_DESKTOP_RUNTIME === "1") {
    const administratorCount = await prisma.user.count({
      where: { role: "ADMIN", passwordHash: { not: null } },
    });
    if (administratorCount === 0) redirect("/setup");
  }

  return <LoginForm />;
}
