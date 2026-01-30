CREATE TABLE IF NOT EXISTS employees (
  employee_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  call_sign VARCHAR(60) NULL,
  rank_title VARCHAR(60) NULL,
  pay_type VARCHAR(60) NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'active',
  internal_notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (employee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS roles (
  role_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_name VARCHAR(80) NOT NULL,
  hierarchy_level INT NOT NULL,
  is_immutable TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id),
  UNIQUE KEY uq_roles_name (role_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS permissions (
  permission_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  permission_code VARCHAR(120) NOT NULL,
  description VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (permission_id),
  UNIQUE KEY uq_permissions_code (permission_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_permission_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id BIGINT UNSIGNED NOT NULL,
  permission_id BIGINT UNSIGNED NOT NULL,
  assigned_by_employee_id BIGINT UNSIGNED NOT NULL,
  assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at TIMESTAMP NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (role_permission_id),
  KEY idx_role_permissions_role (role_id),
  KEY idx_role_permissions_permission (permission_id),
  CONSTRAINT fk_role_permissions_role
    FOREIGN KEY (role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_role_permissions_permission
    FOREIGN KEY (permission_id) REFERENCES permissions(permission_id),
  CONSTRAINT fk_role_permissions_assigned_by
    FOREIGN KEY (assigned_by_employee_id) REFERENCES employees(employee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS employee_role_assignments (
  assignment_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_id BIGINT UNSIGNED NOT NULL,
  role_id BIGINT UNSIGNED NOT NULL,
  assigned_by_employee_id BIGINT UNSIGNED NOT NULL,
  assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at TIMESTAMP NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (assignment_id),
  KEY idx_role_assignments_employee (employee_id),
  KEY idx_role_assignments_role (role_id),
  CONSTRAINT fk_role_assignments_employee
    FOREIGN KEY (employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_role_assignments_role
    FOREIGN KEY (role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_role_assignments_assigned_by
    FOREIGN KEY (assigned_by_employee_id) REFERENCES employees(employee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS change_requests (
  change_request_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  entity_type VARCHAR(40) NOT NULL,
  entity_id BIGINT UNSIGNED NULL,
  action_type VARCHAR(40) NOT NULL,
  payload JSON NOT NULL,
  status VARCHAR(20) NOT NULL,
  submitted_by_employee_id BIGINT UNSIGNED NOT NULL,
  submitted_by_role_id BIGINT UNSIGNED NOT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  validated_by_employee_id BIGINT UNSIGNED NULL,
  validated_by_role_id BIGINT UNSIGNED NULL,
  validated_at TIMESTAMP NULL,
  approved_by_employee_id BIGINT UNSIGNED NULL,
  approved_by_role_id BIGINT UNSIGNED NULL,
  approved_at TIMESTAMP NULL,
  reason TEXT NULL,
  validation_notes TEXT NULL,
  approval_notes TEXT NULL,
  PRIMARY KEY (change_request_id),
  KEY idx_change_requests_entity (entity_type, entity_id),
  KEY idx_change_requests_status (status),
  CONSTRAINT fk_change_requests_submitted_by
    FOREIGN KEY (submitted_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_change_requests_submitted_role
    FOREIGN KEY (submitted_by_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_change_requests_validated_by
    FOREIGN KEY (validated_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_change_requests_validated_role
    FOREIGN KEY (validated_by_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_change_requests_approved_by
    FOREIGN KEY (approved_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_change_requests_approved_role
    FOREIGN KEY (approved_by_role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_employee_id BIGINT UNSIGNED NOT NULL,
  actor_role_id BIGINT UNSIGNED NOT NULL,
  action_type VARCHAR(60) NOT NULL,
  target_type VARCHAR(60) NOT NULL,
  target_id BIGINT UNSIGNED NULL,
  before_state JSON NULL,
  after_state JSON NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (audit_id),
  KEY idx_audit_logs_target (target_type, target_id),
  CONSTRAINT fk_audit_logs_actor
    FOREIGN KEY (actor_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_audit_logs_actor_role
    FOREIGN KEY (actor_role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS disputes (
  dispute_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  target_type VARCHAR(60) NOT NULL,
  target_id BIGINT UNSIGNED NOT NULL,
  status VARCHAR(20) NOT NULL,
  reason TEXT NOT NULL,
  raised_by_employee_id BIGINT UNSIGNED NOT NULL,
  raised_by_role_id BIGINT UNSIGNED NOT NULL,
  raised_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_by_employee_id BIGINT UNSIGNED NULL,
  resolved_by_role_id BIGINT UNSIGNED NULL,
  resolved_at TIMESTAMP NULL,
  resolution_notes TEXT NULL,
  PRIMARY KEY (dispute_id),
  KEY idx_disputes_target (target_type, target_id),
  KEY idx_disputes_status (status),
  CONSTRAINT fk_disputes_raised_by
    FOREIGN KEY (raised_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_disputes_raised_role
    FOREIGN KEY (raised_by_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_disputes_resolved_by
    FOREIGN KEY (resolved_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_disputes_resolved_role
    FOREIGN KEY (resolved_by_role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS stations (
  station_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  location VARCHAR(120) NOT NULL,
  max_capacity INT NOT NULL,
  inspection_frequency_days INT NOT NULL,
  last_approved_inspection_id BIGINT UNSIGNED NULL,
  last_approved_inspection_at TIMESTAMP NULL,
  last_approved_fuel_level INT NULL,
  last_approved_inspector_id BIGINT UNSIGNED NULL,
  notes TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (station_id),
  KEY idx_stations_frequency (inspection_frequency_days),
  CONSTRAINT fk_stations_last_inspector
    FOREIGN KEY (last_approved_inspector_id) REFERENCES employees(employee_id),
  CONSTRAINT chk_stations_frequency CHECK (inspection_frequency_days IN (1, 3, 5, 7))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS inspections (
  inspection_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  station_id BIGINT UNSIGNED NOT NULL,
  inspector_employee_id BIGINT UNSIGNED NOT NULL,
  inspector_role_id BIGINT UNSIGNED NOT NULL,
  fuel_level INT NOT NULL,
  notes TEXT NULL,
  status VARCHAR(20) NOT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  validated_by_employee_id BIGINT UNSIGNED NULL,
  validated_by_role_id BIGINT UNSIGNED NULL,
  validated_at TIMESTAMP NULL,
  approved_by_employee_id BIGINT UNSIGNED NULL,
  approved_by_role_id BIGINT UNSIGNED NULL,
  approved_at TIMESTAMP NULL,
  PRIMARY KEY (inspection_id),
  KEY idx_inspections_station (station_id),
  KEY idx_inspections_status (status),
  CONSTRAINT fk_inspections_station
    FOREIGN KEY (station_id) REFERENCES stations(station_id),
  CONSTRAINT fk_inspections_inspector
    FOREIGN KEY (inspector_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_inspections_inspector_role
    FOREIGN KEY (inspector_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_inspections_validated_by
    FOREIGN KEY (validated_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_inspections_validated_role
    FOREIGN KEY (validated_by_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_inspections_approved_by
    FOREIGN KEY (approved_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_inspections_approved_role
    FOREIGN KEY (approved_by_role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS routes (
  route_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  created_by_employee_id BIGINT UNSIGNED NOT NULL,
  created_by_role_id BIGINT UNSIGNED NOT NULL,
  assigned_driver_employee_id BIGINT UNSIGNED NOT NULL,
  planned_fuel_amount INT NOT NULL,
  payment_amount INT NOT NULL,
  status VARCHAR(20) NOT NULL,
  notes TEXT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  validated_by_employee_id BIGINT UNSIGNED NULL,
  validated_by_role_id BIGINT UNSIGNED NULL,
  validated_at TIMESTAMP NULL,
  approved_by_employee_id BIGINT UNSIGNED NULL,
  approved_by_role_id BIGINT UNSIGNED NULL,
  approved_at TIMESTAMP NULL,
  PRIMARY KEY (route_id),
  KEY idx_routes_status (status),
  KEY idx_routes_driver (assigned_driver_employee_id),
  CONSTRAINT fk_routes_created_by
    FOREIGN KEY (created_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_routes_created_role
    FOREIGN KEY (created_by_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_routes_driver
    FOREIGN KEY (assigned_driver_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_routes_validated_by
    FOREIGN KEY (validated_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_routes_validated_role
    FOREIGN KEY (validated_by_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_routes_approved_by
    FOREIGN KEY (approved_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_routes_approved_role
    FOREIGN KEY (approved_by_role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS route_stations (
  route_station_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  route_id BIGINT UNSIGNED NOT NULL,
  station_id BIGINT UNSIGNED NOT NULL,
  stop_order INT NOT NULL,
  PRIMARY KEY (route_station_id),
  KEY idx_route_stations_route (route_id),
  KEY idx_route_stations_station (station_id),
  CONSTRAINT fk_route_stations_route
    FOREIGN KEY (route_id) REFERENCES routes(route_id),
  CONSTRAINT fk_route_stations_station
    FOREIGN KEY (station_id) REFERENCES stations(station_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS route_completions (
  route_completion_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  route_id BIGINT UNSIGNED NOT NULL,
  driver_employee_id BIGINT UNSIGNED NOT NULL,
  driver_role_id BIGINT UNSIGNED NOT NULL,
  completion_notes TEXT NULL,
  status VARCHAR(20) NOT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  validated_by_employee_id BIGINT UNSIGNED NULL,
  validated_by_role_id BIGINT UNSIGNED NULL,
  validated_at TIMESTAMP NULL,
  approved_by_employee_id BIGINT UNSIGNED NULL,
  approved_by_role_id BIGINT UNSIGNED NULL,
  approved_at TIMESTAMP NULL,
  PRIMARY KEY (route_completion_id),
  KEY idx_route_completions_route (route_id),
  KEY idx_route_completions_status (status),
  CONSTRAINT fk_route_completions_route
    FOREIGN KEY (route_id) REFERENCES routes(route_id),
  CONSTRAINT fk_route_completions_driver
    FOREIGN KEY (driver_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_route_completions_driver_role
    FOREIGN KEY (driver_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_route_completions_validated_by
    FOREIGN KEY (validated_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_route_completions_validated_role
    FOREIGN KEY (validated_by_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_route_completions_approved_by
    FOREIGN KEY (approved_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_route_completions_approved_role
    FOREIGN KEY (approved_by_role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS contracts (
  contract_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(160) NOT NULL,
  partner_name VARCHAR(160) NOT NULL,
  description TEXT NULL,
  start_date DATE NOT NULL,
  optional_end_date DATE NULL,
  status VARCHAR(20) NOT NULL,
  submitted_by_employee_id BIGINT UNSIGNED NOT NULL,
  submitted_by_role_id BIGINT UNSIGNED NOT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  validated_by_employee_id BIGINT UNSIGNED NULL,
  validated_by_role_id BIGINT UNSIGNED NULL,
  validated_at TIMESTAMP NULL,
  approved_by_employee_id BIGINT UNSIGNED NULL,
  approved_by_role_id BIGINT UNSIGNED NULL,
  approved_at TIMESTAMP NULL,
  PRIMARY KEY (contract_id),
  KEY idx_contracts_status (status),
  CONSTRAINT fk_contracts_submitted_by
    FOREIGN KEY (submitted_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_contracts_submitted_role
    FOREIGN KEY (submitted_by_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_contracts_validated_by
    FOREIGN KEY (validated_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_contracts_validated_role
    FOREIGN KEY (validated_by_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_contracts_approved_by
    FOREIGN KEY (approved_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_contracts_approved_role
    FOREIGN KEY (approved_by_role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS payroll_batches (
  payroll_batch_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  status VARCHAR(20) NOT NULL,
  submitted_by_employee_id BIGINT UNSIGNED NOT NULL,
  submitted_by_role_id BIGINT UNSIGNED NOT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  validated_by_employee_id BIGINT UNSIGNED NULL,
  validated_by_role_id BIGINT UNSIGNED NULL,
  validated_at TIMESTAMP NULL,
  approved_by_employee_id BIGINT UNSIGNED NULL,
  approved_by_role_id BIGINT UNSIGNED NULL,
  approved_at TIMESTAMP NULL,
  PRIMARY KEY (payroll_batch_id),
  KEY idx_payroll_batches_status (status),
  CONSTRAINT fk_payroll_batches_submitted_by
    FOREIGN KEY (submitted_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_payroll_batches_submitted_role
    FOREIGN KEY (submitted_by_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_payroll_batches_validated_by
    FOREIGN KEY (validated_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_payroll_batches_validated_role
    FOREIGN KEY (validated_by_role_id) REFERENCES roles(role_id),
  CONSTRAINT fk_payroll_batches_approved_by
    FOREIGN KEY (approved_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_payroll_batches_approved_role
    FOREIGN KEY (approved_by_role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS payroll_items (
  payroll_item_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  payroll_batch_id BIGINT UNSIGNED NOT NULL,
  source_type VARCHAR(40) NOT NULL,
  source_id BIGINT UNSIGNED NOT NULL,
  employee_id BIGINT UNSIGNED NOT NULL,
  amount INT NULL,
  status VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  voided_by_employee_id BIGINT UNSIGNED NULL,
  voided_by_role_id BIGINT UNSIGNED NULL,
  voided_at TIMESTAMP NULL,
  void_reason TEXT NULL,
  PRIMARY KEY (payroll_item_id),
  UNIQUE KEY uq_payroll_items_source (source_type, source_id),
  KEY idx_payroll_items_batch (payroll_batch_id),
  KEY idx_payroll_items_employee (employee_id),
  CONSTRAINT fk_payroll_items_batch
    FOREIGN KEY (payroll_batch_id) REFERENCES payroll_batches(payroll_batch_id),
  CONSTRAINT fk_payroll_items_employee
    FOREIGN KEY (employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_payroll_items_voided_by
    FOREIGN KEY (voided_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_payroll_items_voided_role
    FOREIGN KEY (voided_by_role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS payments (
  payment_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  payroll_item_id BIGINT UNSIGNED NOT NULL,
  amount INT NOT NULL,
  paid_by_employee_id BIGINT UNSIGNED NOT NULL,
  paid_by_role_id BIGINT UNSIGNED NOT NULL,
  paid_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes TEXT NULL,
  PRIMARY KEY (payment_id),
  UNIQUE KEY uq_payments_item (payroll_item_id),
  CONSTRAINT fk_payments_item
    FOREIGN KEY (payroll_item_id) REFERENCES payroll_items(payroll_item_id),
  CONSTRAINT fk_payments_paid_by
    FOREIGN KEY (paid_by_employee_id) REFERENCES employees(employee_id),
  CONSTRAINT fk_payments_paid_role
    FOREIGN KEY (paid_by_role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO roles (role_name, hierarchy_level, is_immutable, is_active)
VALUES
  ('Driver', 1, 0, 1),
  ('Inspector', 2, 0, 1),
  ('Dispatcher', 3, 0, 1),
  ('Manager', 4, 0, 1),
  ('Owner', 5, 1, 1)
ON DUPLICATE KEY UPDATE role_name = role_name;

INSERT INTO permissions (permission_code, description, is_active)
VALUES
  ('view_employees', 'View employee profiles', 1),
  ('submit_employee_change', 'Submit employee change requests', 1),
  ('validate_employee_change', 'Validate employee change requests', 1),
  ('approve_employee_change', 'Approve employee change requests', 1),
  ('view_roles', 'View roles', 1),
  ('submit_role_change', 'Submit role change requests', 1),
  ('validate_role_change', 'Validate role change requests', 1),
  ('approve_role_change', 'Approve role change requests', 1),
  ('view_permissions', 'View permissions', 1),
  ('submit_permission_change', 'Submit permission change requests', 1),
  ('validate_permission_change', 'Validate permission change requests', 1),
  ('approve_permission_change', 'Approve permission change requests', 1),
  ('view_stations', 'View stations', 1),
  ('submit_station_change', 'Submit station change requests', 1),
  ('validate_station_change', 'Validate station change requests', 1),
  ('approve_station_change', 'Approve station change requests', 1),
  ('view_inspections', 'View inspections', 1),
  ('submit_inspection', 'Submit inspections', 1),
  ('validate_inspection', 'Validate inspections', 1),
  ('approve_inspection', 'Approve inspections', 1),
  ('view_routes', 'View routes', 1),
  ('submit_route_plan', 'Submit route plans', 1),
  ('validate_route_plan', 'Validate route plans', 1),
  ('approve_route_plan', 'Approve route plans', 1),
  ('view_route_completions', 'View route completions', 1),
  ('submit_route_completion', 'Submit route completion', 1),
  ('validate_route_completion', 'Validate route completion', 1),
  ('approve_route_completion', 'Approve route completion', 1),
  ('view_contracts', 'View contracts', 1),
  ('submit_contract', 'Submit contracts', 1),
  ('validate_contract', 'Validate contracts', 1),
  ('approve_contract', 'Approve contracts', 1),
  ('view_payroll', 'View payroll data', 1),
  ('submit_payroll_batch', 'Submit payroll batches', 1),
  ('validate_payroll_batch', 'Validate payroll batches', 1),
  ('approve_payroll_batch', 'Approve payroll batches', 1),
  ('record_payment', 'Record payments', 1),
  ('void_payroll_item', 'Void payroll items', 1),
  ('submit_role_assignment_change', 'Submit role assignment requests', 1),
  ('validate_role_assignment_change', 'Validate role assignment requests', 1),
  ('approve_role_assignment_change', 'Approve role assignment requests', 1),
  ('submit_role_permission_change', 'Submit role permission requests', 1),
  ('validate_role_permission_change', 'Validate role permission requests', 1),
  ('approve_role_permission_change', 'Approve role permission requests', 1),
  ('view_change_requests', 'View change requests', 1),
  ('view_audit_log', 'View audit logs', 1),
  ('raise_dispute', 'Raise disputes', 1),
  ('resolve_dispute', 'Resolve disputes', 1),
  ('view_disputes', 'View disputes', 1)
ON DUPLICATE KEY UPDATE permission_code = permission_code;
