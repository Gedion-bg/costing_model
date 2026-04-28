const db = require('../config/database');
const bcrypt = require('bcrypt');
const { SovereignError } = require('../middleware/errorHandler');
const logger = require('../config/logger');

// Allowed roles must match the ENUM in the `sys_users` table
const ALLOWED_ROLES = ['EXECUTIVE', 'FINANCE', 'PLANT', 'AUDITOR'];

// Minimum password length for new users (adjust as needed)
const MIN_PASSWORD_LENGTH = 6;

const userController = {
  /**
   * GET /api/v1/auth/users
   * List all users (Executive, Finance only)
   */
  async getAllUsers(req, res, next) {
    try {
      const [rows] = await db.query(
        `SELECT id, username, full_name, role, is_active, last_login, created_at 
         FROM sys_users ORDER BY username`
      );
      res.json(rows);
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/auth/users
   * Create a new user (Executive, Finance only)
   */
  async createUser(req, res, next) {
    try {
      // --- 1. Sanitize and validate inputs ---
      let { username, full_name, role, password } = req.body;

      // Trim all strings
      username = (username || '').trim();
      full_name = (full_name || '').trim();
      role = (role || '').trim().toUpperCase();
      password = (password || '');

      // --- 2. Business-friendly validations ---
      if (!username) {
        throw new SovereignError('Username is required.', 400);
      }
      if (username.length < 3) {
        throw new SovereignError('Username must be at least 3 characters.', 400);
      }

      if (!password) {
        throw new SovereignError('Password is required.', 400);
      }
      if (password.length < MIN_PASSWORD_LENGTH) {
        throw new SovereignError(
          `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
          400
        );
      }

      if (!role || !ALLOWED_ROLES.includes(role)) {
        throw new SovereignError(
          `Invalid role. Allowed roles are: ${ALLOWED_ROLES.join(', ')}.`,
          400
        );
      }

      // --- 3. Check for duplicate username ---
      const [existing] = await db.query(
        'SELECT id FROM sys_users WHERE username = $1',
        [username]
      );
      if (existing.length > 0) {
        throw new SovereignError(
          `The username "${username}" is already taken.`,
          409
        );
      }

      // --- 4. Hash password and insert ---
      const saltRounds = 12;
      const passwordHash = await bcrypt.hash(password, saltRounds);

      await db.query(
        `INSERT INTO sys_users (username, password_hash, full_name, role) VALUES ($1, $2, $3, $4)`,
        [username, passwordHash, full_name, role]
      );

      logger.audit('USER_CREATED', req.user.id, {
        newUser: username,
        role,
      });

      res.status(201).json({
        success: true,
        message: `User "${username}" created successfully.`,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * PUT /api/v1/auth/users/:id
   * Update user (role, full_name, is_active, etc.)
   */
  async updateUser(req, res, next) {
    try {
      const { id } = req.params;
      let { role, full_name, is_active } = req.body;

      const updates = [];
      const params = [];

      // --- Validate and sanitize role ---
      if (role !== undefined) {
        role = role.trim().toUpperCase();
        if (!ALLOWED_ROLES.includes(role)) {
          throw new SovereignError(
            `Invalid role. Allowed roles are: ${ALLOWED_ROLES.join(', ')}.`,
            400
          );
        }
        updates.push(`role = $${params.length + 1}`);
        params.push(role);
      }

      // --- Full name ---
      if (full_name !== undefined) {
        full_name = full_name.trim();
        updates.push(`full_name = $${params.length + 1}`);
        params.push(full_name);
      }

      // --- Active status ---
      if (is_active !== undefined) {
        updates.push(`is_active = $${params.length + 1}`);
        params.push(!!is_active);
      }

      if (updates.length === 0) {
        throw new SovereignError('No fields to update.', 400);
      }

      params.push(id);
      await db.query(`UPDATE sys_users SET ${updates.join(', ')} WHERE id = $${params.length}`, params);

      logger.audit('USER_UPDATED', req.user.id, { targetUserId: id, updates });

      res.json({ success: true, message: 'User updated.' });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = userController;