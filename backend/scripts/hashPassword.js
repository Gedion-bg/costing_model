const bcrypt = require('bcrypt');

const hashPassword = async (plainText) => {
  const saltRounds = 12;
  return await bcrypt.hash(plainText, saltRounds);
};

(async () => {
  const users = ['ceo', 'finance', 'plant', 'auditor'];
  console.log('-- Run these SQL statements to update passwords:');
  for (const u of users) {
    const hash = await hashPassword('ChangeMe123!');
    console.log(`UPDATE sys_users SET password_hash = '${hash}' WHERE username = '${u}';`);
  }
})();