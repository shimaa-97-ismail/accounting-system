import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import DecisionsClient from "./DecisionsClient";

export default async function DecisionsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const org = await prisma.organization.findFirst();

  const decisions = org
    ? await prisma.decision.findMany({
        where: { organizationId: org.id },
        include: {
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: { decisionDate: "desc" },
      })
    : [];

  const serialized = JSON.parse(JSON.stringify(decisions));

  return (
    <AppLayout title="سجل القرارات">
      <DecisionsClient
        decisions={serialized}
        organizationId={org?.id}
      />
    </AppLayout>
  );
}