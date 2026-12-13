\# CampusFlow – Authentication and Session Management



\## 1. Overview



The CampusFlow authentication module manages secure user access to the Resource Hub.



\## 2. Authentication Features



\- Email and password authentication.

\- User credential validation.

\- Session creation and management.

\- Role-based access control.

\- Protected dashboard access.

\- User logout functionality.



\## 3. Authentication Endpoints



| Method | Endpoint | Description |

|---|---|---|

| POST | /api/auth/login | Authenticate users |

| GET | /api/auth/me | Retrieve current user information |

| POST | /api/auth/logout | End the current session |

| POST | /api/auth/register | Register new users |



\## 4. Session Management



The system creates an authenticated session after successful login. The session is used to identify the current user and control access to protected resources.



\## 5. Authorization



Users can access features according to their assigned roles and permissions.



\## 6. Technologies



\- Next.js

\- JavaScript

\- React

\- PostgreSQL

\- Prisma ORM



\## 7. Conclusion



The authentication module provides centralized access management for CampusFlow.

