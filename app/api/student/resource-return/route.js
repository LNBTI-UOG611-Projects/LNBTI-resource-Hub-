
import { prisma } from "../../../../lib/prisma.js";
import { HttpError, roleRoute } from "../../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

function cleanTag(value) {
  const tag = typeof value === "string" ? value.trim() : "";

  if (!tag || tag.length > 100) {
    throw new HttpError(400, "Scan or enter a valid equipment QR code.");
  }

  return tag;
}

/**
 * Student submits a request to return an individual borrowed item.
 * The equipment remains BORROWED until the Registrar confirms receipt.
 */
export const POST = roleRoute(["Student"], async ({ request, userId }) => {
  const body = await request.json().catch(() => null);
  const tag = cleanTag(body?.tag);

  return prisma.$transaction(
    async (tx) => {
      const resource = await tx.resource.findUnique({
        where: { assetTag: tag },
        select: {
          id: true,
          name: true,
          assetTag: true,
          status: true,
        },
      });

      if (!resource) {
        throw new HttpError(404, "Equipment QR code was not found.");
      }

      // Lock the physical item to prevent simultaneous duplicate requests.
      await tx.$queryRaw`
        SELECT id FROM resources
        WHERE id = ${resource.id}
        FOR UPDATE
      `;

      // Find an active loan belonging to this logged-in student.
      const loan = await tx.resourceLoan.findFirst({
        where: {
          resourceId: resource.id,
          borrowerId: userId,
          status: { in: ["ACTIVE", "OVERDUE"] },
        },
        orderBy: { issuedAt: "desc" },
        include: {
          borrower: {
            select: { fullName: true },
          },
        },
      });

      if (!loan) {
        throw new HttpError(
          403,
          "You do not have an active loan for this equipment."
        );
      }

      if (resource.status !== "BORROWED") {
        throw new HttpError(
          409,
          "This equipment is not currently marked as borrowed."
        );
      }

      // Identify active Registrar accounts.
      const registrars = await tx.userRole.findMany({
        where: {
          role: { name: "Registrar" },
          user: { status: "ACTIVE" },
        },
        select: {
          userId: true,
        },
      });

      const registrarIds = [
        ...new Set(registrars.map((registrar) => registrar.userId.toString())),
      ].map(BigInt);

      if (registrarIds.length === 0) {
        throw new HttpError(
          503,
          "No active Registrar account is available to receive this request."
        );
      }

      // Use the loan ID in the title to identify this particular request.
      const title = `Equipment return requested [loan:${loan.id}]`;

      const existing = await tx.notification.findMany({
        where: {
          userId: { in: registrarIds },
          title,
        },
        select: {
          userId: true,
        },
      });

      const alreadyNotified = new Set(
        existing.map((notification) => notification.userId.toString())
      );

      const missingRegistrars = registrarIds.filter(
        (id) => !alreadyNotified.has(id.toString())
      );

      if (missingRegistrars.length > 0) {
        await tx.notification.createMany({
          data: missingRegistrars.map((registrarId) => ({
            userId: registrarId,
            type: "WARNING",
            title,
            message:
              `${loan.borrower.fullName} has requested to return ` +
              `${resource.name} (${resource.assetTag}). ` +
              `Please scan the item's QR code and confirm physical receipt. ` +
              `Loan ID: ${loan.id}.`,
          })),
        });
      }

      return {
        ok: true,
        alreadyRequested: missingRegistrars.length === 0,
        message:
          missingRegistrars.length === 0
            ? "Your return request has already been sent. Please hand the equipment to the Registrar."
            : "Your return request has been sent to the Registrar. Please hand over the equipment.",
        equipment: {
          name: resource.name,
          assetTag: resource.assetTag,
        },
      };
    },
    {
      maxWait: 5000,
      timeout: 15000,
    }
  );
});
