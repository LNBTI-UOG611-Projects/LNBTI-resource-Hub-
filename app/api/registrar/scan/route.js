
import { prisma } from "../../../../lib/prisma.js";
import {
  HttpError,
  readDecision,
  registrarRoute,
} from "../../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

const format = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  dateStyle: "medium",
  timeStyle: "short",
});

const CONDITIONS = ["NEW", "GOOD", "FAIR", "DAMAGED"];

function cleanTag(value) {
  const tag = typeof value === "string" ? value.trim() : "";

  if (!tag || tag.length > 100) {
    throw new HttpError(400, "Scan or type an asset tag.");
  }

  return tag;
}

async function findLoan(db, resourceId) {
  return db.resourceLoan.findFirst({
    where: {
      resourceId,
      status: { in: ["ACTIVE", "OVERDUE"] },
    },
    include: {
      borrower: {
        select: {
          fullName: true,
          email: true,
        },
      },
    },
    orderBy: { issuedAt: "desc" },
  });
}

/** Look up a scanned item. Changes nothing. */
export const GET = registrarRoute(async ({ request }) => {
  const tag = cleanTag(
    new URL(request.url).searchParams.get("tag")
  );

  const resource = await prisma.resource.findUnique({
    where: { assetTag: tag },
  });

  if (!resource) {
    throw new HttpError(404, `No equipment has the tag "${tag}".`);
  }

  const loan = await findLoan(prisma, resource.id);

  return {
    tag: resource.assetTag,
    name: resource.name,
    status: resource.status,
    loan: loan && {
      id: loan.id.toString(),
      borrower: loan.borrower.fullName,
      email: loan.borrower.email,
      issued: format.format(loan.issuedAt),
      due: format.format(loan.dueAt),
      overdue: loan.dueAt < new Date(),
    },
  };
});

/** Confirm that the item has been physically received back. */
export const POST = registrarRoute(async ({ request, userId }) => {
  const body = await readDecision(request);
  const tag = cleanTag(body.tag);

  if (!CONDITIONS.includes(body.condition)) {
    throw new HttpError(400, "Choose the item's condition.");
  }

  return prisma.$transaction(
    async (tx) => {
      const resource = await tx.resource.findUnique({
        where: { assetTag: tag },
      });

      if (!resource) {
        throw new HttpError(404, "Equipment not found.");
      }

      // Lock the physical item to prevent duplicate return confirmations.
      await tx.$queryRaw`
        SELECT id FROM resources
        WHERE id = ${resource.id}
        FOR UPDATE
      `;

      const loan = await findLoan(tx, resource.id);

      // Ensure the loan is still the one displayed to the Registrar.
      if (!loan || loan.id.toString() !== String(body.loanId)) {
        throw new HttpError(
          409,
          "This loan has changed. Scan the item again."
        );
      }

      // 1. Mark the loan as returned.
      await tx.resourceLoan.update({
        where: { id: loan.id },
        data: {
          status: "RETURNED",
          returnedAt: new Date(),
          returnedToId: userId,
          conditionAtReturn: body.condition,
        },
      });

      // 2. Update the physical equipment status.
      await tx.resource.update({
        where: { id: resource.id },
        data: {
          condition: body.condition,
          status:
            body.condition === "DAMAGED"
              ? "MAINTENANCE"
              : "AVAILABLE",
        },
      });

      // 3. Mark matching Registrar return-request notifications as read.
      await tx.notification.updateMany({
        where: {
          title: `Equipment return requested [loan:${loan.id}]`,
          isRead: false,
        },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });

      // 4. Notify the student that the Registrar confirmed the return.
      await tx.notification.create({
        data: {
          userId: loan.borrowerId,
          type: "SUCCESS",
          title: "Equipment returned",
          message:
            `The Registrar confirmed that ${resource.name} ` +
            `(${resource.assetTag}) was returned.`,
        },
      });

      return {
        ok: true,
        message: "Equipment return confirmed successfully.",
      };
    },
    {
      maxWait: 5_000,
      timeout: 15_000,
    }
  );
});
