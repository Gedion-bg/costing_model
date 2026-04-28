-- =============================================================================
-- South Spring Suite v3.0 – Complete Database Schema v1.0 (PostgreSQL/Supabase)
-- =============================================================================
-- Purpose: This script creates all tables, indexes, and seed data for the
--          South Spring Suite costing and optimization platform.
-- Database: PostgreSQL 14+ (Supabase)
-- =============================================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================================
-- PART 0: TYPE DEFINITIONS (Postgres Enums)
-- =============================================================================

DO $$ BEGIN
    CREATE TYPE cost_pool_type AS ENUM ('DM', 'DL', 'FO', 'SD', 'ADMIN', 'EXCLUDE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE resolution_status_type AS ENUM ('PENDING', 'MAPPED', 'IGNORED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE source_type AS ENUM ('PO', 'Invoice', 'Contract', 'Manual');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE variance_type_enum AS ENUM ('USAGE', 'PRICE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE severity_type AS ENUM ('WARNING', 'ALERT', 'CRITICAL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE forecast_source_type AS ENUM ('SALES_HISTORY', 'MANUAL', 'CUSTOMER_PO');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE plan_status_type AS ENUM ('DRAFT', 'APPROVED', 'EXECUTING', 'COMPLETED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE requisition_status_type AS ENUM ('PENDING', 'APPROVED', 'ORDERED', 'RECEIVED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE skill_type_enum AS ENUM ('FILLER_OP', 'PALLETIZER', 'CHANGEOVER_TECH', 'QC_TECH');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE shift_type AS ENUM ('DAY', 'NIGHT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE user_role_type AS ENUM ('EXECUTIVE', 'FINANCE', 'PLANT', 'AUDITOR');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =============================================================================
-- PART 1: CORE COSTING TABLES (The Foundation)
-- =============================================================================

-- 1. SKU Master
CREATE TABLE IF NOT EXISTS sku_master (
    id SERIAL PRIMARY KEY,
    sku_code VARCHAR(20) UNIQUE NOT NULL,
    description VARCHAR(100),
    bph INT NOT NULL,
    preform_weight_grams DECIMAL(10,4) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Material Registry
CREATE TABLE IF NOT EXISTS material_registry (
    id SERIAL PRIMARY KEY,
    component_id VARCHAR(20) UNIQUE NOT NULL,
    component_name VARCHAR(100) NOT NULL,
    base_unit_cost DECIMAL(18,4) NOT NULL,
    currency_code VARCHAR(3) DEFAULT 'ETB',
    unit VARCHAR(20) NOT NULL,
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT NULL,
    source VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_component_effective ON material_registry (component_id, effective_date);

-- 3. BOM Definitions
CREATE TABLE IF NOT EXISTS bom_definitions (
    id SERIAL PRIMARY KEY,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE RESTRICT,
    material_id INT NOT NULL REFERENCES material_registry(id) ON DELETE RESTRICT,
    quantity_required DECIMAL(12,6) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    wastage_buffer DECIMAL(5,4) DEFAULT 0.0000,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_sku_material ON bom_definitions (sku_id, material_id);

-- 4. Ledger Mappings
CREATE TABLE IF NOT EXISTS ledger_mappings (
    id SERIAL PRIMARY KEY,
    account_id VARCHAR(20) UNIQUE NOT NULL,
    account_name VARCHAR(100),
    cost_pool cost_pool_type NOT NULL,
    allocation_driver VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Staging Ledger Entries
CREATE TABLE IF NOT EXISTS stg_ledger_entries (
    id SERIAL PRIMARY KEY,
    account_id VARCHAR(20) NOT NULL,
    account_name VARCHAR(255),
    period DATE NOT NULL,
    balance DECIMAL(18,4) NOT NULL,
    source_file VARCHAR(255),
    row_hash CHAR(64),
    imported_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_account_period ON stg_ledger_entries (account_id, period);

-- 6. GL Balances
CREATE TABLE IF NOT EXISTS gl_balances (
    id SERIAL PRIMARY KEY,
    account_id VARCHAR(20) NOT NULL REFERENCES ledger_mappings(account_id) ON DELETE RESTRICT,
    period DATE NOT NULL,
    balance DECIMAL(18,4) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (account_id, period)
);
CREATE INDEX IF NOT EXISTS idx_period ON gl_balances (period);

-- 7. Cost Allocations
CREATE TABLE IF NOT EXISTS cost_allocations (
    id SERIAL PRIMARY KEY,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE RESTRICT,
    period DATE NOT NULL,
    cost_pool VARCHAR(20) NOT NULL,
    allocated_amount DECIMAL(18,4) NOT NULL,
    calculation_metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (sku_id, period, cost_pool)
);
CREATE INDEX IF NOT EXISTS idx_sku_period ON cost_allocations (sku_id, period);

-- 8. Monthly Snapshots
CREATE TABLE IF NOT EXISTS monthly_snapshots (
    id SERIAL PRIMARY KEY,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE RESTRICT,
    snapshot_date DATE NOT NULL,
    effective_material_cost DECIMAL(18,4) NOT NULL,
    effective_labor_cost DECIMAL(18,4) NOT NULL,
    effective_overhead_rate DECIMAL(18,4) NOT NULL,
    total_unit_cost DECIMAL(18,4) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_sku_snapshot ON monthly_snapshots (sku_id, snapshot_date);

-- 9. Suspense Pool
CREATE TABLE IF NOT EXISTS suspense_pool (
    id SERIAL PRIMARY KEY,
    stg_entry_id INT NOT NULL REFERENCES stg_ledger_entries(id) ON DELETE CASCADE,
    reason VARCHAR(255),
    resolution_status resolution_status_type DEFAULT 'PENDING',
    resolved_by INT,
    resolved_at TIMESTAMP WITH TIME ZONE NULL
);
CREATE INDEX IF NOT EXISTS idx_suspense_status ON suspense_pool (resolution_status);

-- 10. GL Imports
CREATE TABLE IF NOT EXISTS gl_imports (
    id SERIAL PRIMARY KEY,
    import_date DATE NOT NULL,
    account_id VARCHAR(20) NOT NULL,
    account_name VARCHAR(100),
    balance_etb DECIMAL(18,4) NOT NULL,
    mapped_category VARCHAR(50),
    fiscal_period VARCHAR(20),
    is_mapped BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. Production Logs
CREATE TABLE IF NOT EXISTS production_logs (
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
CREATE INDEX IF NOT EXISTS idx_log_date ON production_logs (log_date);

-- 12. Material Price History
CREATE TABLE IF NOT EXISTS material_price_history (
    id SERIAL PRIMARY KEY,
    material_id INT NOT NULL REFERENCES material_registry(id) ON DELETE CASCADE,
    price_per_unit DECIMAL(18,4) NOT NULL,
    effective_date DATE NOT NULL,
    source source_type DEFAULT 'Manual',
    po_number VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_material_date ON material_price_history (material_id, effective_date);

-- 13. Variance Summary
CREATE TABLE IF NOT EXISTS variance_summary (
    id SERIAL PRIMARY KEY,
    period DATE NOT NULL,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE RESTRICT,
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
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_period_sku ON variance_summary (period, sku_id);

-- 14. SPC Control Limits
CREATE TABLE IF NOT EXISTS spc_control_limits (
    id SERIAL PRIMARY KEY,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE CASCADE,
    component_id VARCHAR(20) NOT NULL,
    variance_type variance_type_enum NOT NULL,
    calculation_date DATE NOT NULL,
    lookback_months INT NOT NULL DEFAULT 6,
    mean_value DECIMAL(18,4) NOT NULL,
    stddev_value DECIMAL(18,4) NOT NULL,
    upper_control_limit DECIMAL(18,4) NOT NULL,
    lower_control_limit DECIMAL(18,4) NOT NULL,
    upper_warning_limit DECIMAL(18,4) NOT NULL,
    lower_warning_limit DECIMAL(18,4) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (sku_id, component_id, variance_type)
);
CREATE INDEX IF NOT EXISTS idx_spc_sku_component ON spc_control_limits (sku_id, component_id, variance_type);

-- 15. System Users
CREATE TABLE IF NOT EXISTS sys_users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    role user_role_type NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP WITH TIME ZONE NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 16. SPC Anomaly Log
CREATE TABLE IF NOT EXISTS spc_anomaly_log (
    id SERIAL PRIMARY KEY,
    detection_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE CASCADE,
    component_id VARCHAR(20) NOT NULL,
    variance_type variance_type_enum NOT NULL,
    period DATE NOT NULL,
    actual_value DECIMAL(18,4) NOT NULL,
    expected_mean DECIMAL(18,4) NOT NULL,
    stddev_value DECIMAL(18,4) NOT NULL,
    z_score DECIMAL(6,2) NOT NULL,
    severity severity_type NOT NULL,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by INT NULL REFERENCES sys_users(id) ON DELETE SET NULL,
    acknowledged_at TIMESTAMP WITH TIME ZONE NULL,
    notes TEXT
);
CREATE INDEX IF NOT EXISTS idx_detection_time ON spc_anomaly_log (detection_time);
CREATE INDEX IF NOT EXISTS idx_acknowledged ON spc_anomaly_log (acknowledged);

-- 17. Demand Forecast
CREATE TABLE IF NOT EXISTS demand_forecast (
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
CREATE INDEX IF NOT EXISTS idx_forecast_week ON demand_forecast (week_start);

-- 18. Changeover Matrix
CREATE TABLE IF NOT EXISTS changeover_matrix (
    from_sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE CASCADE,
    to_sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE CASCADE,
    setup_time_hours DECIMAL(4,2) NOT NULL,
    setup_cost_etb DECIMAL(10,2) NOT NULL,
    notes TEXT,
    PRIMARY KEY (from_sku_id, to_sku_id)
);

-- 19. Warehouse Capacity
CREATE TABLE IF NOT EXISTS warehouse_capacity (
    id SERIAL PRIMARY KEY,
    storage_location VARCHAR(50) DEFAULT 'MAIN_WAREHOUSE',
    sku_id INT NULL REFERENCES sku_master(id) ON DELETE CASCADE,
    max_pallets INT NOT NULL,
    bottles_per_pallet INT NOT NULL,
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT NULL
);

-- 20. Production Plan
CREATE TABLE IF NOT EXISTS production_plan (
    id SERIAL PRIMARY KEY,
    plan_version INT NOT NULL DEFAULT 1,
    week_start DATE NOT NULL,
    sequence_order INT NOT NULL,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE RESTRICT,
    batch_size INT NOT NULL,
    planned_start TIMESTAMP WITH TIME ZONE NOT NULL,
    planned_end TIMESTAMP WITH TIME ZONE NOT NULL,
    status plan_status_type DEFAULT 'DRAFT',
    created_by INT,
    approved_by INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_plan_week_status ON production_plan (week_start, status);

-- 21. Safety Stock Levels
CREATE TABLE IF NOT EXISTS safety_stock_levels (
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

-- 22. Purchase Requisitions
CREATE TABLE IF NOT EXISTS purchase_requisitions (
    id SERIAL PRIMARY KEY,
    requisition_number VARCHAR(20) UNIQUE NOT NULL,
    material_id INT NOT NULL REFERENCES material_registry(id) ON DELETE RESTRICT,
    quantity_required DECIMAL(12,4) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    required_by_date DATE NOT NULL,
    order_by_date DATE NOT NULL,
    status requisition_status_type DEFAULT 'PENDING',
    production_plan_id INT NULL REFERENCES production_plan(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 23. Labor Skills
CREATE TABLE IF NOT EXISTS labor_skills (
    id SERIAL PRIMARY KEY,
    employee_name VARCHAR(100) NOT NULL,
    skill_type skill_type_enum,
    skill_level SMALLINT DEFAULT 1,
    hourly_rate DECIMAL(8,2) NOT NULL,
    available_shifts VARCHAR(20) DEFAULT 'DAY',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 24. Shift Schedule
CREATE TABLE IF NOT EXISTS shift_schedule (
    id SERIAL PRIMARY KEY,
    shift_date DATE NOT NULL,
    shift shift_type NOT NULL,
    production_plan_id INT NOT NULL REFERENCES production_plan(id) ON DELETE CASCADE,
    employee_id INT NOT NULL REFERENCES labor_skills(id) ON DELETE RESTRICT,
    assigned_hours DECIMAL(4,1) NOT NULL,
    labor_cost_etb DECIMAL(10,2) NOT NULL
);

-- 25. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    user_id INT,
    user_name VARCHAR(50),
    user_role VARCHAR(20),
    action_type VARCHAR(20),
    target_module VARCHAR(50),
    description TEXT,
    old_value JSONB,
    new_value JSONB,
    ip_address VARCHAR(45)
);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_logs (timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_module ON audit_logs (target_module);

-- 26. Budget Targets
CREATE TABLE IF NOT EXISTS budget_targets (
    id SERIAL PRIMARY KEY,
    fiscal_year INT NOT NULL,
    sku_id INT NOT NULL REFERENCES sku_master(id) ON DELETE CASCADE,
    cost_pool cost_pool_type NOT NULL,
    budget_amount DECIMAL(18,4) NOT NULL,
    created_by INT NOT NULL REFERENCES sys_users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (fiscal_year, sku_id, cost_pool)
);
CREATE INDEX IF NOT EXISTS idx_budget_year_sku ON budget_targets (fiscal_year, sku_id);

-- 27. Audit Pack Log
CREATE TABLE IF NOT EXISTS audit_pack_log (
    id SERIAL PRIMARY KEY,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    period DATE NOT NULL,
    generated_by INT NOT NULL REFERENCES sys_users(id) ON DELETE CASCADE,
    file_hash VARCHAR(64) NOT NULL,
    status VARCHAR(20) DEFAULT 'GENERATED',
    ip_address VARCHAR(45)
);
CREATE INDEX IF NOT EXISTS idx_audit_pack_period ON audit_pack_log (period);

-- =============================================================================
-- PART 6: INITIAL SEED DATA
-- =============================================================================

INSERT INTO sku_master (sku_code, description, bph, preform_weight_grams) VALUES
('2.0L', '2.0 Liter Bottle', 9500, 40.0000),
('1.2L', '1.2 Liter Bottle', 13500, 28.0000),
('0.6L', '0.6 Liter Bottle', 16000, 18.0000),
('0.35L', '0.35 Liter Bottle', 16000, 14.0000)
ON CONFLICT (sku_code) DO NOTHING;

INSERT INTO material_registry (component_id, component_name, base_unit_cost, unit, effective_date, source) VALUES
('PF-200', 'Preform 2.0L (40g)', 2.8000, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('PF-120', 'Preform 1.2L (28g)', 1.9500, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('PF-060', 'Preform 0.6L (18g)', 1.2500, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('PF-035', 'Preform 0.35L (14g)', 0.9500, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('CAP-STD', 'Cap 28mm PCO 1881', 0.4500, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('LBL-STD', 'BOPP Wrap Label', 0.2500, 'pcs', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('WTR-PUR', 'Purified Water & Chemicals', 0.1500, 'L', CURRENT_DATE, 'Industry Standard'),
('FLM-SHRK', 'LDPE Shrink Film', 115.0000, 'kg', CURRENT_DATE, 'Supplier Quote – Placeholder'),
('GLU-STD', 'Hot Melt Glue (Labeling)', 450.0000, 'kg', CURRENT_DATE, 'Industry Standard')
ON CONFLICT (component_id) DO NOTHING;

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
('6310', 'Donations, Penalties, Sponsorships', 'EXCLUDE', NULL)
ON CONFLICT (account_id) DO NOTHING;

INSERT INTO sys_users (username, password_hash, full_name, role) VALUES
('ceo', '$2b$12$example_hash_here_ceo', 'Chief Executive Officer', 'EXECUTIVE'),
('finance', '$2b$12$example_hash_here_finance', 'Finance Manager', 'FINANCE'),
('plant', '$2b$12$example_hash_here_plant', 'Plant Lead', 'PLANT'),
('auditor', '$2b$12$example_hash_here_auditor', 'System Auditor', 'AUDITOR')
ON CONFLICT (username) DO NOTHING;
