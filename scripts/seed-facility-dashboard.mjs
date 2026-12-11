import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
for (const file of [".env", ".env.local"]) {
  const filePath = resolve(projectRoot, file);
  if (!existsSync(filePath)) continue;

  const values = dotenv.parse(readFileSync(filePath));
  for (const [key, value] of Object.entries(values)) {
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not configured.");

const databaseTarget = new URL(databaseUrl);
const databaseName = decodeURIComponent(databaseTarget.pathname.replace(/^\//, ""));
if (!databaseTarget.hostname.endsWith("neon.tech") || databaseName !== "LNBTI_Resource_hub") {
  throw new Error("Refusing to seed: the connected target does not match the inspected Neon project database.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

const seedNamespace = "facility-dashboard-seed-v1";
const report = {
  created: {},
  skipped: {},
  operations: { roomBlocksCreated: 0, roomBlocksSkipped: 0 },
};

function recordResult(collection, name, created) {
  const target = collection === "created" ? report.created : report.skipped;
  target[name] = (target[name] ?? 0) + 1;
}

function startOfUtcDay(dayOffset = 0) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  return date;
}

function timeOfDay(hour, minute = 0) {
  return new Date(Date.UTC(1970, 0, 1, hour, minute));
}

function seedKey(key) {
  return `${seedNamespace}:${key}`;
}

async function findSeedMarker(transaction, key, entityType) {
  return transaction.activityLog.findFirst({
    where: {
      entityType,
      details: { path: ["seedKey"], equals: seedKey(key) },
    },
    select: { id: true, entityId: true },
  });
}

async function addSeedActivity(transaction, { key, entityType, entityId, action, actorId = null, details = {}, createdAt }) {
  const existing = await findSeedMarker(transaction, key, entityType);
  if (existing) {
    recordResult("skipped", "activityLogs", false);
    return existing;
  }

  const activity = await transaction.activityLog.create({
    data: {
      actorId,
      action,
      entityType,
      entityId: entityId.toString(),
      details: { ...details, seedKey: seedKey(key) },
      createdAt,
    },
    select: { id: true, entityId: true },
  });
  recordResult("created", "activityLogs", true);
  return activity;
}

async function ensureBuilding(transaction, buildingData, key) {
  const marker = await findSeedMarker(transaction, key, "BUILDING");
  if (marker) {
    recordResult("skipped", "buildings", false);
    recordResult("skipped", "activityLogs", false);
    return transaction.building.findUniqueOrThrow({ where: { id: BigInt(marker.entityId) } });
  }

  const existing = await transaction.building.findFirst({
    where: { OR: [{ code: buildingData.code }, { name: buildingData.name }] },
  });
  if (existing) {
    if (existing.code !== buildingData.code || existing.name !== buildingData.name) {
      throw new Error(`Building code/name collision for ${buildingData.code}; no existing record was changed.`);
    }
    recordResult("skipped", "buildings", false);
    return existing;
  }

  const building = await transaction.building.create({ data: buildingData });
  recordResult("created", "buildings", true);
  await addSeedActivity(transaction, {
    key,
    entityType: "BUILDING",
    entityId: building.id,
    action: "Added building",
  });
  return building;
}

async function ensureCategory(transaction, categoryData, key) {
  const marker = await findSeedMarker(transaction, key, "RESOURCE_CATEGORY");
  if (marker) {
    recordResult("skipped", "resourceCategories", false);
    recordResult("skipped", "activityLogs", false);
    return transaction.resourceCategory.findUniqueOrThrow({ where: { id: BigInt(marker.entityId) } });
  }

  const existing = await transaction.resourceCategory.findUnique({ where: { name: categoryData.name } });
  if (existing) {
    recordResult("skipped", "resourceCategories", false);
    return existing;
  }

  const category = await transaction.resourceCategory.create({ data: categoryData });
  recordResult("created", "resourceCategories", true);
  await addSeedActivity(transaction, {
    key,
    entityType: "RESOURCE_CATEGORY",
    entityId: category.id,
    action: "Added resource category",
  });
  return category;
}

async function ensureRoom(transaction, roomData, key) {
  const marker = await findSeedMarker(transaction, key, "ROOM");
  if (marker) {
    recordResult("skipped", "rooms", false);
    recordResult("skipped", "activityLogs", false);
    return {
      room: await transaction.room.findUniqueOrThrow({ where: { id: BigInt(marker.entityId) } }),
      seededByThisRun: false,
    };
  }

  const existing = await transaction.room.findFirst({
    where: { buildingId: roomData.buildingId, code: roomData.code },
  });
  if (existing) {
    if (existing.name !== roomData.name) {
      throw new Error(`Room code collision for ${roomData.code}; no existing record was changed.`);
    }
    recordResult("skipped", "rooms", false);
    return { room: existing, seededByThisRun: false };
  }

  const room = await transaction.room.create({ data: roomData });
  recordResult("created", "rooms", true);
  await addSeedActivity(transaction, {
    key,
    entityType: "ROOM",
    entityId: room.id,
    action: "Added room",
  });
  return { room, seededByThisRun: true };
}

async function ensureResource(transaction, resourceData, key) {
  const marker = await findSeedMarker(transaction, key, "RESOURCE");
  if (marker) {
    recordResult("skipped", "resources", false);
    recordResult("skipped", "activityLogs", false);
    return transaction.resource.findUniqueOrThrow({ where: { id: BigInt(marker.entityId) } });
  }

  const existing = await transaction.resource.findUnique({ where: { assetTag: resourceData.assetTag } });
  if (existing) {
    throw new Error(`Asset tag collision for ${resourceData.assetTag}; refusing to attach seed requests to an unmarked inventory record.`);
  }

  const resource = await transaction.resource.create({ data: resourceData });
  recordResult("created", "resources", true);
  await addSeedActivity(transaction, {
    key,
    entityType: "RESOURCE",
    entityId: resource.id,
    action: "Registered resource",
  });
  return resource;
}

async function ensureIssue(transaction, issueData, updateData, assignmentData, key) {
  const marker = await findSeedMarker(transaction, key, "ISSUE");
  if (marker) {
    const issue = await transaction.issue.findUniqueOrThrow({
      where: { id: BigInt(marker.entityId) },
      include: { assignments: true, updates: true },
    });
    recordResult("skipped", "issues", false);
    for (const assignment of issue.assignments) recordResult("skipped", "issueAssignments", false);
    for (const update of issue.updates) recordResult("skipped", "issueUpdates", false);
    recordResult("skipped", "activityLogs", false);
    return issue;
  }

  const existing = await transaction.issue.findFirst({
    where: { title: issueData.title, description: issueData.description },
  });
  if (existing) {
    recordResult("skipped", "issues", false);
    return existing;
  }

  const issue = await transaction.issue.create({ data: issueData });
  recordResult("created", "issues", true);

  let assignment = null;
  if (assignmentData) {
    assignment = await transaction.issueAssignment.create({
      data: { ...assignmentData, issueId: issue.id },
    });
    recordResult("created", "issueAssignments", true);
  }

  const update = await transaction.issueUpdate.create({
    data: { ...updateData, issueId: issue.id, assignmentId: assignment?.id ?? null },
  });
  recordResult("created", "issueUpdates", true);

  const actorId = assignmentData ? assignmentData.facilityOfficerId : issueData.reporterId;
  await addSeedActivity(transaction, {
    key,
    entityType: "ISSUE",
    entityId: issue.id,
    action: assignmentData ? "Updated facilities issue" : "Reported facilities issue",
    actorId,
    details: { status: issue.status, comment: update.comment },
    createdAt: update.createdAt,
  });
  return { ...issue, assignments: assignment ? [assignment] : [], updates: [update] };
}

async function ensureResourceRequest(transaction, requestData, items, loans, requesterId, officerId, key) {
  const marker = await findSeedMarker(transaction, key, "RESOURCE_REQUEST");
  if (marker) {
    const request = await transaction.resourceRequest.findUniqueOrThrow({
      where: { id: BigInt(marker.entityId) },
      include: { items: { include: { loans: true } } },
    });
    recordResult("skipped", "resourceRequests", false);
    for (const item of request.items) recordResult("skipped", "resourceRequestItems", false);
    for (const item of request.items) {
      for (const loan of item.loans) recordResult("skipped", "resourceLoans", false);
    }
    recordResult("skipped", "activityLogs", false);
    return request;
  }

  const existing = await transaction.resourceRequest.findFirst({
    where: { requesterId, purpose: requestData.purpose },
    include: { items: true },
  });
  if (existing) {
    recordResult("skipped", "resourceRequests", false);
    for (const item of existing.items) recordResult("skipped", "resourceRequestItems", false);
    return existing;
  }

  const request = await transaction.resourceRequest.create({
    data: {
      ...requestData,
      requesterId,
      reviewedById: requestData.status === "PENDING" ? null : officerId,
    },
  });
  recordResult("created", "resourceRequests", true);

  const createdItems = [];
  for (const item of items) {
    const resource = item.resource;
    if (request.status === "PENDING" && resource.status !== "AVAILABLE") {
      throw new Error(`Pending resource request ${key} includes a non-available physical resource.`);
    }
    if (request.status === "APPROVED" && !["RESERVED", "BORROWED", "LOST"].includes(resource.status)) {
      throw new Error(`Approved resource request ${key} has a resource with an inconsistent status.`);
    }
    const requestItem = await transaction.resourceRequestItem.create({
      data: {
        resourceRequestId: request.id,
        resourceId: resource.id,
        assignedAt: request.status === "APPROVED" ? requestData.reviewedAt : null,
      },
    });
    recordResult("created", "resourceRequestItems", true);
    createdItems.push({ requestItem, resource });
  }

  for (const { requestItem, resource } of createdItems) {
    if (!["BORROWED", "LOST"].includes(resource.status)) continue;
    const existingLoan = await transaction.resourceLoan.findFirst({
      where: { resourceRequestItemId: requestItem.id, resourceId: resource.id },
    });
    if (existingLoan) {
      recordResult("skipped", "resourceLoans", false);
      continue;
    }
    const activeLoan = await transaction.resourceLoan.findFirst({
      where: { resourceId: resource.id, status: { in: ["ACTIVE", "OVERDUE"] } },
      select: { id: true },
    });
    if (activeLoan && resource.status === "BORROWED") {
      throw new Error(`Resource ${resource.assetTag} already has an active loan.`);
    }
    await transaction.resourceLoan.create({
      data: {
        resourceRequestItemId: requestItem.id,
        resourceId: resource.id,
        borrowerId: requesterId,
        issuedById: officerId,
        issuedAt: requestData.reviewedAt,
        dueAt: requestData.dueAt,
        status: resource.status === "BORROWED" ? "ACTIVE" : "LOST",
      },
    });
    recordResult("created", "resourceLoans", true);
  }

  const action = request.status === "APPROVED"
    ? "Approved resource request"
    : request.status === "REJECTED"
      ? "Rejected resource request"
      : "Submitted resource request";
  await addSeedActivity(transaction, {
    key,
    entityType: "RESOURCE_REQUEST",
    entityId: request.id,
    action,
    actorId: request.status === "PENDING" ? requesterId : officerId,
    details: { status: request.status, note: request.reviewNote, resourceCount: createdItems.length },
    createdAt: request.reviewedAt ?? request.createdAt,
  });
  return request;
}

async function ensureRoomRequest(transaction, requestData, requesterId, officerId, key) {
  const marker = await findSeedMarker(transaction, key, "ROOM_REQUEST");
  if (marker) {
    const request = await transaction.roomRequest.findUniqueOrThrow({
      where: { id: BigInt(marker.entityId) },
      include: { allocations: true, history: true },
    });
    recordResult("skipped", "roomRequests", false);
    for (const allocation of request.allocations) recordResult("skipped", "roomAllocations", false);
    for (const history of request.history) recordResult("skipped", "roomRequestHistory", false);
    recordResult("skipped", "activityLogs", false);
    return request;
  }

  const existing = await transaction.roomRequest.findFirst({
    where: {
      requesterId,
      buildingId: requestData.buildingId,
      requestDate: requestData.requestDate,
      startTime: requestData.startTime,
      purpose: requestData.purpose,
    },
    include: { allocations: true, history: true },
  });
  if (existing) {
    recordResult("skipped", "roomRequests", false);
    for (const allocation of existing.allocations) recordResult("skipped", "roomAllocations", false);
    for (const history of existing.history) recordResult("skipped", "roomRequestHistory", false);
    return existing;
  }

  const request = await transaction.roomRequest.create({
    data: {
      ...requestData,
      requesterId,
      reviewedById: requestData.status === "PENDING" ? null : officerId,
    },
  });
  recordResult("created", "roomRequests", true);

  await transaction.roomRequestHistory.create({
    data: {
      roomRequestId: request.id,
      actorId: requesterId,
      oldStatus: null,
      newStatus: "PENDING",
      note: "Room request submitted.",
      createdAt: request.createdAt,
    },
  });
  recordResult("created", "roomRequestHistory", true);

  if (request.status === "ALLOCATED") {
    const room = await transaction.room.findUnique({
      where: { id: request.requestedRoomId },
      select: { id: true, buildingId: true, status: true },
    });
    if (!room || room.status !== "AVAILABLE" || room.buildingId !== request.buildingId) {
      throw new Error(`Allocated room request ${key} does not have a matching available room.`);
    }

    const roomLock = await transaction.$queryRaw`SELECT id FROM rooms WHERE id = ${room.id} FOR UPDATE`;
    if (roomLock.length !== 1) throw new Error(`Room for request ${key} could not be locked.`);

    const calendarWeekday = request.requestDate.getUTCDay();
    const weekdays = calendarWeekday === 0 ? [0, 7] : [calendarWeekday];
    const [allocationConflict, lectureConflict] = await Promise.all([
      transaction.roomAllocation.findFirst({
        where: {
          roomId: room.id,
          allocationDate: request.requestDate,
          status: "CONFIRMED",
          startTime: { lt: request.endTime },
          endTime: { gt: request.startTime },
        },
        select: { id: true },
      }),
      transaction.lecture.findFirst({
        where: {
          roomId: room.id,
          weekday: { in: weekdays },
          startTime: { lt: request.endTime },
          endTime: { gt: request.startTime },
          timetableVersion: { is: { status: "PUBLISHED" } },
          academicTerm: { is: { isActive: true } },
        },
        select: { id: true },
      }),
    ]);
    if (allocationConflict || lectureConflict) {
      throw new Error(`Allocated room request ${key} conflicts with an existing booking or lecture.`);
    }

    await transaction.roomAllocation.create({
      data: {
        roomRequestId: request.id,
        roomId: room.id,
        finalizedById: officerId,
        allocationDate: request.requestDate,
        startTime: request.startTime,
        endTime: request.endTime,
        status: "CONFIRMED",
        finalizedAt: request.reviewedAt,
        notes: request.reviewNote,
      },
    });
    recordResult("created", "roomAllocations", true);
    await transaction.roomRequestHistory.create({
      data: {
        roomRequestId: request.id,
        actorId: officerId,
        oldStatus: "PENDING",
        newStatus: "ALLOCATED",
        note: request.reviewNote,
        createdAt: request.reviewedAt,
      },
    });
    recordResult("created", "roomRequestHistory", true);
  } else if (request.status === "REJECTED") {
    await transaction.roomRequestHistory.create({
      data: {
        roomRequestId: request.id,
        actorId: officerId,
        oldStatus: "PENDING",
        newStatus: "REJECTED",
        note: request.reviewNote,
        createdAt: request.reviewedAt,
      },
    });
    recordResult("created", "roomRequestHistory", true);
  }

  const action = request.status === "ALLOCATED"
    ? "Allocated room request"
    : request.status === "REJECTED"
      ? "Rejected room request"
      : "Submitted room request";
  await addSeedActivity(transaction, {
    key,
    entityType: "ROOM_REQUEST",
    entityId: request.id,
    action,
    actorId: request.status === "PENDING" ? requesterId : officerId,
    details: { status: request.status, note: request.reviewNote },
    createdAt: request.reviewedAt ?? request.createdAt,
  });
  return request;
}

async function ensureNotification(transaction, notificationData) {
  const existing = await transaction.notification.findFirst({
    where: { userId: notificationData.userId, title: notificationData.title },
  });
  if (existing) {
    recordResult("skipped", "notifications", false);
    return existing;
  }

  const notification = await transaction.notification.create({ data: notificationData });
  recordResult("created", "notifications", true);
  return notification;
}

function offsetDateTime(dayOffset, hour = 9, minute = 0) {
  const date = startOfUtcDay(dayOffset);
  date.setUTCHours(hour, minute, 0, 0);
  return date;
}

async function main() {
  console.log(JSON.stringify({
    connectedHost: databaseTarget.hostname,
    database: databaseName,
    operation: "additive Facility Officer dashboard data; no deletes or updates to existing user records",
  }));

  await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT 1::int AS locked
      FROM (SELECT pg_advisory_xact_lock(hashtext('facility-dashboard-seed-v1'))) AS seed_lock
    `;

    const facilityOfficer = await transaction.user.findUnique({
      where: { email: "facility.test@lnbti.edu.lk" },
      select: {
        id: true,
        fullName: true,
        email: true,
        status: true,
        userRoles: { where: { role: { name: "Facility Officer" } }, select: { role: { select: { id: true, name: true } } } },
      },
    });
    if (!facilityOfficer || facilityOfficer.status !== "ACTIVE" || facilityOfficer.userRoles.length !== 1) {
      throw new Error("The configured Facility Test Account was not found active with the Facility Officer role; nothing was seeded.");
    }
    const officerId = facilityOfficer.id;

    const students = await transaction.user.findMany({
      where: { status: "ACTIVE", userRoles: { some: { role: { name: "Student" } } } },
      select: { id: true },
      orderBy: { id: "asc" },
    });
    if (students.length < 3) throw new Error("At least three active Student accounts are required; nothing was seeded.");

    const assigner = await transaction.user.findFirst({
      where: { status: "ACTIVE", userRoles: { some: { role: { name: "System Manager" } } } },
      select: { id: true },
      orderBy: { id: "asc" },
    });
    if (!assigner) throw new Error("An active System Manager account is required to attribute issue assignments; nothing was seeded.");

    const buildingDefinitions = [
      { name: "Main Academic Building", code: "MAB", address: "Campus North" },
      { name: "Technology Block", code: "TB", address: "Campus East" },
      { name: "Library Building", code: "LIB", address: "Campus Central" },
    ];
    const buildings = {};
    for (const definition of buildingDefinitions) {
      buildings[definition.code] = await ensureBuilding(transaction, definition, `building:${definition.code}`);
    }

    const categoryDefinitions = [
      { name: "Computer Equipment", description: "Computers and computing accessories" },
      { name: "Networking Equipment", description: "Network infrastructure and connectivity equipment" },
      { name: "Projectors and Displays", description: "Presentation and display equipment" },
      { name: "Furniture and Accessories", description: "Furniture and general room accessories" },
    ];
    const categories = {};
    for (const definition of categoryDefinitions) {
      categories[definition.name] = await ensureCategory(transaction, definition, `category:${definition.name}`);
    }

    const roomDefinitions = [
      { code: "MAB-CL01", name: "Computer Laboratory 01", building: "MAB", capacity: 32, status: "AVAILABLE", description: "Undergraduate computing laboratory" },
      { code: "MAB-LH02", name: "Lecture Hall 02", building: "MAB", capacity: 120, status: "AVAILABLE", description: "Main lecture hall with presentation equipment" },
      { code: "MAB-MR01", name: "Meeting Room 01", building: "MAB", capacity: 16, status: "AVAILABLE", description: "Small meeting and tutorial room" },
      { code: "TB-NL01", name: "Network Laboratory", building: "TB", capacity: 28, status: "AVAILABLE", description: "Networking and systems laboratory" },
      { code: "TB-CL02", name: "Computer Laboratory 02", building: "TB", capacity: 30, status: "AVAILABLE", description: "Computing laboratory for practical classes" },
      { code: "TB-SR01", name: "Server Room 01", building: "TB", capacity: 6, status: "MAINTENANCE", description: "Restricted access server room" },
      { code: "LIB-ST01", name: "Study Room 01", building: "LIB", capacity: 12, status: "AVAILABLE", description: "Quiet group study room" },
      { code: "LIB-LR01", name: "Lecture Room 01", building: "LIB", capacity: 45, status: "AVAILABLE", description: "Library seminar room" },
      { code: "LIB-MD01", name: "Media Room 01", building: "LIB", capacity: 20, status: "AVAILABLE", description: "Media and presentation room" },
    ];
    const rooms = {};
    const seededRooms = {};
    for (const definition of roomDefinitions) {
      const { building, ...roomFields } = definition;
      const result = await ensureRoom(transaction, {
        ...roomFields,
        buildingId: buildings[building].id,
      }, `room:${definition.code}`);
      rooms[definition.code] = result.room;
      seededRooms[definition.code] = result.seededByThisRun;
    }

    const mediaRoom = rooms["LIB-MD01"];
    if (seededRooms["LIB-MD01"] && mediaRoom.status === "AVAILABLE") {
      const existingBlock = await findSeedMarker(transaction, "room-block:LIB-MD01", "ROOM");
      if (!existingBlock) {
        const changed = await transaction.room.updateMany({
          where: { id: mediaRoom.id, status: "AVAILABLE" },
          data: { status: "UNAVAILABLE" },
        });
        if (changed.count !== 1) throw new Error("Media Room 01 changed during seeding; transaction cancelled.");
        report.operations.roomBlocksCreated += 1;
        await addSeedActivity(transaction, {
          key: "room-block:LIB-MD01",
          entityType: "ROOM",
          entityId: mediaRoom.id,
          action: "Blocked room",
          actorId: officerId,
          details: {
            reason: "Temporarily closed while the lighting fixture is repaired.",
            previousStatus: "AVAILABLE",
            status: "UNAVAILABLE",
            roomName: mediaRoom.name,
            roomCode: mediaRoom.code,
          },
        });
      } else {
        report.operations.roomBlocksSkipped += 1;
        recordResult("skipped", "activityLogs", false);
      }
    } else {
      report.operations.roomBlocksSkipped += 1;
      const existingBlock = await findSeedMarker(transaction, "room-block:LIB-MD01", "ROOM");
      if (existingBlock) recordResult("skipped", "activityLogs", false);
    }

    const resourceDefinitions = [
      { assetTag: "IT-2026-0001", name: "Dell Desktop Computer 01", category: "Computer Equipment", building: "MAB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "IT-2026-0002", name: "Dell Desktop Computer 02", category: "Computer Equipment", building: "MAB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "IT-2026-0003", name: "HP Laptop 01", category: "Computer Equipment", building: "TB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "IT-2026-0004", name: "HP Laptop 02", category: "Computer Equipment", building: "TB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "AV-2026-0001", name: "Epson Projector 01", category: "Projectors and Displays", building: "MAB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "AV-2026-0002", name: "Epson Projector 02", category: "Projectors and Displays", building: "LIB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "NET-2026-0001", name: "Cisco Network Switch 01", category: "Networking Equipment", building: "TB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "NET-2026-0002", name: "Cisco Router 01", category: "Networking Equipment", building: "TB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "ACC-2026-0001", name: "HDMI Cable Set 01", category: "Furniture and Accessories", building: "MAB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "NET-2026-0003", name: "Cisco Network Switch 02", category: "Networking Equipment", building: "TB", condition: "GOOD", status: "RESERVED" },
      { assetTag: "IT-2026-0005", name: "HP Laptop 03", category: "Computer Equipment", building: "TB", condition: "GOOD", status: "RESERVED" },
      { assetTag: "AV-2026-0003", name: "Epson Projector 03", category: "Projectors and Displays", building: "LIB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "NET-2026-0004", name: "Wireless Access Point 01", category: "Networking Equipment", building: "TB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "IT-2026-0006", name: "HP Laptop 04", category: "Computer Equipment", building: "MAB", condition: "GOOD", status: "BORROWED" },
      { assetTag: "AV-2026-0004", name: "Epson Projector 04", category: "Projectors and Displays", building: "MAB", condition: "GOOD", status: "AVAILABLE" },
      { assetTag: "FUR-2026-0001", name: "Office Chair 01", category: "Furniture and Accessories", building: "LIB", condition: "FAIR", status: "MAINTENANCE" },
      { assetTag: "NET-2026-0005", name: "UPS Battery 01", category: "Networking Equipment", building: "TB", condition: "DAMAGED", status: "MAINTENANCE" },
      { assetTag: "AV-2026-0005", name: "Portable Speaker 01", category: "Projectors and Displays", building: "LIB", condition: "GOOD", status: "LOST" },
    ];
    const resources = {};
    for (const definition of resourceDefinitions) {
      const { category, building, ...resourceFields } = definition;
      resources[definition.assetTag] = await ensureResource(transaction, {
        ...resourceFields,
        categoryId: categories[category].id,
        buildingId: buildings[building].id,
      }, `resource:${definition.assetTag}`);
    }

    const studentsByIndex = (index) => students[index % students.length].id;
    const now = new Date();
    const officerNames = new Map();
    const issueDefinitions = [
      { title: "Projector is not displaying properly.", description: "The projector powers on, but the image intermittently disappears during lectures.", building: "MAB", room: "MAB-LH02", priority: "HIGH", status: "ASSIGNED", assigned: true, reporter: 0, daysAgo: 3, comment: "Checked the input source and cable; replacement HDMI lead is being tested." },
      { title: "Computer laboratory workstation is not starting.", description: "Workstation 14 in the laboratory does not complete its startup sequence.", building: "MAB", room: "MAB-CL01", priority: "HIGH", status: "IN_PROGRESS", assigned: true, reporter: 1, daysAgo: 2, comment: "Power supply and memory diagnostics are in progress." },
      { title: "Network connectivity is unstable.", description: "Several desks in the network laboratory lose connectivity during practical sessions.", building: "TB", room: "TB-NL01", priority: "URGENT", status: "ASSIGNED", assigned: true, reporter: 2, daysAgo: 2, comment: "Switch port errors are being checked with the network team." },
      { title: "Air conditioning requires maintenance.", description: "The air conditioning unit in Computer Laboratory 02 is not cooling the room consistently.", building: "TB", room: "TB-CL02", priority: "MEDIUM", status: "OPEN", assigned: false, reporter: 3, daysAgo: 1, comment: "The issue has been reported for facilities review." },
      { title: "Laboratory keyboard needs replacement.", description: "A keyboard in Computer Laboratory 01 has several unresponsive keys.", building: "MAB", room: "MAB-CL01", priority: "LOW", status: "OPEN", assigned: false, reporter: 4, daysAgo: 1, comment: "The issue has been reported for facilities review." },
      { title: "Study room lighting is flickering.", description: "The ceiling light near the rear table flickers during evening study hours.", building: "LIB", room: "LIB-ST01", priority: "MEDIUM", status: "IN_PROGRESS", assigned: true, reporter: 5, daysAgo: 4, comment: "The fitting has been inspected and a replacement lamp is being installed." },
      { title: "Lecture room microphone has no output.", description: "The lectern microphone in Lecture Room 01 produces no sound through the room system.", building: "LIB", room: "LIB-LR01", priority: "HIGH", status: "RESOLVED", assigned: true, reporter: 6, daysAgo: 6, comment: "Replaced the microphone cable and confirmed clear output through the room speakers." },
      { title: "Server room temperature alert requires inspection.", description: "A temperature alert was reported after the cooling unit stopped briefly.", building: "TB", room: "TB-SR01", priority: "URGENT", status: "CLOSED", assigned: true, reporter: 0, daysAgo: 8, comment: "Cooling unit service completed; temperature returned to the normal operating range." },
    ];
    for (let index = 0; index < issueDefinitions.length; index += 1) {
      const definition = issueDefinitions[index];
      const reporterId = studentsByIndex(definition.reporter);
      const createdAt = offsetDateTime(-definition.daysAgo, 8 + (index % 4));
      const updatedAt = new Date(createdAt.getTime() + 60 * 60 * 1000);
      const assignmentData = definition.assigned
        ? {
            facilityOfficerId: officerId,
            assignedById: assigner.id,
            assignedAt: new Date(createdAt.getTime() + 15 * 60 * 1000),
            note: "Facilities team assignment",
          }
        : null;
      const statusDate = definition.status === "RESOLVED" || definition.status === "CLOSED" ? updatedAt : null;
      await ensureIssue(transaction, {
        reporterId,
        buildingId: buildings[definition.building].id,
        roomId: rooms[definition.room].id,
        title: definition.title,
        description: definition.description,
        priority: definition.priority,
        status: definition.status,
        createdAt,
        updatedAt,
        resolvedAt: definition.status === "RESOLVED" ? statusDate : null,
        closedAt: definition.status === "CLOSED" ? statusDate : null,
      }, {
        authorId: definition.assigned ? officerId : reporterId,
        status: definition.status,
        comment: definition.comment,
        createdAt: updatedAt,
      }, assignmentData, `issue:${index + 1}`);
    }

    const requestDefinitions = [
      { key: "resource-request-1", status: "PENDING", requester: 0, purpose: "Borrowing computers and a projector for the first-year programming workshop.", fromOffset: 2, dueOffset: 3, assets: ["IT-2026-0001", "ACC-2026-0001"] },
      { key: "resource-request-2", status: "PENDING", requester: 1, purpose: "Networking equipment required for the routing and switching practical.", fromOffset: 3, dueOffset: 4, assets: ["NET-2026-0001", "NET-2026-0002"] },
      { key: "resource-request-3", status: "APPROVED", requester: 2, purpose: "Equipment issued for the campus presentation and media workshop.", fromOffset: -2, dueOffset: 5, reviewedOffset: -1, assets: ["NET-2026-0003", "IT-2026-0006"] },
      { key: "resource-request-4", status: "APPROVED", requester: 3, purpose: "Computers and display equipment issued for the faculty seminar.", fromOffset: -3, dueOffset: 4, reviewedOffset: -2, assets: ["IT-2026-0005", "AV-2026-0005"] },
      { key: "resource-request-5", status: "REJECTED", requester: 4, purpose: "Request for extra computers for a classroom demonstration.", fromOffset: -4, dueOffset: 1, reviewedOffset: -3, note: "The requested equipment was not available for the requested period.", assets: ["IT-2026-0002", "IT-2026-0004"] },
      { key: "resource-request-6", status: "REJECTED", requester: 5, purpose: "Request for presentation equipment for an overlapping campus event.", fromOffset: -5, dueOffset: 1, reviewedOffset: -4, note: "The projectors were already assigned to another event.", assets: ["AV-2026-0001", "AV-2026-0002"] },
    ];

    for (const definition of requestDefinitions) {
      const assets = definition.assets.map((assetTag) => resources[assetTag]).filter(Boolean);
      if (assets.length !== definition.assets.length) {
        throw new Error(`Resource request ${definition.key} refers to an asset that was not selected for its request status.`);
      }
      const createdAt = offsetDateTime(definition.fromOffset, 9 + (definition.requester % 3));
      const reviewedAt = definition.reviewedOffset === undefined ? null : offsetDateTime(definition.reviewedOffset, 10 + (definition.requester % 3));
      const dueAt = offsetDateTime(definition.dueOffset, 17);
      const purpose = definition.purpose;
      const requestItems = assets.map((resource) => ({ resource }));
      await ensureResourceRequest(transaction, {
        requestedFrom: offsetDateTime(definition.fromOffset, 9),
        dueAt,
        purpose,
        status: definition.status,
        reviewedAt,
        reviewNote: definition.note ?? null,
        createdAt,
      }, requestItems, [], studentsByIndex(definition.requester), officerId, definition.key);
    }

    const roomRequestDefinitions = [
      { key: "room-request-1", status: "PENDING", requester: 0, building: "MAB", room: "MAB-LH02", day: 3, start: [9, 0], end: [11, 0], purpose: "Lecture hall requested for the software project presentations.", participants: 48 },
      { key: "room-request-2", status: "PENDING", requester: 1, building: "TB", room: "TB-NL01", day: 4, start: [13, 0], end: [15, 0], purpose: "Network laboratory requested for a routing workshop.", participants: 22 },
      { key: "room-request-3", status: "ALLOCATED", requester: 2, building: "LIB", room: "LIB-LR01", day: 5, start: [14, 0], end: [16, 0], purpose: "Lecture room allocated for a faculty research seminar.", participants: 30, reviewedOffset: 0, reviewNote: "Room capacity and schedule confirmed." },
      { key: "room-request-4", status: "REJECTED", requester: 3, building: "LIB", room: "LIB-MD01", day: 6, start: [10, 0], end: [12, 0], purpose: "Media room requested for a student society event.", participants: 18, reviewedOffset: 0, reviewNote: "The room is temporarily unavailable while lighting repairs are underway." },
    ];
    for (let index = 0; index < roomRequestDefinitions.length; index += 1) {
      const definition = roomRequestDefinitions[index];
      const requestDate = startOfUtcDay(definition.day);
      const reviewedAt = definition.reviewedOffset === undefined ? null : offsetDateTime(definition.reviewedOffset, 11 + index);
      await ensureRoomRequest(transaction, {
        buildingId: buildings[definition.building].id,
        requestedRoomId: rooms[definition.room].id,
        requestDate,
        startTime: timeOfDay(...definition.start),
        endTime: timeOfDay(...definition.end),
        purpose: definition.purpose,
        participants: definition.participants,
        status: definition.status,
        reviewedAt,
        reviewNote: definition.reviewNote ?? null,
        createdAt: offsetDateTime(-1, 8 + index),
      }, studentsByIndex(definition.requester), officerId, definition.key);
    }

    const notificationDefinitions = [
      { type: "INFO", title: "Projector inspection completed", message: "The Lecture Hall 02 projector has been inspected and is ready for follow-up testing.", readDaysAgo: 5 },
      { type: "WARNING", title: "Room maintenance scheduled", message: "Media Room 01 is temporarily unavailable while lighting repairs are completed.", readDaysAgo: null },
      { type: "SUCCESS", title: "Room allocation confirmed", message: "Lecture Room 01 has been allocated for the faculty research seminar.", readDaysAgo: 2 },
      { type: "INFO", title: "Resource request awaiting review", message: "A networking equipment request is waiting in the resource request queue.", readDaysAgo: null },
      { type: "WARNING", title: "Network laboratory issue assigned", message: "Network connectivity in the Network Laboratory requires investigation.", readDaysAgo: null },
      { type: "SUCCESS", title: "Repair completion recorded", message: "The Lecture Room 01 microphone repair was completed and documented.", readDaysAgo: 1 },
    ];
    for (let index = 0; index < notificationDefinitions.length; index += 1) {
      const definition = notificationDefinitions[index];
      const readAt = definition.readDaysAgo === null ? null : offsetDateTime(-definition.readDaysAgo, 15, 30);
      await ensureNotification(transaction, {
        userId: officerId,
        type: definition.type,
        title: definition.title,
        message: definition.message,
        isRead: readAt !== null,
        readAt,
        createdAt: offsetDateTime(-(definition.readDaysAgo ?? 0), 9 + index),
      });
    }
  }, { maxWait: 10_000, timeout: 60_000, isolationLevel: "Serializable" });

  console.log(JSON.stringify({
    facilityOfficer: {
      email: "facility.test@lnbti.edu.lk",
      verifiedRole: "Facility Officer",
      userId: "resolved dynamically; not embedded in this script",
    },
    created: report.created,
    skipped: report.skipped,
    operations: report.operations,
    totals: {
      created: Object.values(report.created).reduce((sum, count) => sum + count, 0),
      skipped: Object.values(report.skipped).reduce((sum, count) => sum + count, 0),
    },
  }, null, 2));
}

try {
  await main();
} catch (error) {
  console.error(JSON.stringify({
    seedFailed: true,
    errorName: error?.name ?? "UnknownError",
    errorCode: error?.code ?? "UNKNOWN",
    message: error?.message ?? "The insert-only seed transaction failed and was rolled back.",
  }));
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
