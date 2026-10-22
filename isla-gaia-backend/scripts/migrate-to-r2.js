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
