require('dotenv').config();

console.log('=== Token Verification ===');
console.log('Token exists:', !!process.env.TOKEN);
console.log('Token length:', process.env.TOKEN ? process.env.TOKEN.length : 0);
console.log('Token starts with:', process.env.TOKEN ? process.env.TOKEN.substring(0, 5) : 'N/A');
console.log('Token parts:', process.env.TOKEN ? process.env.TOKEN.split('.').length : 0);

// Validate format
if (process.env.TOKEN) {
  const parts = process.env.TOKEN.split('.');
  if (parts.length === 3) {
    console.log('✅ Token format is valid (3 parts)');
    console.log('Part 1 length:', parts[0].length);
    console.log('Part 2 length:', parts[1].length);
    console.log('Part 3 length:', parts[2].length);
    
    if (parts[0].startsWith('MT')) {
      console.log('✅ Token starts with MT (looks correct)');
    } else {
      console.log('❌ Token should start with MT but starts with:', parts[0].substring(0, 5));
    }
  } else {
    console.log('❌ Token format is invalid (should have 3 parts)');
  }
}

console.log('\n=== Other Environment Variables ===');
console.log('GUILD_ID:', process.env.GUILD_ID ? '✅ Set' : '❌ Missing');
console.log('STAFF_ROLE_ID:', process.env.STAFF_ROLE_ID ? '✅ Set' : '❌ Missing');
console.log('SELLER_ROLE_ID:', process.env.SELLER_ROLE_ID ? '✅ Set' : '❌ Missing');
console.log('CATEGORY_ID:', process.env.CATEGORY_ID ? '✅ Set' : '⚠️ Optional');
