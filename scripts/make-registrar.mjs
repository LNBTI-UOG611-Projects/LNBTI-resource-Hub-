import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config({ path: ".env" });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const email = (process.argv[2] ?? "").trim().toLowerCase();

try {
  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    include: { userRoles: { include: { role: true } } },
  });
  if (!user) {
    console.log("No account found with that email.");
  } else {
    console.log("Roles before:", user.userRoles.map((r) => r.role.name).join(", ") || "none", "| Status:", user.status);
    const role = await prisma.role.upsert({ where: { name: "Registrar" }, update: {}, create: { name: "Registrar" } });
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { status: "ACTIVE" } }),
      prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        update: {},
        create: { userId: user.id, roleId: role.id },
      }),
      prisma.roleApprovalRequest.updateMany({
        where: { userId: user.id, requestedRoleId: role.id, status: "PENDING" },
        data: { status: "APPROVED", reviewedAt: new Date() },
      }),
    ]);
    console.log("Done. This account is now a Registrar.");
  }
} finally {
  await prisma.$disconnect();
}
