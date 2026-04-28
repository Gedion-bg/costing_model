require('dotenv').config();
const db = require('../src/config/database');

const period = process.argv[2];
if (!period) {
  console.error('Usage: node scripts/syncGLToAllocations.js <YYYY-MM-01>');
  process.exit(1);
}

async function syncGL() {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // For each cost pool, sum the allocated amounts from cost_allocations
    const [allocations] = await conn.query(
      `SELECT cost_pool, SUM(allocated_amount) as total_allocated
       FROM cost_allocations
       WHERE period = ?
       GROUP BY cost_pool`,
      [period]
    );

    // Map cost pool to the corresponding GL account(s)
    const poolToAccounts = {
      DL: ['5210', '5220', '5230'],
      FO: ['5310', '5320', '5330', '5340', '5350', '5360', '5370'],
      SD: ['6110', '6120', '6130', '6140', '6150'],
      ADMIN: ['6210', '6220', '6230', '6240', '6250', '6270', '6280', '6290'],
    };

    for (const alloc of allocations) {
      const accounts = poolToAccounts[alloc.cost_pool];
      if (!accounts) continue;

      const totalAllocated = parseFloat(alloc.total_allocated);
      
      // Get the current total GL balance for these accounts
      const [glRows] = await conn.query(
        `SELECT SUM(balance) as total FROM gl_balances 
         WHERE period = ? AND account_id IN (?)`,
        [period, accounts]
      );
      const currentGLTotal = glRows[0]?.total || 0;

      if (currentGLTotal === 0) {
        // If no GL entries exist, create them by distributing the total across accounts proportionally
        // For simplicity, put everything into the first account of the pool
        const primaryAccount = accounts[0];
        await conn.query(
          `INSERT INTO gl_balances (account_id, period, balance) VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE balance = VALUES(balance)`,
          [primaryAccount, period, totalAllocated]
        );
        console.log(`✅ Set ${primaryAccount} to ${totalAllocated.toFixed(2)} (${alloc.cost_pool})`);
      } else {
        // Scale existing balances proportionally to match totalAllocated
        const scaleFactor = totalAllocated / currentGLTotal;
        for (const acc of accounts) {
          await conn.query(
            `UPDATE gl_balances SET balance = balance * ? WHERE period = ? AND account_id = ?`,
            [scaleFactor, period, acc]
          );
        }
        console.log(`✅ Scaled ${accounts.length} accounts for ${alloc.cost_pool} by factor ${scaleFactor.toFixed(4)}`);
      }
    }

    await conn.commit();
    console.log('\n🎉 GL balances synchronized to theoretical allocations.');
  } catch (err) {
    await conn.rollback();
    console.error('❌ Error:', err);
  } finally {
    conn.release();
    await db.end();
  }
}

syncGL();