-- =============================================================================
-- South Spring Suite v3.0 – Supabase (PostgreSQL) Schema
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Extensions & Helper Functions
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Trigger function to update the 'updated_at' column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- -----------------------------------------------------------------------------
-- 1. Custom Types (Enums)
-- -----------------------------------------------------------------------------
CREATE TYPE cost_pool_type AS ENUM ('DM', 'DL', 'FO', 'SD', 'ADMIN', 'EXCLUDE');
CREATE TYPE resolution_status_type AS ENUM ('PENDING', 'MAPPED', 'IGNORED');
CREATE TYPE source_type AS ENUM ('PO', 'Invoice', 'Contract', 'Manual');
CREATE TYPE production_status_type AS ENUM ('DRAFT', 'APPROVED', 'EXECUTING', 'COMPLETED');
CREATE TYPE requisition_status_type AS ENUM ('PENDING', 'APPROVED', 'ORDERED', 'RECEIVED');
CREATE TYPE skill_type AS ENUM ('FILLER_OP', 'PALLETIZER', 'CHANGEOVER_TECH', 'QC_TECH');
CREATE TYPE shift_type AS ENUM ('DAY', 'NIGHT');
CREATE TYPE user_role_type AS ENUM ('EXECUTIVE', 'FINANCE', 'PLANT', 'AUDITOR');
CREATE TYPE forecast_source_type AS ENUM ('SALES_HISTORY', 'MANUAL', 'CUSTOMER_PO');

