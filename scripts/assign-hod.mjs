// Gives the HOD role to one account. Safe to run more than once.
// Run from the project root:  node scripts/assign-hod.mjs hod@edu.lnbti.lk
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const email = process.argv[2] ?? "hod@edu.lnbti.lk";

try {
  const user = await prisma.user.findFirst({
    where: { email },
    include: { userRoles: { include: { role: true } } },
  });
  if (!user) throw new Error(`No user with email ${email}.`);

  console.log("Roles before:", user.userRoles.map((ur) => ur.role.name).join(", ") || "none");

  if (user.userRoles.some((ur) => ur.role.name === "HOD")) {
    console.log("This user already has the HOD role. Nothing changed.");
  } else {
    const role = (await prisma.role.findFirst({ where: { name: "HOD" } })) ?? (await prisma.role.create({ data: { name: "HOD" } }));
    await prisma.user.update({
      where: { id: user.id },
      data: { status: "ACTIVE", userRoles: { create: { role: { connect: { id: role.id } } } } },
    });
    console.log(`Done: ${email} now has the HOD role. Sign out and sign in again.`);
  }
} catch (error) {
  console.error("Failed:", error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
