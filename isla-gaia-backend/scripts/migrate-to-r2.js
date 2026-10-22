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

const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const fs = require('fs');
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
    if (!fs.existsSync(dirPath)) {
        return arrayOfFiles;
    }
    const files = fs.readdirSync(dirPath);

    files.forEach(file => {
        const fullPath = path.join(dirPath, file);
        if (fs.statSync(fullPath).isDirectory()) {
            arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
        } else {
            // Ignora ficheiros .gitkeep, .DS_Store, etc.
            if (!file.startsWith('.')) {
                arrayOfFiles.push(fullPath);
            }
        }
    });

    return arrayOfFiles;
}

async function migrate() {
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

    console.log(`\n📦 Bucket de Destino: ${process.env.R2_BUCKET_NAME}`);
    console.log(`🌐 URL Pública: ${r2Storage.getPublicUrl('test').replace('/test', '')}`);
    console.log(`📁 Diretório Local: ${UPLOADS_DIR}\n`);

    if (!fs.existsSync(UPLOADS_DIR)) {
        console.log('⚠️  Diretório public/uploads não encontrado localmente. Nada a migrar.');
        return;
    }

    const files = getAllFiles(UPLOADS_DIR);

    if (files.length === 0) {
        console.log('ℹ️  Nenhum ficheiro encontrado em public/uploads para migrar.');
        return;
    }

    console.log(`Encontrados ${files.length} ficheiros locais para processar.\n`);

    let uploadedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;

    for (let i = 0; i < files.length; i++) {
        const filePath = files[i];
        const relativePath = path.relative(path.join(__dirname, '../public'), filePath).replace(/\\/g, '/');
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_MAP[ext] || 'application/octet-stream';

        process.stdout.write(`[${i + 1}/${files.length}] A verificar: ${relativePath}... `);

        try {
            // Verifica se o objeto já existe no R2 para evitar re-uploads desnecessários
            const exists = await r2Storage.objectExists(relativePath);
            if (exists) {
                console.log('⏩ Já existe no R2, a ignorar.');
                skippedCount++;
                continue;
            }

            const fileBuffer = fs.readFileSync(filePath);
            const publicUrl = await r2Storage.uploadBuffer(fileBuffer, relativePath, contentType);

            console.log(`✅ Upload concluído -> ${publicUrl}`);
            uploadedCount++;
        } catch (err) {
            console.log(`❌ Falha: ${err.message}`);
            failedCount++;
        }
    }

    console.log('\n' + '='.repeat(65));
    console.log('📊 RESUMO DA MIGRAÇÃO:');
    console.log(`  - Total de ficheiros locais: ${files.length}`);
    console.log(`  - Ficheiros enviados com sucesso: ${uploadedCount}`);
    console.log(`  - Ficheiros já existentes (ignorados): ${skippedCount}`);
    console.log(`  - Falhas no envio: ${failedCount}`);
    console.log('='.repeat(65) + '\n');
}

migrate().catch(err => {
    console.error('\n❌ Erro inesperado durante a migração:', err);
    process.exit(1);
});
