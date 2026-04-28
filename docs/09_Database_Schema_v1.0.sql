-- =============================================================================
-- South Spring Suite v3.0 – Complete Database Schema v1.0
-- =============================================================================
-- Purpose: This script creates all tables, indexes, and seed data for the
--          South Spring Suite costing and optimization platform.
-- Database: MySQL 8.0+
-- Usage:    mysql -u root -p southspring < 09_Database_Schema_v1.0.sql
-- =============================================================================

-- Create the database (if it doesn't exist)
CREATE DATABASE IF NOT EXISTS southspring
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE southspring;

-- =============================================================================
-- PART 1: CORE COSTING TABLES (The Foundation)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. SKU Master – The list of all products we manufacture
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
-- 2. Material Registry – All raw materials and their standard costs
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
-- 3. BOM Definitions – The exact recipe for each product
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
-- 4. Ledger Mappings – The rulebook connecting Peachtree accounts to cost categories
-- -----------------------------------------------------------------------------
CREATE TABLE ledger_mappings (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    account_id VARCHAR(20) UNIQUE NOT NULL COMMENT 'Peachtree account number (e.g., 5110)',
    account_name VARCHAR(100) COMMENT 'Account description from Peachtree',
    cost_pool ENUM('DM', 'DL', 'FO', 'SD', 'ADMIN', 'EXCLUDE') NOT NULL 
        COMMENT 'Which cost category this account belongs to',
    allocation_driver VARCHAR(50) COMMENT 'How costs are spread to products (e.g., machine_minutes)',
    is_active BOOLEAN DEFAULT TRUE COMMENT 'Whether this mapping is currently active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='Maps Peachtree General Ledger accounts to internal cost pools';

-- -----------------------------------------------------------------------------
-- 5. Staging Ledger Entries – Temporary holding for raw Peachtree data
-- -----------------------------------------------------------------------------
CREATE TABLE stg_ledger_entries (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    account_id VARCHAR(20) NOT NULL COMMENT 'Raw account number from file',
    account_name VARCHAR(255) COMMENT 'Raw account name from file',
    period DATE NOT NULL COMMENT 'Financial period (YYYY-MM-01)',
    balance DECIMAL(18,4) NOT NULL COMMENT 'Raw balance amount from file',
    source_file VARCHAR(255) COMMENT 'Original filename uploaded',
    row_hash CHAR(64) COMMENT 'Unique fingerprint to prevent duplicate imports',
    imported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_account_period (account_id, period)
) ENGINE=InnoDB COMMENT='Staging table – raw data from Peachtree before processing';

-- -----------------------------------------------------------------------------
-- 6. GL Balances – Cleaned, official monthly balances
-- -----------------------------------------------------------------------------
CREATE TABLE gl_balances (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    account_id VARCHAR(20) NOT NULL COMMENT 'Peachtree account number',
    period DATE NOT NULL COMMENT 'Financial period (YYYY-MM-01)',
    balance DECIMAL(18,4) NOT NULL COMMENT 'Official balance for the period',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES ledger_mappings(account_id) ON DELETE RESTRICT,
    UNIQUE KEY unique_balance (account_id, period),
    INDEX idx_period (period)
) ENGINE=InnoDB COMMENT='Single source of truth – cleaned monthly GL balances';

-- -----------------------------------------------------------------------------
-- 7. Cost Allocations – Final calculated costs per product per month
-- -----------------------------------------------------------------------------
CREATE TABLE cost_allocations (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    sku_id INT NOT NULL COMMENT 'Which product',
    period DATE NOT NULL COMMENT 'Financial period (YYYY-MM-01)',
    cost_pool ENUM('DM', 'DL', 'FO', 'SD', 'ADMIN') NOT NULL COMMENT 'Cost category',
    allocated_amount DECIMAL(18,4) NOT NULL COMMENT 'Total cost allocated to this product for this pool',
    calculation_metadata JSON COMMENT 'Details of how this number was calculated (for audit)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE RESTRICT,
    UNIQUE KEY unique_allocation (sku_id, period, cost_pool),
    INDEX idx_sku_period (sku_id, period)
) ENGINE=InnoDB COMMENT='The final cost per product per month – powers the dashboard';

-- -----------------------------------------------------------------------------
-- 8. Monthly Snapshots – Frozen history for period-over-period comparisons
-- -----------------------------------------------------------------------------
CREATE TABLE monthly_snapshots (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    sku_id INT NOT NULL COMMENT 'Which product',
    snapshot_date DATE NOT NULL COMMENT 'Financial period (YYYY-MM-01)',
    effective_material_cost DECIMAL(18,4) NOT NULL COMMENT 'Direct Material cost per unit',
    effective_labor_cost DECIMAL(18,4) NOT NULL COMMENT 'Direct Labor cost per unit',
    effective_overhead_rate DECIMAL(18,4) NOT NULL COMMENT 'Total overhead cost per unit',
    total_unit_cost DECIMAL(18,4) NOT NULL COMMENT 'Total cost per bottle',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE RESTRICT,
    INDEX idx_sku_snapshot (sku_id, snapshot_date)
) ENGINE=InnoDB COMMENT='Frozen monthly snapshots – enables year-over-year comparisons';

-- =============================================================================
-- PART 2: PEACHTREE INTEGRATION TABLES (Pillar 7)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 9. Suspense Pool – Quarantine for unmapped Peachtree accounts
-- -----------------------------------------------------------------------------
CREATE TABLE suspense_pool (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    stg_entry_id INT NOT NULL COMMENT 'Reference to the raw staging entry',
    reason VARCHAR(255) COMMENT 'Why this account could not be mapped',
    resolution_status ENUM('PENDING', 'MAPPED', 'IGNORED') DEFAULT 'PENDING' 
        COMMENT 'Current status of this orphan',
    resolved_by INT COMMENT 'User ID who resolved it',
    resolved_at TIMESTAMP NULL COMMENT 'When it was resolved',
    FOREIGN KEY (stg_entry_id) REFERENCES stg_ledger_entries(id) ON DELETE CASCADE,
    INDEX idx_status (resolution_status)
) ENGINE=InnoDB COMMENT='Quarantine area – expenses that need manual assignment';

-- -----------------------------------------------------------------------------
-- 10. GL Imports – Enhanced tracking of Peachtree file processing
-- -----------------------------------------------------------------------------
CREATE TABLE gl_imports (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    import_date DATE NOT NULL COMMENT 'When the file was uploaded',
    account_id VARCHAR(20) NOT NULL COMMENT 'Peachtree account number',
    account_name VARCHAR(100) COMMENT 'Account description',
    balance_etb DECIMAL(18,4) NOT NULL COMMENT 'Balance amount in ETB',
    mapped_category VARCHAR(50) COMMENT 'Which cost pool it was assigned to',
    fiscal_period VARCHAR(20) COMMENT 'Financial period (e.g., March 2026)',
    is_mapped BOOLEAN DEFAULT FALSE COMMENT 'Whether it was successfully mapped',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='Audit trail of Peachtree file imports and mapping status';

-- =============================================================================
-- PART 3: VARIANCE ANALYSIS TABLES (1% Expert Refinements)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 11. Production Logs – Actual daily production data from the factory floor
-- -----------------------------------------------------------------------------
CREATE TABLE production_logs (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    log_date DATE NOT NULL COMMENT 'Date of production',
    sku_id INT NOT NULL COMMENT 'Which product was produced',
    bottles_produced INT NOT NULL COMMENT 'Number of good bottles produced',
    preforms_issued INT NOT NULL COMMENT 'Total preforms taken from store',
    film_issued_kg DECIMAL(10,4) NOT NULL COMMENT 'Total shrink film used (kg)',
    caps_issued INT NOT NULL COMMENT 'Total caps used',
    glue_issued_kg DECIMAL(10,4) DEFAULT 0 COMMENT 'Total glue used (kg)',
    actual_preform_cost DECIMAL(18,4) DEFAULT NULL COMMENT 'Actual price paid per preform for this batch',
    actual_film_cost DECIMAL(18,4) DEFAULT NULL COMMENT 'Actual price paid per kg of film',
    actual_cap_cost DECIMAL(18,4) DEFAULT NULL COMMENT 'Actual price paid per cap',
    actual_glue_cost DECIMAL(18,4) DEFAULT NULL COMMENT 'Actual price paid per kg of glue',
    notes TEXT COMMENT 'Any additional notes (e.g., machine downtime, power issues)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE RESTRICT,
    INDEX idx_log_date (log_date)
) ENGINE=InnoDB COMMENT='Daily actual production data – used for variance analysis';

-- -----------------------------------------------------------------------------
-- 12. Material Price History – Actual purchase prices from supplier invoices
-- -----------------------------------------------------------------------------
CREATE TABLE material_price_history (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    material_id INT NOT NULL COMMENT 'Which raw material',
    price_per_unit DECIMAL(18,4) NOT NULL COMMENT 'Actual price paid per unit',
    effective_date DATE NOT NULL COMMENT 'Date the price was effective',
    source ENUM('PO', 'Invoice', 'Contract', 'Manual') DEFAULT 'Manual' COMMENT 'Source of this price',
    po_number VARCHAR(50) COMMENT 'Purchase Order reference',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (material_id) REFERENCES material_registry(id) ON DELETE CASCADE,
    INDEX idx_material_date (material_id, effective_date)
) ENGINE=InnoDB COMMENT='History of actual purchase prices – used for Price Variance';

-- -----------------------------------------------------------------------------
-- 13. Variance Summary – Pre-calculated variances for executive dashboard
-- -----------------------------------------------------------------------------
CREATE TABLE variance_summary (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    period DATE NOT NULL COMMENT 'Financial period (YYYY-MM-01)',
    sku_id INT NOT NULL COMMENT 'Which product',
    component_id VARCHAR(20) NOT NULL COMMENT 'Which component (e.g., PF-200)',
    bottles_produced INT NOT NULL COMMENT 'Total bottles produced this period',
    std_qty DECIMAL(12,6) NOT NULL COMMENT 'Standard quantity expected (with waste)',
    std_price DECIMAL(18,4) NOT NULL COMMENT 'Standard price per unit',
    std_cost DECIMAL(18,4) NOT NULL COMMENT 'Standard total cost = std_qty * std_price',
    actual_qty DECIMAL(12,6) NOT NULL COMMENT 'Actual quantity used',
    actual_price DECIMAL(18,4) NOT NULL COMMENT 'Actual price paid',
    actual_cost DECIMAL(18,4) NOT NULL COMMENT 'Actual total cost = actual_qty * actual_price',
    usage_variance DECIMAL(18,4) NOT NULL COMMENT '(AQ - SQ) * SP – Plant Lead responsibility',
    price_variance DECIMAL(18,4) NOT NULL COMMENT '(AP - SP) * AQ – Purchasing responsibility',
    total_variance DECIMAL(18,4) NOT NULL COMMENT 'Usage + Price variance',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE RESTRICT,
    INDEX idx_period_sku (period, sku_id)
) ENGINE=InnoDB COMMENT='Pre-calculated dual variances for fast executive reporting';

-- =============================================================================
-- SPC CONTROL LIMITS & ANOMALY LOG (Automated Anomaly Detection)
-- =============================================================================

-- Stores rolling statistics and control limits per SKU/component
CREATE TABLE spc_control_limits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sku_id INT NOT NULL,
    component_id VARCHAR(20) NOT NULL COMMENT 'e.g., PF-200, or ''ALL'' for aggregate',
    variance_type ENUM('USAGE', 'PRICE') NOT NULL,
    calculation_date DATE NOT NULL COMMENT 'Date the limits were calculated',
    lookback_months INT NOT NULL DEFAULT 6 COMMENT 'Number of months used for baseline',
    mean_value DECIMAL(18,4) NOT NULL,
    stddev_value DECIMAL(18,4) NOT NULL,
    upper_control_limit DECIMAL(18,4) NOT NULL COMMENT 'Mean + 2*StdDev',
    lower_control_limit DECIMAL(18,4) NOT NULL COMMENT 'Mean - 2*StdDev',
    upper_warning_limit DECIMAL(18,4) NOT NULL COMMENT 'Mean + 1.5*StdDev',
    lower_warning_limit DECIMAL(18,4) NOT NULL COMMENT 'Mean - 1.5*StdDev',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE CASCADE,
    INDEX idx_sku_component (sku_id, component_id, variance_type)
) ENGINE=InnoDB COMMENT='SPC control limits for anomaly detection';

-- Logs detected anomalies for audit and review
CREATE TABLE spc_anomaly_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    detection_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    sku_id INT NOT NULL,
    component_id VARCHAR(20) NOT NULL,
    variance_type ENUM('USAGE', 'PRICE') NOT NULL,
    period DATE NOT NULL COMMENT 'Month (YYYY-MM-01) where anomaly occurred',
    actual_value DECIMAL(18,4) NOT NULL,
    expected_mean DECIMAL(18,4) NOT NULL,
    stddev_value DECIMAL(18,4) NOT NULL,
    z_score DECIMAL(6,2) NOT NULL COMMENT '(Actual - Mean) / StdDev',
    severity ENUM('WARNING', 'ALERT', 'CRITICAL') NOT NULL,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by INT NULL,
    acknowledged_at TIMESTAMP NULL,
    notes TEXT,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE CASCADE,
    FOREIGN KEY (acknowledged_by) REFERENCES sys_users(id) ON DELETE SET NULL,
    INDEX idx_detection_time (detection_time),
    INDEX idx_acknowledged (acknowledged)
) ENGINE=InnoDB COMMENT='Log of detected SPC anomalies';

-- =============================================================================
-- PART 4: PILLAR 8 OPTIMIZATION TABLES (Advanced Operations Research)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 14. Demand Forecast – Weekly sales projections for each product
-- -----------------------------------------------------------------------------
CREATE TABLE demand_forecast (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    sku_id INT NOT NULL COMMENT 'Which product',
    week_start DATE NOT NULL COMMENT 'First day of the forecast week',
    forecasted_units INT NOT NULL COMMENT 'Projected sales for the week',
    forecast_stddev INT DEFAULT 0 COMMENT 'Standard deviation – measure of uncertainty',
    confidence_level DECIMAL(3,2) DEFAULT 0.95 COMMENT 'Statistical confidence (e.g., 95%)',
    source ENUM('SALES_HISTORY', 'MANUAL', 'CUSTOMER_PO') DEFAULT 'SALES_HISTORY' 
        COMMENT 'Where the forecast came from',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE CASCADE,
    UNIQUE KEY unique_sku_week (sku_id, week_start),
    INDEX idx_week (week_start)
) ENGINE=InnoDB COMMENT='Weekly demand forecasts – feeds the optimization engine';

-- -----------------------------------------------------------------------------
-- 15. Changeover Matrix – Time and cost to switch between products
-- -----------------------------------------------------------------------------
CREATE TABLE changeover_matrix (
    from_sku_id INT NOT NULL COMMENT 'Product we are switching FROM',
    to_sku_id INT NOT NULL COMMENT 'Product we are switching TO',
    setup_time_hours DECIMAL(4,2) NOT NULL COMMENT 'Time required for the changeover (hours)',
    setup_cost_etb DECIMAL(10,2) NOT NULL COMMENT 'Cost of lost production during changeover',
    notes TEXT COMMENT 'Additional notes (e.g., special tooling required)',
    PRIMARY KEY (from_sku_id, to_sku_id),
    FOREIGN KEY (from_sku_id) REFERENCES sku_master(id) ON DELETE CASCADE,
    FOREIGN KEY (to_sku_id) REFERENCES sku_master(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Changeover times and costs – used for sequencing optimization';

-- -----------------------------------------------------------------------------
-- 16. Warehouse Capacity – Physical storage limits
-- -----------------------------------------------------------------------------
CREATE TABLE warehouse_capacity (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    storage_location VARCHAR(50) DEFAULT 'MAIN_WAREHOUSE' COMMENT 'Which warehouse',
    sku_id INT NULL COMMENT 'If NULL, applies to total capacity; else per-product limit',
    max_pallets INT NOT NULL COMMENT 'Maximum number of pallets allowed',
    bottles_per_pallet INT NOT NULL COMMENT 'How many bottles fit on one pallet',
    effective_date DATE NOT NULL COMMENT 'When this limit becomes effective',
    expiry_date DATE DEFAULT NULL COMMENT 'When this limit expires',
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Warehouse storage capacity limits';

-- -----------------------------------------------------------------------------
-- 17. Production Plan – The optimized weekly production schedule
-- -----------------------------------------------------------------------------
CREATE TABLE production_plan (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    plan_version INT NOT NULL DEFAULT 1 COMMENT 'Version number of this plan',
    week_start DATE NOT NULL COMMENT 'First day of the production week',
    sequence_order INT NOT NULL COMMENT 'Order in which products are run (1, 2, 3...)',
    sku_id INT NOT NULL COMMENT 'Which product to run',
    batch_size INT NOT NULL COMMENT 'How many bottles to produce',
    planned_start DATETIME NOT NULL COMMENT 'Scheduled start time',
    planned_end DATETIME NOT NULL COMMENT 'Scheduled end time',
    status ENUM('DRAFT', 'APPROVED', 'EXECUTING', 'COMPLETED') DEFAULT 'DRAFT' 
        COMMENT 'Current status of this plan',
    created_by INT COMMENT 'User ID who created/approved it',
    approved_by INT COMMENT 'User ID who approved it',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE RESTRICT,
    INDEX idx_week_status (week_start, status)
) ENGINE=InnoDB COMMENT='The Production Wheel – optimized weekly schedule';

-- -----------------------------------------------------------------------------
-- 18. Safety Stock Levels – Recommended buffer inventory
-- -----------------------------------------------------------------------------
CREATE TABLE safety_stock_levels (
    sku_id INT NOT NULL COMMENT 'Which product',
    effective_date DATE NOT NULL COMMENT 'When this recommendation is effective',
    cycle_stock INT NOT NULL COMMENT 'Average inventory from normal batch cycles',
    safety_stock INT NOT NULL COMMENT 'Extra buffer for demand variability',
    reorder_point INT NOT NULL COMMENT 'Inventory level that triggers a new production run',
    max_inventory INT NOT NULL COMMENT 'Maximum expected inventory (cycle + safety)',
    service_level_target DECIMAL(3,2) DEFAULT 0.98 COMMENT 'Target service level (98% = stockout 2% of time)',
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (sku_id, effective_date),
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Recommended safety stock levels – prevents stockouts';

-- -----------------------------------------------------------------------------
-- 19. Purchase Requisitions – Auto-generated material orders
-- -----------------------------------------------------------------------------
CREATE TABLE purchase_requisitions (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    requisition_number VARCHAR(20) UNIQUE NOT NULL COMMENT 'Human-readable reference (e.g., PR-2026-001)',
    material_id INT NOT NULL COMMENT 'Which raw material to order',
    quantity_required DECIMAL(12,4) NOT NULL COMMENT 'How much to order',
    unit VARCHAR(20) NOT NULL COMMENT 'Unit of measure',
    required_by_date DATE NOT NULL COMMENT 'Date the material must be available',
    order_by_date DATE NOT NULL COMMENT 'Latest date the PO must be issued (lead time adjusted)',
    status ENUM('PENDING', 'APPROVED', 'ORDERED', 'RECEIVED') DEFAULT 'PENDING' 
        COMMENT 'Current status of this requisition',
    production_plan_id INT NULL COMMENT 'Which production plan triggered this order',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (material_id) REFERENCES material_registry(id) ON DELETE RESTRICT,
    FOREIGN KEY (production_plan_id) REFERENCES production_plan(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Auto-generated purchase requisitions from MRP explosion';

-- -----------------------------------------------------------------------------
-- 20. Labor Skills – Operator skill inventory
-- -----------------------------------------------------------------------------
CREATE TABLE labor_skills (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    employee_name VARCHAR(100) NOT NULL COMMENT 'Operator name',
    skill_type ENUM('FILLER_OP', 'PALLETIZER', 'CHANGEOVER_TECH', 'QC_TECH') 
        COMMENT 'Type of skill',
    skill_level TINYINT DEFAULT 1 COMMENT '1 = Junior, 3 = Senior',
    hourly_rate DECIMAL(8,2) NOT NULL COMMENT 'Hourly wage (ETB)',
    available_shifts SET('DAY','NIGHT') DEFAULT 'DAY' COMMENT 'Which shifts this operator can work',
    is_active BOOLEAN DEFAULT TRUE COMMENT 'Whether currently employed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='Operator skills and availability – used for shift scheduling';

-- -----------------------------------------------------------------------------
-- 21. Shift Schedule – Planned operator assignments
-- -----------------------------------------------------------------------------
CREATE TABLE shift_schedule (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    shift_date DATE NOT NULL COMMENT 'Date of the shift',
    shift ENUM('DAY', 'NIGHT') NOT NULL COMMENT 'Which shift',
    production_plan_id INT NOT NULL COMMENT 'Which production plan this shift supports',
    employee_id INT NOT NULL COMMENT 'Which operator is assigned',
    assigned_hours DECIMAL(4,1) NOT NULL COMMENT 'Number of hours scheduled',
    labor_cost_etb DECIMAL(10,2) NOT NULL COMMENT 'Total labor cost for this assignment',
    FOREIGN KEY (production_plan_id) REFERENCES production_plan(id) ON DELETE CASCADE,
    FOREIGN KEY (employee_id) REFERENCES labor_skills(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Shift schedule – aligns labor with production needs';

-- =============================================================================
-- PART 5: SECURITY AND AUDIT TABLES
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 22. System Users – User accounts and roles
-- -----------------------------------------------------------------------------
CREATE TABLE sys_users (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    username VARCHAR(50) UNIQUE NOT NULL COMMENT 'Login username',
    password_hash VARCHAR(255) NOT NULL COMMENT 'Encrypted password (bcrypt)',
    full_name VARCHAR(100) COMMENT 'Display name',
    role ENUM('EXECUTIVE', 'FINANCE', 'PLANT', 'AUDITOR') NOT NULL COMMENT 'User role for permissions',
    is_active BOOLEAN DEFAULT TRUE COMMENT 'Whether this account can log in',
    last_login TIMESTAMP NULL COMMENT 'Last successful login time',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='User accounts and role-based permissions';

-- -----------------------------------------------------------------------------
-- 23. Audit Logs – Immutable record of all sensitive changes
-- -----------------------------------------------------------------------------
CREATE TABLE audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Internal unique ID',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'When the action occurred',
    user_id INT COMMENT 'User who performed the action',
    user_name VARCHAR(50) COMMENT 'Username (denormalized for performance)',
    user_role VARCHAR(20) COMMENT 'Role at time of action',
    action_type VARCHAR(20) COMMENT 'INSERT, UPDATE, DELETE, APPROVE, REJECT',
    target_module VARCHAR(50) COMMENT 'Which part of the system was affected (e.g., BOM_DNA, LEDGER)',
    description TEXT COMMENT 'Human-readable description',
    old_value JSON COMMENT 'Complete snapshot before change',
    new_value JSON COMMENT 'Complete snapshot after change',
    ip_address VARCHAR(45) COMMENT 'IP address of the user',
    INDEX idx_timestamp (timestamp),
    INDEX idx_user (user_id),
    INDEX idx_module (target_module)
) ENGINE=InnoDB COMMENT='Immutable audit trail – who changed what, when, and the exact delta';

-- =============================================================================
-- PART 6: INITIAL SEED DATA
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Seed SKU Master (The 4 bottle sizes)
-- -----------------------------------------------------------------------------
INSERT INTO sku_master (sku_code, description, bph, preform_weight_grams) VALUES
('2.0L', '2.0 Liter Bottle', 9500, 40.0000),
('1.2L', '1.2 Liter Bottle', 13500, 28.0000),
('0.6L', '0.6 Liter Bottle', 16000, 18.0000),
('0.35L', '0.35 Liter Bottle', 16000, 14.0000);

-- -----------------------------------------------------------------------------
-- Seed Material Registry (Standardized components with industry costs)
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- Seed BOM Definitions (Recipes with waste factors)
-- -----------------------------------------------------------------------------
-- Helper variables for SKU IDs
SET @sku_2l = 1, @sku_1_2l = 2, @sku_0_6l = 3, @sku_0_35l = 4;
SET @pf_200 = 1, @pf_120 = 2, @pf_060 = 3, @pf_035 = 4;
SET @cap = 5, @label = 6, @water = 7, @film = 8, @glue = 9;

INSERT INTO bom_definitions (sku_id, material_id, quantity_required, unit, wastage_buffer) VALUES
-- 2.0L Recipe
(@sku_2l, @pf_200, 1.0000, 'pcs', 0.0200),
(@sku_2l, @cap, 1.0000, 'pcs', 0.0100),
(@sku_2l, @label, 1.0000, 'pcs', 0.0150),
(@sku_2l, @water, 2.0500, 'L', 0.0250),
(@sku_2l, @film, 0.0058, 'kg', 0.0100),
(@sku_2l, @glue, 0.00012, 'kg', 0.0200),

-- 1.2L Recipe
(@sku_1_2l, @pf_120, 1.0000, 'pcs', 0.0200),
(@sku_1_2l, @cap, 1.0000, 'pcs', 0.0100),
(@sku_1_2l, @label, 1.0000, 'pcs', 0.0150),
(@sku_1_2l, @water, 1.2300, 'L', 0.0250),
(@sku_1_2l, @film, 0.0050, 'kg', 0.0100),
(@sku_1_2l, @glue, 0.00012, 'kg', 0.0200),

-- 0.6L Recipe
(@sku_0_6l, @pf_060, 1.0000, 'pcs', 0.0200),
(@sku_0_6l, @cap, 1.0000, 'pcs', 0.0100),
(@sku_0_6l, @label, 1.0000, 'pcs', 0.0150),
(@sku_0_6l, @water, 0.6150, 'L', 0.0250),
(@sku_0_6l, @film, 0.0020, 'kg', 0.0100),
(@sku_0_6l, @glue, 0.00008, 'kg', 0.0200),

-- 0.35L Recipe
(@sku_0_35l, @pf_035, 1.0000, 'pcs', 0.0200),
(@sku_0_35l, @cap, 1.0000, 'pcs', 0.0100),
(@sku_0_35l, @label, 1.0000, 'pcs', 0.0150),
(@sku_0_35l, @water, 0.3580, 'L', 0.0250),
(@sku_0_35l, @film, 0.0017, 'kg', 0.0100),
(@sku_0_35l, @glue, 0.00008, 'kg', 0.0200);

-- -----------------------------------------------------------------------------
-- Seed Ledger Mappings (Peachtree COA to Cost Pools)
-- -----------------------------------------------------------------------------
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
('6130', 'Advertising and Promotion', SD, 'distribution_complexity'),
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

-- -----------------------------------------------------------------------------
-- Seed System Users (Default passwords: ChangeMe123! – MUST be changed on first login)
-- Note: These are bcrypt hashes for 'ChangeMe123!'. Replace with real hashes in production.
-- -----------------------------------------------------------------------------
INSERT INTO sys_users (username, password_hash, full_name, role) VALUES
('ceo', '$2b$12$example_hash_here_ceo', 'Chief Executive Officer', 'EXECUTIVE'),
('finance', '$2b$12$example_hash_here_finance', 'Finance Manager', 'FINANCE'),
('plant', '$2b$12$example_hash_here_plant', 'Plant Lead', 'PLANT'),
('auditor', '$2b$12$example_hash_here_auditor', 'System Auditor', 'AUDITOR');

-- -----------------------------------------------------------------------------
-- Seed Changeover Matrix (Initial estimates – to be refined by Plant Lead)
-- -----------------------------------------------------------------------------
INSERT INTO changeover_matrix (from_sku_id, to_sku_id, setup_time_hours, setup_cost_etb, notes) VALUES
-- Switching TO 2.0L
(2, 1, 0.67, 3000.00, '1.2L → 2.0L: ~40 min'),
(3, 1, 0.75, 3375.00, '0.6L → 2.0L: ~45 min'),
(4, 1, 0.75, 3375.00, '0.35L → 2.0L: ~45 min'),
-- Switching TO 1.2L
(1, 2, 1.00, 4500.00, '2.0L → 1.2L: ~60 min (mold change)'),
(3, 2, 0.50, 2250.00, '0.6L → 1.2L: ~30 min'),
(4, 2, 0.50, 2250.00, '0.35L → 1.2L: ~30 min'),
-- Switching TO 0.6L
(1, 3, 1.25, 5625.00, '2.0L → 0.6L: ~75 min'),
(2, 3, 0.75, 3375.00, '1.2L → 0.6L: ~45 min'),
(4, 3, 0.25, 1125.00, '0.35L → 0.6L: ~15 min'),
-- Switching TO 0.35L
(1, 4, 1.25, 5625.00, '2.0L → 0.35L: ~75 min'),
(2, 4, 0.75, 3375.00, '1.2L → 0.35L: ~45 min'),
(3, 4, 0.25, 1125.00, '0.6L → 0.35L: ~15 min');


-- =============================================================================
-- BUDGET TARGETS (Annual Operating Plan)
-- =============================================================================
CREATE TABLE IF NOT EXISTS budget_targets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    fiscal_year INT NOT NULL COMMENT 'e.g., 2026',
    sku_id INT NOT NULL,
    cost_pool ENUM('DM', 'DL', 'FO', 'SD', 'ADMIN', 'VOLUME') NOT NULL,
    budget_amount DECIMAL(18,4) NOT NULL,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sku_id) REFERENCES sku_master(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES sys_users(id),
    UNIQUE KEY unique_budget (fiscal_year, sku_id, cost_pool),
    INDEX idx_year_sku (fiscal_year, sku_id)
) ENGINE=InnoDB COMMENT='Annual budget targets for variance comparison';

-- =============================================================================
-- AUDIT PACK GENERATION LOG
-- =============================================================================
CREATE TABLE IF NOT EXISTS audit_pack_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    period DATE NOT NULL COMMENT 'Month (YYYY-MM-01)',
    generated_by INT NOT NULL,
    file_hash VARCHAR(64) NOT NULL COMMENT 'SHA-256 hash of the generated PDF',
    status ENUM('GENERATED', 'DOWNLOADED', 'EXPIRED') DEFAULT 'GENERATED',
    ip_address VARCHAR(45),
    FOREIGN KEY (generated_by) REFERENCES sys_users(id) ON DELETE CASCADE,
    INDEX idx_period (period)
) ENGINE=InnoDB COMMENT='Log of generated audit packs for traceability';
-- =============================================================================
-- End of Database Schema v1.0
-- =============================================================================