/**
 * Script de Migração: Envio de Imagens Existentes para Cloudflare R2
 *
 * Este script percorre recursivamente a pasta public/uploads (capas de livros e perfis)
 * e envia cada ficheiro para o bucket R2 configurado via variáveis de ambiente.
 *
 * Execução:
 *   node scripts/migrate-to-r2.js
 * ou via npm:
 *   npm run migrate:r2
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const r2Storage = require('../services/r2Storage');

const UPLOADS_DIR = path.join(__dirname, '../public/uploads');

const MIME_MAP = {
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.pdf': 'application/pdf'
};

function getAllFiles(dirPath, arrayOfFiles = []) {
    if (!fs.existsSync(dirPath)) return arrayOfFiles;

    const files = fs.readdirSync(dirPath);

    files.forEach(file => {
        const fullPath = path.join(dirPath, file);
        if (fs.statSync(fullPath).isDirectory()) {
            getAllFiles(fullPath, arrayOfFiles);
        } else {
            arrayOfFiles.push(fullPath);
        }
    });

    return arrayOfFiles;
}

async function runMigration() {
    console.log('='.repeat(65));
    console.log('🚀 INICIANDO MIGRAÇÃO DE IMAGENS PARA CLOUDFLARE R2');
    console.log('='.repeat(65));

    if (!r2Storage.isR2Configured()) {
        console.error('\n❌ ERRO: Configuração do Cloudflare R2 incompleta no .env!');
        console.error('Por favor, certifique-se de configurar as seguintes variáveis no .env:');
        console.error('  - R2_ACCOUNT_ID');
        console.error('  - R2_ACCESS_KEY_ID');
        console.error('  - R2_SECRET_ACCESS_KEY');
        console.error('  - R2_BUCKET_NAME');
        console.error('  - R2_PUBLIC_URL (ex: https://pub-xxx.r2.dev ou https://media.dominio.com)\n');
        process.exit(1);
    }

    console.log(`\n📦 Bucket alvo: ${process.env.R2_BUCKET_NAME}`);
    console.log(`🌐 Public URL configurada: ${process.env.R2_PUBLIC_URL || '(Não configurada, gerando paths relativos)'}`);
    console.log(`📁 Diretório local de uploads: ${UPLOADS_DIR}\n`);

    if (!fs.existsSync(UPLOADS_DIR)) {
        console.log('⚠️ Diretório public/uploads não encontrado. Nada a migrar.');
        return;
    }

    const files = getAllFiles(UPLOADS_DIR);
    console.log(`🔍 Total de ficheiros encontrados para migrar: ${files.length}\n`);

    let uploadedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    let totalBytes = 0;

    for (let i = 0; i < files.length; i++) {
        const fullPath = files[i];
        // Calcular relative key a partir de public/
        // Ex: C:/.../public/uploads/books/5/5-1.webp -> uploads/books/5/5-1.webp
        const relativeToPublic = path.relative(path.join(__dirname, '../public'), fullPath);
        const storageKey = relativeToPublic.replace(/\\/g, '/');

        const ext = path.extname(fullPath).toLowerCase();
        const contentType = MIME_MAP[ext] || 'application/octet-stream';
        const fileStat = fs.statSync(fullPath);
        const sizeKb = (fileStat.size / 1024).toFixed(1);

        try {
            const buffer = fs.readFileSync(fullPath);
            await r2Storage.uploadBuffer({
                key: storageKey,
                buffer,
                contentType,
                cacheControl: 'public, max-age=31536000, immutable'
            });

            uploadedCount++;
            totalBytes += fileStat.size;
            console.log(`  [${i + 1}/${files.length}] ✅ Enviado: ${storageKey} (${sizeKb} KB)`);
        } catch (err) {
            failedCount++;
            console.error(`  [${i + 1}/${files.length}] ❌ Erro ao enviar ${storageKey}:`, err.message);
        }
    }

    console.log('\n' + '='.repeat(65));
    console.log('📊 RESUMO DA MIGRAÇÃO:');
    console.log(`  - Ficheiros enviados com sucesso: ${uploadedCount}`);
    console.log(`  - Falhas: ${failedCount}`);
    console.log(`  - Volume total transferido: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`);
    if (process.env.R2_PUBLIC_URL) {
        console.log(`  - Exemplo de URL pública: ${process.env.R2_PUBLIC_URL.replace(/\/$/, '')}/uploads/books/...`);
    }
    console.log('='.repeat(65) + '\n');
}

runMigration().catch(err => {
    console.error('Erro fatal na migração:', err);
    process.exit(1);
});
