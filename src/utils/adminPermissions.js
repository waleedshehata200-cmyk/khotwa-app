/**
 * Admin role and permission definitions.
 * The superadmin can assign roles to other users via the admins collection.
 */

export const ADMIN_ROLES = {
  superadmin: {
    label: "مدير عام",
    description: "كل الصلاحيات وإدارة الأدمنز",
    permissions: ["all"],
  },
  content_admin: {
    label: "مسؤول محتوى",
    description: "إدارة المواد والوحدات والدروس والاختبارات",
    permissions: ["subjects", "units", "quizzes"],
  },
  support_admin: {
    label: "مسؤول دعم",
    description: "طلبات الاشتراك والإحصائيات",
    permissions: ["requests", "analytics"],
  },
  billing_admin: {
    label: "مسؤول اشتراكات",
    description: "إدارة الباقات والخطط",
    permissions: ["subscriptions"],
  },
};

/** Map each admin tab to the required permission key. */
export const TAB_PERMISSIONS = {
  subjects: "subjects",
  units: "units",
  quizzes: "quizzes",
  subscriptions: "subscriptions",
  requests: "requests",
  analytics: "analytics",
  admins: "admins",
};

/**
 * Check if a role has a specific permission.
 * @param {string|null} role
 * @param {string} permission
 * @returns {boolean}
 */
export function hasPermission(role, permission) {
  if (!role) return false;
  const config = ADMIN_ROLES[role];
  if (!config) return false;
  return config.permissions.includes("all") || config.permissions.includes(permission);
}

/**
 * Get the list of tab keys the role is allowed to access.
 * @param {string|null} role
 * @returns {string[]}
 */
export function getAllowedTabs(role) {
  if (!role) return [];
  return Object.keys(TAB_PERMISSIONS).filter((tab) => hasPermission(role, TAB_PERMISSIONS[tab]));
}

/**
 * Check if the role can manage other admins (superadmin only).
 * @param {string|null} role
 * @returns {boolean}
 */
export function canManageAdmins(role) {
  return role === "superadmin";
}
