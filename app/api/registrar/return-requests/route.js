
import { prisma } from "../../../../lib/prisma.js";
import { registrarRoute } from "../../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

const format = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  dateStyle: "medium",
  timeStyle: "short",
});

const TITLE_PREFIX = "Equipment return requested [loan:";

export const GET = registrarRoute(async ({ userId }) => {
  // Get return-request notifications belonging to this Registrar.
  const notifications = await prisma.notification.findMany({
    where: {
      userId,
      title: { startsWith: TITLE_PREFIX },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      createdAt: true,
      isRead: true,
    },
  });

  // Extract and deduplicate loan IDs from notification titles.
  const loanIds = [
    ...new Set(
      notifications
        .map((notification) => {
          const match = notification.title.match(
            /^Equipment return requested \[loan:([1-9]\d*)\]$/
          );

          return match ? match[1] : null;
        })
        .filter(Boolean)
    ),
  ];

  if (loanIds.length === 0) {
    return { requests: [] };
  }

  // Only loans that are still awaiting physical return are displayed.
  const loans = await prisma.resourceLoan.findMany({
    where: {
      id: { in: loanIds.map(BigInt) },
      status: { in: ["ACTIVE", "OVERDUE"] },
    },
    include: {
      borrower: {
        select: {
          fullName: true,
          email: true,
        },
      },
      resource: {
        select: {
          name: true,
          assetTag: true,
          status: true,
        },
      },
    },
    orderBy: { issuedAt: "desc" },
  });

  const notificationByLoan = new Map();

  for (const notification of notifications) {
    const match = notification.title.match(
      /^Equipment return requested \[loan:([1-9]\d*)\]$/
    );

    if (match && !notificationByLoan.has(match[1])) {
      notificationByLoan.set(match[1], notification);
    }
  }

  return {
    requests: loans.map((loan) => {
      const notification = notificationByLoan.get(loan.id.toString());

      return {
        loanId: loan.id.toString(),
        student: loan.borrower.fullName,
        email: loan.borrower.email,
        equipment: loan.resource.name,
        assetTag: loan.resource.assetTag,
        resourceStatus: loan.resource.status,
        dueAt: format.format(loan.dueAt),
        requestedAt: notification
          ? format.format(notification.createdAt)
          : null,
        notificationId: notification?.id.toString() ?? null,
        isRead: notification?.isRead ?? false,
      };
    }),
  };
});
