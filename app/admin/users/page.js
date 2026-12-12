
import Link from "next/link";
import { prisma } from "../../../lib/prisma.js";
import UserActions from "./user-actions.js";
import styles from "./users.module.css";

const PAGE_SIZE = 10;

const VALID_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"];

function getParam(value) {
  return Array.isArray(value) ? value[0] : value;
}

function formatStatus(status) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function buildPageHref({ q, status, roleId }, page) {
  const params = new URLSearchParams();

  if (q) params.set("q", q);
  if (status) params.set("status", status);
  if (roleId) params.set("role", roleId);

  params.set("page", String(page));

  return `/admin/users?${params.toString()}`;
}

export default async function UserManagementPage({ searchParams }) {
  const params = await searchParams;

  const search = (getParam(params?.q) || "")
    .trim()
    .slice(0, 100);

  const requestedStatus = getParam(params?.status) || "";

  const status = VALID_STATUSES.includes(requestedStatus)
    ? requestedStatus
    : "";

  const requestedRoleId = getParam(params?.role) || "";

  const roleId = /^\d+$/.test(requestedRoleId) &&
    BigInt(requestedRoleId) > 0n
    ? requestedRoleId
    : "";

  const requestedPage = Number.parseInt(
    getParam(params?.page) || "1",
    10
  );

  const safeRequestedPage =
    Number.isInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  // Build database filters.
  const where = {
    AND: [
      ...(search
        ? [
            {
              OR: [
                {
                  fullName: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
                {
                  email: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
              ],
            },
          ]
        : []),

      ...(status ? [{ status }] : []),

      ...(roleId
        ? [
            {
              userRoles: {
                some: {
                  roleId: BigInt(roleId),
                },
              },
            },
          ]
        : []),
    ],
  };

  // Fetch statistics, roles and filtered count.
  const [
    totalUsers,
    activeUsers,
    inactiveUsers,
    suspendedUsers,
    roles,
    filteredUsers,
  ] = await Promise.all([
    prisma.user.count(),

    prisma.user.count({
      where: { status: "ACTIVE" },
    }),

    prisma.user.count({
      where: { status: "INACTIVE" },
    }),

    prisma.user.count({
      where: { status: "SUSPENDED" },
    }),

    prisma.role.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    }),

    prisma.user.count({ where }),
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers / PAGE_SIZE)
  );

  const currentPage = Math.min(
    safeRequestedPage,
    totalPages
  );

  // Fetch current page of users.
  const users = await prisma.user.findMany({
    where,

    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      status: true,
      createdAt: true,

      userRoles: {
        select: {
          roleId: true,
          role: {
            select: {
              name: true,
            },
          },
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },

    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const statistics = [
    {
      label: "Total Users",
      value: totalUsers,
      className: styles.statPurple,
    },
    {
      label: "Active Users",
      value: activeUsers,
      className: styles.statGreen,
    },
    {
      label: "Inactive Users",
      value: inactiveUsers,
      className: styles.statAmber,
    },
    {
      label: "Suspended Users",
      value: suspendedUsers,
      className: styles.statRed,
    },
  ];

  const activeFilters = {
    q: search,
    status,
    roleId,
  };

  const roleOptions = roles.map((role) => ({
    id: role.id.toString(),
    name: role.name,
  }));

  return (
    <div className={styles.usersPage}>
      {/* Page heading */}
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.breadcrumb}>
            Administration / User Management
          </p>

          <h1>User Management</h1>

          <p>
            View, search and manage registered campus accounts.
          </p>
        </div>

        <div className={styles.headingActions}>
          <span className={styles.totalLabel}>
            {totalUsers.toLocaleString()} registered accounts
          </span>

          <UserActions
            mode="create"
            roles={roleOptions}
          />
        </div>
      </header>

      {/* Statistics */}
      <section
        className={styles.statsGrid}
        aria-label="User statistics"
      >
        {statistics.map((stat) => (
          <article
            className={styles.statCard}
            key={stat.label}
          >
            <span className={styles.statLabel}>
              {stat.label}
            </span>

            <strong className={styles.statValue}>
              {stat.value.toLocaleString()}
            </strong>
          </article>
        ))}
      </section>

      {/* User directory */}
      <section className={styles.directorySection}>
        <div className={styles.sectionHeading}>
          <div>
            <h2>Campus users</h2>
            <p>
              Search and filter user accounts in the system.
            </p>
          </div>

          <span className={styles.resultCount}>
            {filteredUsers.toLocaleString()} results
          </span>
        </div>

        {/* Filters */}
        <form
          className={styles.filters}
          action="/admin/users"
          method="GET"
        >
          <input
            className={styles.searchInput}
            type="search"
            name="q"
            placeholder="Search by name or email..."
            defaultValue={search}
            maxLength={100}
          />

          <select
            className={styles.filterSelect}
            name="status"
            defaultValue={status}
            aria-label="Filter by account status"
          >
            <option value="">All statuses</option>

            {VALID_STATUSES.map((item) => (
              <option value={item} key={item}>
                {formatStatus(item)}
              </option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            name="role"
            defaultValue={roleId}
            aria-label="Filter by role"
          >
            <option value="">All roles</option>

            {roleOptions.map((role) => (
              <option value={role.id} key={role.id}>
                {role.name}
              </option>
            ))}
          </select>

          <button
            className={styles.searchButton}
            type="submit"
          >
            Apply filters
          </button>

          <Link
            className={styles.clearButton}
            href="/admin/users"
          >
            Clear
          </Link>
        </form>

        {/* User table */}
        <div className={styles.tableWrapper}>
          <table className={styles.userTable}>
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Roles</th>
                <th scope="col">Status</th>
                <th scope="col">Date registered</th>
                <th scope="col">Account ID</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user) => {
                const userRoles = user.userRoles.map(
                  (item) => item.role.name
                );

                const editableUser = {
                  id: user.id.toString(),
                  fullName: user.fullName,
                  email: user.email,
                  phone: user.phone || "",
                  status: user.status,

                  roleIds: user.userRoles.map(
                    (item) => item.roleId.toString()
                  ),
                };

                return (
                  <tr key={user.id.toString()}>
                    <td>
                      <div className={styles.userIdentity}>
                        <span className={styles.avatar}>
                          {user.fullName
                            .trim()
                            .charAt(0)
                            .toUpperCase() || "U"}
                        </span>

                        <div className={styles.userDetails}>
                          <strong>{user.fullName}</strong>
                          <span>{user.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className={styles.roleList}>
                        {userRoles.length > 0 ? (
                          userRoles.map((role) => (
                            <span
                              className={styles.roleBadge}
                              key={role}
                            >
                              {role}
                            </span>
                          ))
                        ) : (
                          <span className={styles.noRole}>
                            No role assigned
                          </span>
                        )}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          styles[user.status.toLowerCase()]
                        }`}
                      >
                        <span className={styles.statusDot} />
                        {formatStatus(user.status)}
                      </span>
                    </td>

                    <td className={styles.dateCell}>
                      {new Intl.DateTimeFormat("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      }).format(user.createdAt)}
                    </td>

                    <td className={styles.idCell}>
                      #{user.id.toString()}
                    </td>

                    <td>
                      <UserActions
                        mode="edit"
                        user={editableUser}
                        roles={roleOptions}
                      />
                    </td>
                  </tr>
                );
              })}

              {users.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <div className={styles.emptyState}>
                      <strong>No users found</strong>

                      <p>
                        Try changing your search or filter criteria.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <footer className={styles.pagination}>
          <span>
            Showing{" "}
            {filteredUsers === 0
              ? 0
              : (currentPage - 1) * PAGE_SIZE + 1}
            {"–"}
            {Math.min(
              currentPage * PAGE_SIZE,
              filteredUsers
            )}{" "}
            of {filteredUsers} users
          </span>

          <div className={styles.paginationActions}>
            {currentPage > 1 ? (
              <Link
                className={styles.pageButton}
                href={buildPageHref(
                  activeFilters,
                  currentPage - 1
                )}
              >
                Previous
              </Link>
            ) : (
              <span className={styles.disabledPageButton}>
                Previous
              </span>
            )}

            <span className={styles.pageNumber}>
              Page {currentPage} of {totalPages}
            </span>

            {currentPage < totalPages ? (
              <Link
                className={styles.pageButton}
                href={buildPageHref(
                  activeFilters,
                  currentPage + 1
                )}
              >
                Next
              </Link>
            ) : (
              <span className={styles.disabledPageButton}>
                Next
              </span>
            )}
          </div>
        </footer>
      </section>
    </div>
  );
}
