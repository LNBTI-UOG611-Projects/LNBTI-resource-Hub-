import { prisma } from "../../../../lib/prisma.js";
import { registrarRoute } from "../../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });

export const GET = registrarRoute(async () => {
  const requests = await prisma.resourceRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      requester: { select: { fullName: true } },
      items: { include: { resource: { select: { name: true, assetTag: true } } } },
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
      status: item.status,
    }));
});
