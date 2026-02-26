/**
 * check-user.js
 *
 * Procura um utilizador no LDAP pelo número interno usando a conta de serviço.
 * Mostra todos os atributos devolvidos pelo Active Directory.
 *
 * Uso:
 *   node check-user.js a22307370
 *   node check-user.js p12345678
 */

require('dotenv').config();
const ldapService = require('./services/ldapService');

const identifier = process.argv[2];

if (!identifier) {
    console.error('❌  Indica um número interno como argumento.');
    console.error('    Exemplo: node check-user.js a22307370');
    process.exit(1);
}

async function checkUser() {
    if (process.env.LDAP_ENABLED !== 'true') {
        console.error('❌  LDAP desabilitado (LDAP_ENABLED != true no .env)');
        process.exit(1);
    }

    console.log(`\n${'='.repeat(60)}`);
    console.log(`  LDAP lookup: ${identifier}`);
    console.log(`${'='.repeat(60)}\n`);

    const ldapUser = await ldapService.getUserByServiceAccount(identifier);

    if (!ldapUser) {
        console.log('⚠️   Utilizador não encontrado no LDAP.');
        console.log('     Verifica se o número está correto e se a conta de serviço tem acesso.\n');
        process.exit(0);
    }

    console.log('✅  Encontrado!\n');
    console.log(`   ${'username'.padEnd(20)}: ${ldapUser.username}`);
    console.log(`   ${'email'.padEnd(20)}: ${ldapUser.email}`);
    console.log(`   ${'displayName'.padEnd(20)}: ${ldapUser.displayName}`);
    console.log(`   ${'firstName'.padEnd(20)}: ${ldapUser.firstName}`);
    console.log(`   ${'lastName'.padEnd(20)}: ${ldapUser.lastName}`);
    console.log(`   ${'telephoneNumber'.padEnd(20)}: ${ldapUser.telephoneNumber || '(null)'}`);

    if (Array.isArray(ldapUser.groups) && ldapUser.groups.length > 0) {
        console.log(`   ${'groups'.padEnd(20)}:`);
        ldapUser.groups.forEach(g => console.log(`      - ${g}`));
    } else {
        console.log(`   ${'groups'.padEnd(20)}: (nenhum)`);
    }

    console.log(`\n${'='.repeat(60)}\n`);
    process.exit(0);
}

checkUser().catch(err => {
    console.error('❌  Erro inesperado:', err.message);
    process.exit(1);
});
