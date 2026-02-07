require('dotenv').config();
const ldapService = require('./services/ldapService');

async function testLDAP() {
    console.log('=== LDAP Configuration ===');
    console.log('Server:', process.env.LDAP_SERVER);
    console.log('Port:', process.env.LDAP_PORT);
    console.log('Base DN:', process.env.LDAP_BASE_DN);
    console.log('Domain:', process.env.LDAP_DOMAIN);
    console.log('LDAP Enabled:', process.env.LDAP_ENABLED);
    console.log();

    // Verifica se LDAP está habilitado
    if (process.env.LDAP_ENABLED !== 'true') {
        console.log('⚠️  LDAP is disabled in .env (LDAP_ENABLED=false)');
        console.log('Set LDAP_ENABLED=true to test LDAP authentication');
        process.exit(0);
    }

    // Teste 1: Conexão com timeout reduzido
    console.log('Testing connection...');
    console.log('⏳ This will timeout if you are not on the school network (VLAN Pedagógica)');
    console.log();
    
    try {
        const connected = await ldapService.testConnection();
        
        if (!connected) {
            console.error('❌ Failed to connect to LDAP server');
            console.log();
            console.log('💡 Possible reasons:');
            console.log('   1. You are not connected to the school network (VLAN Pedagógica)');
            console.log('   2. The LDAP server is down or unreachable');
            console.log('   3. Wrong server IP or port in .env');
            console.log();
            console.log('📝 To test locally without LDAP:');
            console.log('   Set LDAP_ENABLED=false in your .env file');
            process.exit(1);
        }
        
        console.log('✅ Connection successful!');
        console.log();

        // Teste 2: Autenticação
        const testUser = 'a22307370'; // <-- Substitui pelo teu número
        const testPass = 'your_password_here'; // <-- NÃO committes isto!

        if (testPass === 'your_password_here') {
            console.log('⚠️  Please update testUser and testPass variables with your credentials');
            process.exit(0);
        }

        console.log(`Testing authentication for: ${testUser}`);
        const userData = await ldapService.authenticate(testUser, testPass);
        
        if (userData) {
            console.log('✅ Authentication successful!');
            console.log('User data:', JSON.stringify(userData, null, 2));
        } else {
            console.log('❌ Authentication failed - Invalid credentials');
        }

    } catch (error) {
        console.error('❌ LDAP Error:', error.message);
        console.log();
        console.log('💡 This usually means you are not on the school network');
        console.log('   The LDAP server (192.168.10.2) is only accessible from VLAN Pedagógica');
        process.exit(1);
    }

    process.exit(0);
}

testLDAP().catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});
