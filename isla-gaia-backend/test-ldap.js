require('dotenv').config();
const { Client } = require('ldapts');
const readline = require('readline');

// Create readline interface for password input
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function question(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

async function testLDAP() {
    console.log('=== LDAP Configuration ===');
    console.log('Server:', process.env.LDAP_SERVER);
    console.log('Port:', process.env.LDAP_PORT);
    console.log('Base DN:', process.env.LDAP_BASE_DN);
    console.log('Domain:', process.env.LDAP_DOMAIN);
    console.log('Search Filter:', process.env.LDAP_SEARCH_FILTER || 'sAMAccountName');
    console.log('LDAP Enabled:', process.env.LDAP_ENABLED);
    console.log();

    // Verifica se LDAP está habilitado
    if (process.env.LDAP_ENABLED !== 'true') {
        console.log('⚠️  LDAP is disabled in .env (LDAP_ENABLED=false)');
        console.log('Set LDAP_ENABLED=true to test LDAP authentication');
        rl.close();
        process.exit(0);
    }

    const client = new Client({
        url: `ldap://${process.env.LDAP_SERVER}:${process.env.LDAP_PORT}`,
        timeout: 5000,
        connectTimeout: 10000
    });

    try {
        // Get credentials from user
        const username = await question('Enter internal number): ');
        const password = await question('Enter password: ');

        if (!username || !password) {
            console.log('❌ Username and password are required');
            rl.close();
            process.exit(1);
        }

        console.log('\n=== Testing LDAP Authentication ===\n');

        const userPrincipalName = `${username}@${process.env.LDAP_DOMAIN}`;
        console.log(`1️⃣  Attempting bind with: ${userPrincipalName}`);

        // Test bind (authentication)
        await client.bind(userPrincipalName, password);
        console.log('✅ Bind successful - Password is correct!\n');

        // Test search for user attributes
        console.log('2️⃣  Searching for user attributes...');
        console.log(`   Base DN: ${process.env.LDAP_BASE_DN}`);
        console.log(`   Filter: (${process.env.LDAP_SEARCH_FILTER || 'sAMAccountName'}=${username})\n`);

        const { searchEntries } = await client.search(process.env.LDAP_BASE_DN, {
            filter: `(${process.env.LDAP_SEARCH_FILTER || 'sAMAccountName'}=${username})`,
            scope: 'sub',
            attributes: ['*'] // Request all attributes
        });

        if (searchEntries.length === 0) {
            console.log('⚠️  No entries found - user exists in AD but search returned no results');
            console.log('\n💡 Possible reasons:');
            console.log('   1. User is in a different OU than the Base DN');
            console.log('   2. Search filter doesn\'t match the user\'s attributes');
            console.log('   3. Insufficient permissions to read user attributes');
            console.log('\n📝 Suggestions:');
            console.log('   - Check if Base DN includes the user\'s OU');
            console.log('   - Try different search filters (userPrincipalName, cn, etc.)');
            console.log('   - Verify LDAP read permissions for the user');
        } else {
            searchEntries.forEach((entry, i) => {
                console.log(`✅ Found entry #${i + 1}:`);
                console.log('   DN:', entry.dn || 'unknown');
                console.log('\n   📋 All attributes and values:');
                Object.keys(entry).forEach(key => {
                    if (key === 'dn') return;
                    const value = entry[key];
                    if (Array.isArray(value)) {
                        console.log(`      ${key}: [${value.join(', ')}]`);
                    } else {
                        console.log(`      ${key}: ${value}`);
                    }
                });
                console.log('\n   🔍 Attribute count:', Object.keys(entry).filter(k => k !== 'dn').length);
                console.log('\n' + '='.repeat(80) + '\n');
            });
            console.log(`✅ Search complete - Found ${searchEntries.length} entry/entries`);
        }

        console.log('\n✅ Test completed successfully!');

    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        console.log('\n💡 This usually means:');
        console.log('   - You are not on the school network (VLAN Pedagógica)');
        console.log('   - Invalid credentials');
        console.log('   - LDAP server is unreachable');
    } finally {
        try {
            await client.unbind();
        } catch {
            // Ignora erros ao fechar a conexão
        }
    }

    rl.close();
    process.exit(0);
}

testLDAP().catch((error) => {
    console.error('Unexpected error:', error);
    rl.close();
    process.exit(1);
});
