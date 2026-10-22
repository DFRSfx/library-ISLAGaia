require('dotenv').config();
const readline = require('readline');
const ldapService = require('./services/ldapService');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function question(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

async function testAuth() {
    console.log('=== Auth API Configuration ===');
    console.log('Base URL:', process.env.AUTH_API_URL || 'https://auth.dariosoares.dev');
    console.log('API Key configured:', Boolean(process.env.AUTH_API_KEY || process.env.LDAP_API_KEY));
    console.log('Enabled:', ldapService.isEnabled());
    console.log();

    console.log('1️⃣  Testing /health endpoint...');
    const healthy = await ldapService.testConnection();
    console.log(`   Health check result: ${healthy ? '✅ HEALTHY' : '❌ UNHEALTHY'}\n`);

    const username = await question('Enter username or internal number (e.g. jdoe, a22307370): ');
    const password = await question('Enter password: ');

    if (!username || !password) {
        console.log('❌ Username and password are required');
        rl.close();
        process.exit(1);
    }

    console.log('\n2️⃣  Testing POST /v1/auth...');
    const user = await ldapService.authenticate(username, password);

    if (user) {
        console.log('✅  Authentication successful!');
        console.log('   User details:');
        console.log('   - Username:', user.username);
        console.log('   - Email:', user.email);
        console.log('   - Display Name:', user.displayName);
    } else {
        console.log('❌  Authentication failed! Check credentials, API key, or origin limits.');
    }

    rl.close();
    process.exit(0);
}

testAuth().catch((error) => {
    console.error('Unexpected error:', error);
    rl.close();
    process.exit(1);
});
