\# CampusFlow – Facility Officer API Documentation



\## 1. Overview



The Facility Officer API provides endpoints for managing facility-related operations within CampusFlow.



\## 2. API Endpoints



| Method | Endpoint | Purpose |

|---|---|---|

| PATCH | /api/facility/issues/\[issueId] | Update an assigned issue |

| PATCH | /api/facility/notifications/\[notificationId]/read | Mark a notification as read |

| PATCH | /api/facility/resource-requests/\[requestId] | Manage resource requests |

| PATCH | /api/facility/room-requests/\[requestId] | Manage room requests |

| PATCH | /api/facility/rooms/\[roomId]/block | Block a room |



\## 3. Issue Management



The issue endpoint handles updates to facility-related issues using their unique issue identifiers.



\## 4. Notification Management



The notification endpoint supports marking facility notifications as read.



\## 5. Room Management



The room blocking endpoint supports managing room availability when a facility cannot be used.



\## 6. Security



API access should be restricted to authenticated and authorized users according to their assigned roles.



\## 7. Technologies



\- Next.js API Routes

\- JavaScript

\- PostgreSQL

\- Prisma ORM



\## 8. Conclusion



The Facility Officer API supports communication between the dashboard and the backend services responsible for facility operations.

