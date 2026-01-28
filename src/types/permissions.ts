export const PermissionCodes = {
  VIEW_EMPLOYEES: "view_employees",
  SUBMIT_EMPLOYEE_CHANGE: "submit_employee_change",
  VALIDATE_EMPLOYEE_CHANGE: "validate_employee_change",
  APPROVE_EMPLOYEE_CHANGE: "approve_employee_change",
  VIEW_ROLES: "view_roles",
  SUBMIT_ROLE_CHANGE: "submit_role_change",
  VALIDATE_ROLE_CHANGE: "validate_role_change",
  APPROVE_ROLE_CHANGE: "approve_role_change",
  VIEW_PERMISSIONS: "view_permissions",
  SUBMIT_PERMISSION_CHANGE: "submit_permission_change",
  VALIDATE_PERMISSION_CHANGE: "validate_permission_change",
  APPROVE_PERMISSION_CHANGE: "approve_permission_change",
  SUBMIT_ROLE_ASSIGNMENT_CHANGE: "submit_role_assignment_change",
  VALIDATE_ROLE_ASSIGNMENT_CHANGE: "validate_role_assignment_change",
  APPROVE_ROLE_ASSIGNMENT_CHANGE: "approve_role_assignment_change",
  SUBMIT_ROLE_PERMISSION_CHANGE: "submit_role_permission_change",
  VALIDATE_ROLE_PERMISSION_CHANGE: "validate_role_permission_change",
  APPROVE_ROLE_PERMISSION_CHANGE: "approve_role_permission_change",
  VIEW_CHANGE_REQUESTS: "view_change_requests",
  VIEW_AUDIT_LOG: "view_audit_log",
  RAISE_DISPUTE: "raise_dispute",
  RESOLVE_DISPUTE: "resolve_dispute",
  VIEW_DISPUTES: "view_disputes",
} as const;

export type PermissionCode =
  (typeof PermissionCodes)[keyof typeof PermissionCodes];
