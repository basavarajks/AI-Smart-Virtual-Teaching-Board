const { initDB } = require('../config/database');
console.log('🔧 Setting up database...');
initDB().then(() => {
  console.log('✅ Done! Run: npm start');
  process.exit(0);
}).catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});
