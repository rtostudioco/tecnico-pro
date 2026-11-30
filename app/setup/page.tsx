import { redirect } from "next/navigation";
import DesktopAdminBootstrapForm from "@/components/desktop-admin-bootstrap-form";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if (process.env.TP_DESKTOP_RUNTIME !== "1") redirect("/login");

  const administratorCount = await prisma.user.count({
    where: { role: "ADMIN", passwordHash: { not: null } },
  });
  if (administratorCount > 0) redirect("/login");

  return <DesktopAdminBootstrapForm />;
}
