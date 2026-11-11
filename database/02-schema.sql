-- Reference schema for PeopleHub (Phase 2 tables).
-- In development, Hibernate creates the same tables automatically (ddl-auto: update).
-- Use this script to build the schema by hand, for example on a fresh server.
-- Later phases add more tables (users, attendance, leave and so on).

USE peoplehub;

CREATE TABLE designations (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  title       VARCHAR(100) NOT NULL,
  created_at  DATETIME(6)  NOT NULL,
  updated_at  DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uk_designations_title UNIQUE (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The department head column is linked to employees AFTER employees exists
-- (departments and employees point at each other).
CREATE TABLE departments (
  id                BIGINT       NOT NULL AUTO_INCREMENT,
  name              VARCHAR(100) NOT NULL,
  description       VARCHAR(255) NULL,
  head_employee_id  BIGINT       NULL,
  created_at        DATETIME(6)  NOT NULL,
  updated_at        DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uk_departments_name UNIQUE (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE employees (
  id              BIGINT       NOT NULL AUTO_INCREMENT,
  employee_code   VARCHAR(20)  NOT NULL,
  first_name      VARCHAR(80)  NOT NULL,
  last_name       VARCHAR(80)  NOT NULL,
  email           VARCHAR(150) NOT NULL,
  phone           VARCHAR(20)  NULL,
  address         VARCHAR(255) NULL,
  joining_date    DATE         NOT NULL,
  status          ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  department_id   BIGINT       NOT NULL,
  designation_id  BIGINT       NOT NULL,
  created_at      DATETIME(6)  NOT NULL,
  updated_at      DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uk_employees_email UNIQUE (email),
  CONSTRAINT uk_employees_code UNIQUE (employee_code),
  KEY idx_employees_status (status),
  KEY idx_employees_last_name (last_name),
  CONSTRAINT fk_employees_department FOREIGN KEY (department_id) REFERENCES departments (id),
  CONSTRAINT fk_employees_designation FOREIGN KEY (designation_id) REFERENCES designations (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE departments
  ADD CONSTRAINT fk_departments_head FOREIGN KEY (head_employee_id) REFERENCES employees (id);