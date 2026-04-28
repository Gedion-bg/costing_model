-- =============================================================================
-- South Spring Suite v3.0 – Initial Database Schema (CORRECTED)
-- =============================================================================
CREATE DATABASE IF NOT EXISTS southspring_dev
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE southspring_dev;

-- -----------------------------------------------------------------------------
-- 1. SKU Master
-- -----------------------------------------------------------------------------
CREATE TABLE sku_master (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT 'Internal unique ID',
    sku_code VARCHAR(20) UNIQUE NOT NULL COMMENT 'Product code: 2.0L, 1.2L, 0.6L, 0.35L',
    description VARCHAR(100) COMMENT 'Human-readable description',
    bph INT NOT NULL COMMENT 'Bottles Per Hour – machine speed for this product',
    preform_weight_grams DECIMAL(10,4) NOT NULL COMMENT 'Weight of a single preform in grams',
    is_active BOOLEAN DEFAULT TRUE COMMENT 'Whether this product is currently in production',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='Master list of all bottle sizes we produce';

-- -----------------------------------------------------------------------------
-- 2. Material Registry
-- -----------------------------------------------------------------------------
CREATE TABLE material_registry (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    component_id VARCHAR(20) UNIQUE NOT NULL COMMENT 'Standardized code: PF-200, CAP-STD, etc.',
    component_name VARCHAR(100) NOT NULL COMMENT 'Human-readable name',
    base_unit_cost DECIMAL(18,4) NOT NULL COMMENT 'Standard cost per unit (ETB)',
    currency_code VARCHAR(3) DEFAULT 'ETB' COMMENT 'Currency of the cost',
    unit VARCHAR(20) NOT NULL COMMENT 'Unit of measure: pcs, kg, L, etc.',
    effective_date DATE NOT NULL COMMENT 'Date from which this cost is valid',
    expiry_date DATE DEFAULT NULL COMMENT 'Date when this cost expires (NULL = current)',
    source VARCHAR(50) COMMENT 'Where this cost came from: Supplier Invoice, PET Index, Manual',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_component_effective (component_id, effective_date)
) ENGINE=InnoDB COMMENT='Master list of all raw materials and their standard costs';

-- -----------------------------------------------------------------------------
-- 3. BOM Definitions
-- -----------------------------------------------------------------------------
CREATE TABLE bom_definitions (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    sku_id INT NOT NULL COMMENT 'Which product this ingredient belongs to',
    material_id INT NOT NULL COMMENT 'Which raw material is used',
    quantity_required DECIMAL(12,6) NOT NULL COMMENT 'How much of the material per bottle',
    unit VARCHAR(20) NOT NULL COMMENT 'Unit of measure for this quantity',
    wastage_buffer DECIMAL(5,4) DEFAULT 0.0000 COMMENT 'Acceptable waste percentage (e.g., 0.02 = 2%)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE RESTRICT,
    FOREIGN KEY (material_id) REFERENCES material_registry(id) ON DELETE RESTRICT,
    INDEX idx_sku_material (sku_id, material_id)
) ENGINE=InnoDB COMMENT='Bill of Materials – the exact recipe for each bottle size';

-- -----------------------------------------------------------------------------
-- 4. Ledger Mappings
-- -----------------------------------------------------------------------------
CREATE TABLE ledger_mappings (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    account_id VARCHAR(20) UNIQUE NOT NULL COMMENT 'Peachtree account number (e.g., 5110)',
    account_name VARCHAR(100) COMMENT 'Account description from Peachtree',
    cost_pool ENUM('DM', 'DL', 'FO', 'SD', 'ADMIN', 'EXCLUDE') NOT NULL,
    allocation_driver VARCHAR(50) COMMENT 'How costs are spread to products',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='Maps Peachtree General Ledger accounts to internal cost pools';

-- -----------------------------------------------------------------------------
-- 5. Staging Ledger Entries
-- -----------------------------------------------------------------------------
CREATE TABLE stg_ledger_entries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    account_id VARCHAR(20) NOT NULL,
    account_name VARCHAR(255),
    period DATE NOT NULL,
    balance DECIMAL(18,4) NOT NULL,
    source_file VARCHAR(255),
    row_hash CHAR(64),
    imported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_account_period (account_id, period)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 6. GL Balances
-- -----------------------------------------------------------------------------
CREATE TABLE gl_balances (
    id INT AUTO_INCREMENT PRIMARY KEY,
    account_id VARCHAR(20) NOT NULL,
    period DATE NOT NULL,
    balance DECIMAL(18,4) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES ledger_mappings(account_id) ON DELETE RESTRICT,
    UNIQUE KEY unique_balance (account_id, period),
    INDEX idx_period (period)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 7. Cost Allocations
-- -----------------------------------------------------------------------------
CREATE TABLE cost_allocations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sku_id INT NOT NULL,
    period DATE NOT NULL,
    cost_pool ENUM('DM', 'DL', 'FO', 'SD', 'ADMIN') NOT NULL,
    allocated_amount DECIMAL(18,4) NOT NULL,
    calculation_metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE RESTRICT,
    UNIQUE KEY unique_allocation (sku_id, period, cost_pool),
    INDEX idx_sku_period (sku_id, period)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 8. Monthly Snapshots
-- -----------------------------------------------------------------------------
CREATE TABLE monthly_snapshots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sku_id INT NOT NULL,
    snapshot_date DATE NOT NULL,
    effective_material_cost DECIMAL(18,4) NOT NULL,
    effective_labor_cost DECIMAL(18,4) NOT NULL,
    effective_overhead_rate DECIMAL(18,4) NOT NULL,
    total_unit_cost DECIMAL(18,4) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE RESTRICT,
    INDEX idx_sku_snapshot (sku_id, snapshot_date)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 9. Suspense Pool
-- -----------------------------------------------------------------------------
CREATE TABLE suspense_pool (
    id INT AUTO_INCREMENT PRIMARY KEY,
    stg_entry_id INT NOT NULL,
    reason VARCHAR(255),
    resolution_status ENUM('PENDING', 'MAPPED', 'IGNORED') DEFAULT 'PENDING',
    resolved_by INT,
    resolved_at TIMESTAMP NULL,
    FOREIGN KEY (stg_entry_id) REFERENCES stg_ledger_entries(id) ON DELETE CASCADE,
    INDEX idx_status (resolution_status)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 10. GL Imports
-- -----------------------------------------------------------------------------
CREATE TABLE gl_imports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    import_date DATE NOT NULL,
    account_id VARCHAR(20) NOT NULL,
    account_name VARCHAR(100),
    balance_etb DECIMAL(18,4) NOT NULL,
    mapped_category VARCHAR(50),
    fiscal_period VARCHAR(20),
    is_mapped BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 11. Production Logs
-- -----------------------------------------------------------------------------
CREATE TABLE production_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    log_date DATE NOT NULL,
    sku_id INT NOT NULL,
    bottles_produced INT NOT NULL,
    preforms_issued INT NOT NULL,
    film_issued_kg DECIMAL(10,4) NOT NULL,
    caps_issued INT NOT NULL,
    glue_issued_kg DECIMAL(10,4) DEFAULT 0,
    actual_preform_cost DECIMAL(18,4) DEFAULT NULL,
    actual_film_cost DECIMAL(18,4) DEFAULT NULL,
    actual_cap_cost DECIMAL(18,4) DEFAULT NULL,
    actual_glue_cost DECIMAL(18,4) DEFAULT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE RESTRICT,
    INDEX idx_log_date (log_date)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 12. Material Price History
-- -----------------------------------------------------------------------------
CREATE TABLE material_price_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    material_id INT NOT NULL,
    price_per_unit DECIMAL(18,4) NOT NULL,
    effective_date DATE NOT NULL,
    source ENUM('PO', 'Invoice', 'Contract', 'Manual') DEFAULT 'Manual',
    po_number VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (material_id) REFERENCES material_registry(id) ON DELETE CASCADE,
    INDEX idx_material_date (material_id, effective_date)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 13. Variance Summary
-- -----------------------------------------------------------------------------
CREATE TABLE variance_summary (
    id INT AUTO_INCREMENT PRIMARY KEY,
    period DATE NOT NULL,
    sku_id INT NOT NULL,
    component_id VARCHAR(20) NOT NULL,
    bottles_produced INT NOT NULL,
    std_qty DECIMAL(12,6) NOT NULL,
    std_price DECIMAL(18,4) NOT NULL,
    std_cost DECIMAL(18,4) NOT NULL,
    actual_qty DECIMAL(12,6) NOT NULL,
    actual_price DECIMAL(18,4) NOT NULL,
    actual_cost DECIMAL(18,4) NOT NULL,
    usage_variance DECIMAL(18,4) NOT NULL,
    price_variance DECIMAL(18,4) NOT NULL,
    total_variance DECIMAL(18,4) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE RESTRICT,
    INDEX idx_period_sku (period, sku_id)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 14. Demand Forecast
-- -----------------------------------------------------------------------------
CREATE TABLE demand_forecast (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sku_id INT NOT NULL,
    week_start DATE NOT NULL,
    forecasted_units INT NOT NULL,
    forecast_stddev INT DEFAULT 0,
    confidence_level DECIMAL(3,2) DEFAULT 0.95,
    source ENUM('SALES_HISTORY', 'MANUAL', 'CUSTOMER_PO') DEFAULT 'SALES_HISTORY',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE CASCADE,
    UNIQUE KEY unique_sku_week (sku_id, week_start),
    INDEX idx_week (week_start)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 15. Changeover Matrix
-- -----------------------------------------------------------------------------
CREATE TABLE changeover_matrix (
    from_sku_id INT NOT NULL,
    to_sku_id INT NOT NULL,
    setup_time_hours DECIMAL(4,2) NOT NULL,
    setup_cost_etb DECIMAL(10,2) NOT NULL,
    notes TEXT,
    PRIMARY KEY (from_sku_id, to_sku_id),
    FOREIGN KEY (from_sku_id) REFERENCES sku_master(id) ON DELETE CASCADE,
    FOREIGN KEY (to_sku_id) REFERENCES sku_master(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 16. Warehouse Capacity
-- -----------------------------------------------------------------------------
CREATE TABLE warehouse_capacity (
    id INT AUTO_INCREMENT PRIMARY KEY,
    storage_location VARCHAR(50) DEFAULT 'MAIN_WAREHOUSE',
    sku_id INT NULL,
    max_pallets INT NOT NULL,
    bottles_per_pallet INT NOT NULL,
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT NULL,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 17. Production Plan
-- -----------------------------------------------------------------------------
CREATE TABLE production_plan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    plan_version INT NOT NULL DEFAULT 1,
    week_start DATE NOT NULL,
    sequence_order INT NOT NULL,
    sku_id INT NOT NULL,
    batch_size INT NOT NULL,
    planned_start DATETIME NOT NULL,
    planned_end DATETIME NOT NULL,
    status ENUM('DRAFT', 'APPROVED', 'EXECUTING', 'COMPLETED') DEFAULT 'DRAFT',
    created_by INT,
    approved_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE RESTRICT,
    INDEX idx_week_status (week_start, status)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 18. Safety Stock Levels
-- -----------------------------------------------------------------------------
CREATE TABLE safety_stock_levels (
    sku_id INT NOT NULL,
    effective_date DATE NOT NULL,
    cycle_stock INT NOT NULL,
    safety_stock INT NOT NULL,
    reorder_point INT NOT NULL,
    max_inventory INT NOT NULL,
    service_level_target DECIMAL(3,2) DEFAULT 0.98,
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (sku_id, effective_date),
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 19. Purchase Requisitions
-- -----------------------------------------------------------------------------
CREATE TABLE purchase_requisitions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    requisition_number VARCHAR(20) UNIQUE NOT NULL,
    material_id INT NOT NULL,
    quantity_required DECIMAL(12,4) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    required_by_date DATE NOT NULL,
    order_by_date DATE NOT NULL,
    status ENUM('PENDING', 'APPROVED', 'ORDERED', 'RECEIVED') DEFAULT 'PENDING',
    production_plan_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (material_id) REFERENCES material_registry(id) ON DELETE RESTRICT,
    FOREIGN KEY (production_plan_id) REFERENCES production_plan(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 20. Labor Skills
-- -----------------------------------------------------------------------------
CREATE TABLE labor_skills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_name VARCHAR(100) NOT NULL,
    skill_type ENUM('FILLER_OP', 'PALLETIZER', 'CHANGEOVER_TECH', 'QC_TECH'),
    skill_level TINYINT DEFAULT 1,
    hourly_rate DECIMAL(8,2) NOT NULL,
    available_shifts SET('DAY','NIGHT') DEFAULT 'DAY',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 21. Shift Schedule
-- -----------------------------------------------------------------------------
CREATE TABLE shift_schedule (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shift_date DATE NOT NULL,
    shift ENUM('DAY', 'NIGHT') NOT NULL,
    production_plan_id INT NOT NULL,
    employee_id INT NOT NULL,
    assigned_hours DECIMAL(4,1) NOT NULL,
    labor_cost_etb DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (production_plan_id) REFERENCES production_plan(id) ON DELETE CASCADE,
    FOREIGN KEY (employee_id) REFERENCES labor_skills(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 22. System Users
-- -----------------------------------------------------------------------------
CREATE TABLE sys_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    role ENUM('EXECUTIVE', 'FINANCE', 'PLANT', 'AUDITOR') NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 23. Audit Logs
-- -----------------------------------------------------------------------------
CREATE TABLE audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user_id INT,
    user_name VARCHAR(50),
    user_role VARCHAR(20),
    action_type VARCHAR(20),
    target_module VARCHAR(50),
    description TEXT,
    old_value JSON,
    new_value JSON,
    ip_address VARCHAR(45),
    INDEX idx_timestamp (timestamp),
    INDEX idx_user (user_id),
    INDEX idx_module (target_module)
) ENGINE=InnoDB;

-- =============================================================================
-- SEED DATA
-- =============================================================================

INSERT INTO sku_master (sku_code, description, bph, preform_weight_grams) VALUES
('2.0L', '2.0 Liter Bottle', 9500, 40.0000),
('1.2L', '1.2 Liter Bottle', 13500, 28.0000),
('0.6L', '0.6 Liter Bottle', 16000, 18.0000),
('0.35L', '0.35 Liter Bottle', 16000, 14.0000);

INSERT INTO material_registry (component_id, component_name, base_unit_cost, unit, effective_date, source) VALUES
('PF-200', 'Preform 2.0L (40g)', 2.8000, 'pcs', CURDATE(), 'Supplier Quote – Placeholder'),
('PF-120', 'Preform 1.2L (28g)', 1.9500, 'pcs', CURDATE(), 'Supplier Quote – Placeholder'),
('PF-060', 'Preform 0.6L (18g)', 1.2500, 'pcs', CURDATE(), 'Supplier Quote – Placeholder'),
('PF-035', 'Preform 0.35L (14g)', 0.9500, 'pcs', CURDATE(), 'Supplier Quote – Placeholder'),
('CAP-STD', 'Cap 28mm PCO 1881', 0.4500, 'pcs', CURDATE(), 'Supplier Quote – Placeholder'),
('LBL-STD', 'BOPP Wrap Label', 0.2500, 'pcs', CURDATE(), 'Supplier Quote – Placeholder'),
('WTR-PUR', 'Purified Water & Chemicals', 0.1500, 'L', CURDATE(), 'Industry Standard'),
('FLM-SHRK', 'LDPE Shrink Film', 115.0000, 'kg', CURDATE(), 'Supplier Quote – Placeholder'),
('GLU-STD', 'Hot Melt Glue (Labeling)', 450.0000, 'kg', CURDATE(), 'Industry Standard');

SET @sku_2l = 1, @sku_1_2l = 2, @sku_0_6l = 3, @sku_0_35l = 4;
SET @pf_200 = 1, @pf_120 = 2, @pf_060 = 3, @pf_035 = 4;
SET @cap = 5, @label = 6, @water = 7, @film = 8, @glue = 9;

INSERT INTO bom_definitions (sku_id, material_id, quantity_required, unit, wastage_buffer) VALUES
(@sku_2l, @pf_200, 1.0000, 'pcs', 0.0200),
(@sku_2l, @cap, 1.0000, 'pcs', 0.0100),
(@sku_2l, @label, 1.0000, 'pcs', 0.0150),
(@sku_2l, @water, 2.0500, 'L', 0.0250),
(@sku_2l, @film, 0.0058, 'kg', 0.0100),
(@sku_2l, @glue, 0.00012, 'kg', 0.0200),
(@sku_1_2l, @pf_120, 1.0000, 'pcs', 0.0200),
(@sku_1_2l, @cap, 1.0000, 'pcs', 0.0100),
(@sku_1_2l, @label, 1.0000, 'pcs', 0.0150),
(@sku_1_2l, @water, 1.2300, 'L', 0.0250),
(@sku_1_2l, @film, 0.0050, 'kg', 0.0100),
(@sku_1_2l, @glue, 0.00012, 'kg', 0.0200),
(@sku_0_6l, @pf_060, 1.0000, 'pcs', 0.0200),
(@sku_0_6l, @cap, 1.0000, 'pcs', 0.0100),
(@sku_0_6l, @label, 1.0000, 'pcs', 0.0150),
(@sku_0_6l, @water, 0.6150, 'L', 0.0250),
(@sku_0_6l, @film, 0.0020, 'kg', 0.0100),
(@sku_0_6l, @glue, 0.00008, 'kg', 0.0200),
(@sku_0_35l, @pf_035, 1.0000, 'pcs', 0.0200),
(@sku_0_35l, @cap, 1.0000, 'pcs', 0.0100),
(@sku_0_35l, @label, 1.0000, 'pcs', 0.0150),
(@sku_0_35l, @water, 0.3580, 'L', 0.0250),
(@sku_0_35l, @film, 0.0017, 'kg', 0.0100),
(@sku_0_35l, @glue, 0.00008, 'kg', 0.0200);

INSERT INTO ledger_mappings (account_id, account_name, cost_pool, allocation_driver) VALUES
('5110', 'Raw Materials Consumed', 'DM', 'material_factor'),
('5210', 'Production Wages and Salaries', 'DL', 'machine_minutes'),
('5220', 'Overtime – Production', 'DL', 'machine_minutes'),
('5230', 'Production Pension Contributions', 'DL', 'machine_minutes'),
('5310', 'Utilities', 'FO', 'machine_changeover_minutes'),
('5320', 'Repairs and Maintenance – Plant', 'FO', 'machine_changeover_minutes'),
('5330', 'Depreciation – Production Assets', 'FO', 'machine_changeover_minutes'),
('5340', 'Quality Control and Laboratory', 'FO', 'machine_changeover_minutes'),
('5350', 'Indirect Materials and Supplies', 'FO', 'machine_changeover_minutes'),
('5360', 'Loading/Unloading – Raw Materials', 'FO', 'machine_changeover_minutes'),
('5370', 'Damaged/Absolute Products Write‑Off', 'FO', 'machine_changeover_minutes'),
('6110', 'Transportation and Freight – Finished Goods', 'SD', 'distribution_complexity'),
('6120', 'Vehicle Expenses', 'SD', 'distribution_complexity'),
('6130', 'Advertising and Promotion', 'SD', 'distribution_complexity'),
('6140', 'Commission and Incentives', 'SD', 'distribution_complexity'),
('6150', 'Loading/Unloading – Finished Goods', 'SD', 'distribution_complexity'),
('6210', 'Salaries and Allowances – Admin', 'ADMIN', 'complexity_weighted_volume'),
('6220', 'Pension Contributions – Admin', 'ADMIN', 'complexity_weighted_volume'),
('6230', 'Office Rent and Utilities', 'ADMIN', 'complexity_weighted_volume'),
('6240', 'Depreciation – Admin Assets', 'ADMIN', 'complexity_weighted_volume'),
('6250', 'Professional Fees', 'ADMIN', 'complexity_weighted_volume'),
('6270', 'Insurance – General', 'ADMIN', 'complexity_weighted_volume'),
('6280', 'Printing, Stationery, IT Maintenance', 'ADMIN', 'complexity_weighted_volume'),
('6290', 'Miscellaneous Admin Expenses', 'ADMIN', 'complexity_weighted_volume'),
('6260', 'Bank Charges and Interest Expense', 'EXCLUDE', NULL),
('6310', 'Donations, Penalties, Sponsorships', 'EXCLUDE', NULL);

INSERT INTO sys_users (username, password_hash, full_name, role) VALUES
('ceo', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyY5XeP3xCpG', 'Chief Executive Officer', 'EXECUTIVE'),
('finance', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyY5XeP3xCpG', 'Finance Manager', 'FINANCE'),
('plant', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyY5XeP3xCpG', 'Plant Lead', 'PLANT'),
('auditor', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyY5XeP3xCpG', 'System Auditor', 'AUDITOR');

INSERT INTO changeover_matrix (from_sku_id, to_sku_id, setup_time_hours, setup_cost_etb, notes) VALUES
(2, 1, 0.67, 3000.00, '1.2L → 2.0L: ~40 min'),
(3, 1, 0.75, 3375.00, '0.6L → 2.0L: ~45 min'),
(4, 1, 0.75, 3375.00, '0.35L → 2.0L: ~45 min'),
(1, 2, 1.00, 4500.00, '2.0L → 1.2L: ~60 min'),
(3, 2, 0.50, 2250.00, '0.6L → 1.2L: ~30 min'),
(4, 2, 0.50, 2250.00, '0.35L → 1.2L: ~30 min'),
(1, 3, 1.25, 5625.00, '2.0L → 0.6L: ~75 min'),
(2, 3, 0.75, 3375.00, '1.2L → 0.6L: ~45 min'),
(4, 3, 0.25, 1125.00, '0.35L → 0.6L: ~15 min'),
(1, 4, 1.25, 5625.00, '2.0L → 0.35L: ~75 min'),
(2, 4, 0.75, 3375.00, '1.2L → 0.35L: ~45 min'),
(3, 4, 0.25, 1125.00, '0.6L → 0.35L: ~15 min');