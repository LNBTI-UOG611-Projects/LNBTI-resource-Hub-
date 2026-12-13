// room_requests stores a plain date and plain times, treated here as Sri Lanka local time.
export const toDate = (value) => value.toISOString().slice(0, 10); // "2026-12-11"
export const toTime = (value) => value.toISOString().slice(11, 16); // "09:00"

export function todayInColombo() {
  const text = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
  return new Date(`${text}T00:00:00Z`);
}

export const REQUEST_INCLUDE = {
  requester: { select: { fullName: true, email: true } },
  building: { select: { name: true } },
  allocations: { where: { status: "CONFIRMED" }, include: { room: { select: { code: true } } } },
};

export function toRequest(request) {
  return {
    id: request.id.toString(),
    purpose: request.purpose,
    participants: request.participants,
    status: request.status,
    date: toDate(request.requestDate),
    startTime: toTime(request.startTime),
    endTime: toTime(request.endTime),
    requester: request.requester.fullName,
    building: request.building.name,
    roomCode: request.allocations[0]?.room.code ?? null,
    type: request.requestType,
    reviewNote: request.registrarReviewNote ?? request.hodReviewNote ?? request.reviewNote,
  };
}
