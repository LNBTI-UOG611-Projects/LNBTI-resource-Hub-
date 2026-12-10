import { prisma } from "../../../../lib/prisma.js";
import { registrarRoute } from "../../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });

// Once items are handed over, show whether they are still out.
function loanStatus(request) {
  const loans = request.items.flatMap((item) => item.loans);
  if (loans.length === 0) return null;
  return loans.every((loan) => loan.status === "RETURNED") ? "RETURNED" : "BORROWED";
}

export const GET = registrarRoute(async () => {
  const requests = await prisma.resourceRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      requester: { select: { fullName: true } },
      items: {
        include: {
          resource: { select: { name: true, assetTag: true } },
          loans: { select: { status: true } },
        },
      },
    },
  });

  return requests
    .sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING"))
    .map((item) => ({
      id: item.id.toString(),
      items: item.items.map(({ resource }) => `${resource.name} (${resource.assetTag})`).join(", "),
      requester: item.requester.fullName,
      purpose: item.purpose,
      from: format.format(item.requestedFrom),
      due: format.format(item.dueAt),
      status: loanStatus(item) ?? item.status,
    }));
});