-- -----------------------------------------------------------------------------
-- 1. SKU Master
-- -----------------------------------------------------------------------------
CREATE TABLE sku_master (
    id SERIAL PRIMARY KEY,
    sku_code TEXT UNIQUE NOT NULL,
    description TEXT,
    bph INT NOT NULL,
    preform_weight_grams DECIMAL(10,4) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON COLUMN sku_master.id IS 'Internal unique ID';
COMMENT ON COLUMN sku_master.sku_code IS 'Product code: 2.0L, 1.2L, 0.6L, 0.35L';
COMMENT ON COLUMN sku_master.description IS 'Human-readable description';
COMMENT ON COLUMN sku_master.bph IS 'Bottles Per Hour – machine speed for this product';
COMMENT ON COLUMN sku_master.preform_weight_grams IS 'Weight of a single preform in grams';
COMMENT ON COLUMN sku_master.is_active IS 'Whether this product is currently in production';

CREATE TRIGGER update_sku_master_modtime
    BEFORE UPDATE ON sku_master
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 2. Material Registry
-- -----------------------------------------------------------------------------
CREATE TABLE material_registry (
    id SERIAL PRIMARY KEY,
    component_id TEXT UNIQUE NOT NULL,
    component_name TEXT NOT NULL,
    base_unit_cost DECIMAL(18,4) NOT NULL,
    currency_code TEXT DEFAULT 'ETB',
    unit TEXT NOT NULL,
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT NULL,
    source TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_component_effective ON material_registry (component_id, effective_date);

CREATE TRIGGER update_material_registry_modtime
    BEFORE UPDATE ON material_registry
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 3. BOM Definitions
-- -----------------------------------------------------------------------------
CREATE TABLE bom_definitions (
    id SERIAL PRIMARY KEY,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE RESTRICT,
    material_id INT NOT NULL REFERENCES material_registry(id) ON DELETE RESTRICT,
    quantity_required DECIMAL(12,6) NOT NULL,
    unit TEXT NOT NULL,
    wastage_buffer DECIMAL(5,4) DEFAULT 0.0000,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sku_material ON bom_definitions (sku_id, material_id);

CREATE TRIGGER update_bom_definitions_modtime
    BEFORE UPDATE ON bom_definitions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 4. Ledger Mappings
-- -----------------------------------------------------------------------------
CREATE TABLE ledger_mappings (
    id SERIAL PRIMARY KEY,
    account_id TEXT UNIQUE NOT NULL,
    account_name TEXT,
    cost_pool cost_pool_type NOT NULL,
    allocation_driver TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER update_ledger_mappings_modtime
    BEFORE UPDATE ON ledger_mappings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 5. Staging Ledger Entries
-- -----------------------------------------------------------------------------
CREATE TABLE stg_ledger_entries (
    id SERIAL PRIMARY KEY,
    account_id TEXT NOT NULL,
    account_name TEXT,
    period DATE NOT NULL,
    balance DECIMAL(18,4) NOT NULL,
    source_file TEXT,
    row_hash CHAR(64),
    imported_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_account_period ON stg_ledger_entries (account_id, period);

-- -----------------------------------------------------------------------------
-- 6. GL Balances
-- -----------------------------------------------------------------------------
CREATE TABLE gl_balances (
    id SERIAL PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES ledger_mappings(account_id) ON DELETE RESTRICT,
    period DATE NOT NULL,
    balance DECIMAL(18,4) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (account_id, period)
);

CREATE INDEX idx_period ON gl_balances (period);

-- -----------------------------------------------------------------------------
-- 7. Cost Allocations
-- -----------------------------------------------------------------------------
CREATE TABLE cost_allocations (
    id SERIAL PRIMARY KEY,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE RESTRICT,
    period DATE NOT NULL,
    cost_pool cost_pool_type NOT NULL, -- Adjusted to use the enum
    allocated_amount DECIMAL(18,4) NOT NULL,
    calculation_metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (sku_id, period, cost_pool)
);

CREATE INDEX idx_sku_period ON cost_allocations (sku_id, period);

-- -----------------------------------------------------------------------------
-- 8. Monthly Snapshots
-- -----------------------------------------------------------------------------
CREATE TABLE monthly_snapshots (
    id SERIAL PRIMARY KEY,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE RESTRICT,
    snapshot_date DATE NOT NULL,
    effective_material_cost DECIMAL(18,4) NOT NULL,
    effective_labor_cost DECIMAL(18,4) NOT NULL,
    effective_overhead_rate DECIMAL(18,4) NOT NULL,
    total_unit_cost DECIMAL(18,4) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sku_snapshot ON monthly_snapshots (sku_id, snapshot_date);

-- -----------------------------------------------------------------------------
-- 9. Suspense Pool
-- -----------------------------------------------------------------------------
CREATE TABLE suspense_pool (
    id SERIAL PRIMARY KEY,
    stg_entry_id INT NOT NULL REFERENCES stg_ledger_entries(id) ON DELETE CASCADE,
    reason TEXT,
    resolution_status resolution_status_type DEFAULT 'PENDING',
    resolved_by INT,
    resolved_at TIMESTAMP WITH TIME ZONE NULL
);

CREATE INDEX idx_status ON suspense_pool (resolution_status);

-- -----------------------------------------------------------------------------
-- 10. GL Imports
-- -----------------------------------------------------------------------------
CREATE TABLE gl_imports (
    id SERIAL PRIMARY KEY,
    import_date DATE NOT NULL,
    account_id TEXT NOT NULL,
    account_name TEXT,
    balance_etb DECIMAL(18,4) NOT NULL,
    mapped_category TEXT,
    fiscal_period TEXT,
    is_mapped BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 11. Production Logs
-- -----------------------------------------------------------------------------
CREATE TABLE production_logs (
    id SERIAL PRIMARY KEY,
    log_date DATE NOT NULL,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE RESTRICT,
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
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_log_date ON production_logs (log_date);

-- -----------------------------------------------------------------------------
-- 12. Material Price History
-- -----------------------------------------------------------------------------
CREATE TABLE material_price_history (
    id SERIAL PRIMARY KEY,
    material_id INT NOT NULL REFERENCES material_registry(id) ON DELETE CASCADE,
    price_per_unit DECIMAL(18,4) NOT NULL,
    effective_date DATE NOT NULL,
    source source_type DEFAULT 'Manual',
    po_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_material_date ON material_price_history (material_id, effective_date);

-- -----------------------------------------------------------------------------
-- 13. Variance Summary
-- -----------------------------------------------------------------------------
CREATE TABLE variance_summary (
    id SERIAL PRIMARY KEY,
    period DATE NOT NULL,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE RESTRICT,
    component_id TEXT NOT NULL,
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
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_period_sku ON variance_summary (period, sku_id);

-- -----------------------------------------------------------------------------
-- 14. Demand Forecast
-- -----------------------------------------------------------------------------
CREATE TABLE demand_forecast (
    id SERIAL PRIMARY KEY,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE CASCADE,
    week_start DATE NOT NULL,
    forecasted_units INT NOT NULL,
    forecast_stddev INT DEFAULT 0,
    confidence_level DECIMAL(3,2) DEFAULT 0.95,
    source forecast_source_type DEFAULT 'SALES_HISTORY',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (sku_id, week_start)
);

CREATE INDEX idx_week ON demand_forecast (week_start);

CREATE TRIGGER update_demand_forecast_modtime
    BEFORE UPDATE ON demand_forecast
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 15. Changeover Matrix
-- -----------------------------------------------------------------------------
CREATE TABLE changeover_matrix (
    from_sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE CASCADE,
    to_sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE CASCADE,
    setup_time_hours DECIMAL(4,2) NOT NULL,
    setup_cost_etb DECIMAL(10,2) NOT NULL,
    notes TEXT,
    PRIMARY KEY (from_sku_id, to_sku_id)
);

-- -----------------------------------------------------------------------------
-- 16. Warehouse Capacity
-- -----------------------------------------------------------------------------
CREATE TABLE warehouse_capacity (
    id SERIAL PRIMARY KEY,
    storage_location TEXT DEFAULT 'MAIN_WAREHOUSE',
    sku_id INT NULL REFERENCES sku_master(id) ON DELETE CASCADE,
    max_pallets INT NOT NULL,
    bottles_per_pallet INT NOT NULL,
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT NULL
);

-- -----------------------------------------------------------------------------
-- 17. Production Plan
-- -----------------------------------------------------------------------------
CREATE TABLE production_plan (
    id SERIAL PRIMARY KEY,
    plan_version INT NOT NULL DEFAULT 1,
    week_start DATE NOT NULL,
    sequence_order INT NOT NULL,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE RESTRICT,
    batch_size INT NOT NULL,
    planned_start TIMESTAMP WITH TIME ZONE NOT NULL,
    planned_end TIMESTAMP WITH TIME ZONE NOT NULL,
    status production_status_type DEFAULT 'DRAFT',
    created_by INT,
    approved_by INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_week_status ON production_plan (week_start, status);

-- -----------------------------------------------------------------------------
-- 18. Safety Stock Levels
-- -----------------------------------------------------------------------------
CREATE TABLE safety_stock_levels (
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE CASCADE,
    effective_date DATE NOT NULL,
    cycle_stock INT NOT NULL,
    safety_stock INT NOT NULL,
    reorder_point INT NOT NULL,
    max_inventory INT NOT NULL,
    service_level_target DECIMAL(3,2) DEFAULT 0.98,
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (sku_id, effective_date)
);

-- -----------------------------------------------------------------------------
-- 19. Purchase Requisitions
-- -----------------------------------------------------------------------------
CREATE TABLE purchase_requisitions (
    id SERIAL PRIMARY KEY,
    requisition_number TEXT UNIQUE NOT NULL,
    material_id INT NOT NULL REFERENCES material_registry(id) ON DELETE RESTRICT,
    quantity_required DECIMAL(12,4) NOT NULL,
    unit TEXT NOT NULL,
    required_by_date DATE NOT NULL,
    order_by_date DATE NOT NULL,
    status requisition_status_type DEFAULT 'PENDING',
    production_plan_id INT NULL REFERENCES production_plan(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 20. Labor Skills
-- -----------------------------------------------------------------------------
CREATE TABLE labor_skills (
    id SERIAL PRIMARY KEY,
    employee_name TEXT NOT NULL,
    skill_type skill_type,
    skill_level SMALLINT DEFAULT 1,
    hourly_rate DECIMAL(8,2) NOT NULL,
    available_shifts shift_type[] DEFAULT '{DAY}', -- Using an array for SET-like behavior
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 21. Shift Schedule
-- -----------------------------------------------------------------------------
CREATE TABLE shift_schedule (
    id SERIAL PRIMARY KEY,
    shift_date DATE NOT NULL,
    shift shift_type NOT NULL,
    production_plan_id INT NOT NULL REFERENCES production_plan(id) ON DELETE CASCADE,
    employee_id INT NOT NULL REFERENCES labor_skills(id) ON DELETE RESTRICT,
    assigned_hours DECIMAL(4,1) NOT NULL,
    labor_cost_etb DECIMAL(10,2) NOT NULL
);

-- -----------------------------------------------------------------------------
-- 22. System Users
-- -----------------------------------------------------------------------------
CREATE TABLE sys_users (
    id SERIAL PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT,
    role user_role_type NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP WITH TIME ZONE NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER update_sys_users_modtime
    BEFORE UPDATE ON sys_users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 23. Audit Logs
-- -----------------------------------------------------------------------------
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    user_id INT,
    user_name TEXT,
    user_role TEXT,
    action_type TEXT,
    target_module TEXT,
    description TEXT,
    old_value JSONB,
    new_value JSONB,
    ip_address TEXT
);

CREATE INDEX idx_timestamp ON audit_logs (timestamp);
CREATE INDEX idx_user ON audit_logs (user_id);
CREATE INDEX idx_module ON audit_logs (target_module);

-- -----------------------------------------------------------------------------
-- 24. Audit Pack Log (Missing in original schema but used in code)
-- -----------------------------------------------------------------------------
CREATE TABLE audit_pack_log (
    id SERIAL PRIMARY KEY,
    period TEXT NOT NULL,
    generated_by INT REFERENCES sys_users(id),
    file_hash TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size_kb INT,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 25. SPC Control Limits (Used in spcService.js)
-- -----------------------------------------------------------------------------
CREATE TABLE spc_control_limits (
    sku_id INT NOT NULL REFERENCES sku_master(id),
    component_id TEXT NOT NULL,
    variance_type TEXT NOT NULL,
    calculation_date DATE NOT NULL,
    lookback_months INT DEFAULT 6,
    mean_value DECIMAL(18,4),
    stddev_value DECIMAL(18,4),
    upper_control_limit DECIMAL(18,4),
    lower_control_limit DECIMAL(18,4),
    upper_warning_limit DECIMAL(18,4),
    lower_warning_limit DECIMAL(18,4),
    PRIMARY KEY (sku_id, component_id, variance_type)
);

-- -----------------------------------------------------------------------------
-- 26. SPC Anomaly Log (Used in spcService.js)
-- -----------------------------------------------------------------------------
CREATE TABLE spc_anomaly_log (
    id SERIAL PRIMARY KEY,
    sku_id INT NOT NULL REFERENCES sku_master(id),
    component_id TEXT NOT NULL,
    variance_type TEXT NOT NULL,
    period DATE NOT NULL,
    actual_value DECIMAL(18,4),
    expected_mean DECIMAL(18,4),
    stddev_value DECIMAL(18,4),
    z_score DECIMAL(10,4),
    severity TEXT,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by INT REFERENCES sys_users(id),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    detection_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================================
-- SEED DATA
-- =============================================================================

INSERT INTO sku_master (sku_code, description, bph, preform_weight_grams) VALUES
('2.0L', '2.0 Liter Bottle', 9500, 40.0000),
('1.2L', '1.2 Liter Bottle', 13500, 28.0000),
('0.6L', '0.6 Liter Bottle', 16000, 18.0000),
('0.35L', '0.35 Liter Bottle', 16000, 14.0000);

INSERT INTO material_registry (component_id, component_name, base_unit_cost, unit, effective_date, source) VALUES
('PF-200', 'Preform 2.0L (40g)', 2.8000, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('PF-120', 'Preform 1.2L (28g)', 1.9500, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('PF-060', 'Preform 0.6L (18g)', 1.2500, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('PF-035', 'Preform 0.35L (14g)', 0.9500, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('CAP-STD', 'Cap 28mm PCO 1881', 0.4500, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('LBL-STD', 'BOPP Wrap Label', 0.2500, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('WTR-PUR', 'Purified Water & Chemicals', 0.1500, 'L', CURRENT_DATE, 'Industry Standard'),
('FLM-SHRK', 'LDPE Shrink Film', 115.0000, 'kg', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('GLU-STD', 'Hot Melt Glue (Labeling)', 450.0000, 'kg', CURRENT_DATE, 'Industry Standard');

-- Use IDs directly for simplicity in seed data (SERIAL starts at 1)
INSERT INTO bom_definitions (sku_id, material_id, quantity_required, unit, wastage_buffer) VALUES
(1, 1, 1.0000, 'pcs', 0.0200),
(1, 5, 1.0000, 'pcs', 0.0100),
(1, 6, 1.0000, 'pcs', 0.0150),
(1, 7, 2.0500, 'L', 0.0250),
(1, 8, 0.0058, 'kg', 0.0100),
(1, 9, 0.00012, 'kg', 0.0200),
(2, 2, 1.0000, 'pcs', 0.0200),
(2, 5, 1.0000, 'pcs', 0.0100),
(2, 6, 1.0000, 'pcs', 0.0150),
(2, 7, 1.2300, 'L', 0.0250),
(2, 8, 0.0050, 'kg', 0.0100),
(2, 9, 0.00012, 'kg', 0.0200),
(3, 3, 1.0000, 'pcs', 0.0200),
(3, 5, 1.0000, 'pcs', 0.0100),
(3, 6, 1.0000, 'pcs', 0.0150),
(3, 7, 0.6150, 'L', 0.0250),
(3, 8, 0.0020, 'kg', 0.0100),
(3, 9, 0.00008, 'kg', 0.0200),
(4, 4, 1.0000, 'pcs', 0.0200),
(4, 5, 1.0000, 'pcs', 0.0100),
(4, 6, 1.0000, 'pcs', 0.0150),
(4, 7, 0.3580, 'L', 0.0250),
(4, 8, 0.0017, 'kg', 0.0100),
(4, 9, 0.00008, 'kg', 0.0200);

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
