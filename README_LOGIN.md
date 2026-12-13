\# CampusFlow – Login System Documentation



\## 1. Overview



The CampusFlow Login System provides secure access to the CampusFlow Resource Hub. Registered users can log in using their credentials and access the system according to their assigned user roles.



\## 2. Login Features



\- User authentication using registered credentials.

\- Email and password-based login.

\- Role-based dashboard redirection.

\- Session-based authentication.

\- Access control for authorized users.

\- Error handling for invalid login credentials.



\## 3. Login Process



1\. The user opens the CampusFlow login page.

2\. The user enters their registered email address and password.

3\. The login form sends the credentials to the authentication API.

4\. The system validates the submitted credentials.

5\. If authentication is successful, a user session is created.

6\. The system redirects the user to the appropriate dashboard based on their assigned role.



\## 4. Authentication API



\*\*Login Endpoint\*\*



`POST /api/auth/login`



The login API handles user authentication and establishes the authenticated session.



\*\*Related Authentication Endpoints\*\*



\- `GET /api/auth/me` – Retrieves the currently authenticated user's information.

\- `POST /api/auth/logout` – Logs out the authenticated user and terminates the session.



\## 5. Role-Based Access



CampusFlow supports different user roles. After successful authentication, users are directed to the relevant dashboard according to their assigned permissions.



\## 6. Security



\- Authentication is required to access protected resources.

\- Password validation is handled by the authentication system.

\- Session-based authentication is used to maintain login state.

\- Unauthorized access is restricted through role-based access control.



\## 7. Technologies Used



\- Next.js

\- JavaScript

\- React

\- PostgreSQL

\- Prisma ORM



\## 8. Conclusion



The CampusFlow Login System provides a centralized authentication process that allows registered users to securely access the system and its role-specific functionalities.

