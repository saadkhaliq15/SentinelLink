/**
 * Create test users for MITM attack demonstration
 * Run this script to set up Alice, Bob, and Mallory accounts
 */

const axios = require('axios');

const API_BASE_URL = 'http://localhost:3000';

const testUsers = [
  {
    username: 'alice',
    password: 'alice123',
    description: 'Alice - Legitimate user (Sender)',
  },
  {
    username: 'bob',
    password: 'bob123',
    description: 'Bob - Legitimate user (Receiver)',
  },
  {
    username: 'mallory',
    password: 'mallory123',
    description: 'Mallory - Attacker (MITM)',
  },
];

/**
 * Generate a dummy RSA public key for testing
 * In real scenario, this would be generated client-side
 */
function generateDummyPublicKey(username) {
  // This is a placeholder - in real app, keys are generated in browser
  return `-----BEGIN PUBLIC KEY-----\nDUMMY_KEY_FOR_${username.toUpperCase()}_DEMO\n-----END PUBLIC KEY-----`;
}

async function createUser(username, password) {
  try {
    const response = await axios.post(`${API_BASE_URL}/auth/register`, {
      username,
      password,
      publicKey: generateDummyPublicKey(username),
    });
    
    console.log(`✅ Created user: ${username}`);
    console.log(`   User ID: ${response.data.userId}`);
    console.log(`   Token: ${response.data.token.substring(0, 20)}...`);
    
    return response.data;
  } catch (error) {
    if (error.response?.status === 409) {
      console.log(`⚠️  User ${username} already exists`);
      
      // Try to login instead
      try {
        const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, {
          username,
          password,
        });
        console.log(`✅ Logged in as ${username}`);
        console.log(`   User ID: ${loginResponse.data.userId}`);
        return loginResponse.data;
      } catch (loginError) {
        console.error(`❌ Failed to login as ${username}:`, loginError.response?.data || loginError.message);
        return null;
      }
    } else {
      console.error(`❌ Failed to create user ${username}:`, error.response?.data || error.message);
      return null;
    }
  }
}

async function main() {
  console.log('=================================================');
  console.log('  MITM Attack Demonstration - User Setup');
  console.log('=================================================\n');
  
  console.log('📝 Note: This script creates dummy users for demonstration.');
  console.log('   For proper key generation, register through the frontend.\n');
  
  const createdUsers = {};
  
  for (const user of testUsers) {
    console.log(`\n🔧 Creating: ${user.description}`);
    const result = await createUser(user.username, user.password);
    if (result) {
      createdUsers[user.username] = result;
    }
  }
  
  console.log('\n=================================================');
  console.log('  User Creation Complete');
  console.log('=================================================\n');
  
  console.log('📋 Test User Credentials:\n');
  testUsers.forEach(user => {
    console.log(`${user.description}:`);
    console.log(`  Username: ${user.username}`);
    console.log(`  Password: ${user.password}`);
    if (createdUsers[user.username]) {
      console.log(`  User ID: ${createdUsers[user.username].userId}`);
    }
    console.log('');
  });
  
  console.log('📌 Next Steps:');
  console.log('1. Open frontend in two browsers (Alice and Bob)');
  console.log('2. Register or login with above credentials');
  console.log('3. Generate proper RSA keys through the frontend');
  console.log('4. Follow vulnerable-demo.md for MITM demonstration');
  console.log('5. Follow protected-demo.md for signature protection demo\n');
  
  // Save user data for other scripts
  const fs = require('fs');
  fs.writeFileSync(
    './test-users.json',
    JSON.stringify(createdUsers, null, 2)
  );
  console.log('💾 User data saved to test-users.json\n');
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
