/**
 * Cleanup Unused Translations Script
 *
 * This script removes unused translation keys from the JSON files
 * based on the audit report generated earlier.
 *
 * IMPORTANT: This script will modify your translation files.
 * Make sure you have a backup or are using version control.
 */

const fs = require('fs');
const path = require('path');

const CONFIG = {
  localesDir: './isla-gaia-frontend/src/locales',
  auditReportPath: './translation-audit-report.json',
  languages: ['pt', 'en', 'fr'],
  createBackup: true,
};

function loadAuditReport() {
  console.log('📖 Loading audit report...\n');

  if (!fs.existsSync(CONFIG.auditReportPath)) {
    console.error(`❌ Audit report not found at ${CONFIG.auditReportPath}`);
    console.error('Please run audit-translations.js first!');
    process.exit(1);
  }

  const report = JSON.parse(fs.readFileSync(CONFIG.auditReportPath, 'utf-8'));
  console.log(`✅ Found ${report.unusedKeys.length} unused keys to remove\n`);

  return report;
}

function createBackups() {
  if (!CONFIG.createBackup) return;

  console.log('💾 Creating backups...\n');

  const backupDir = path.join(CONFIG.localesDir, 'backup');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  CONFIG.languages.forEach(lang => {
    const sourcePath = path.join(CONFIG.localesDir, `${lang}.json`);
    const backupPath = path.join(backupDir, `${lang}.json.backup`);

    if (fs.existsSync(sourcePath)) {
      fs.copyFileSync(sourcePath, backupPath);
      console.log(`✅ Backed up ${lang}.json`);
    }
  });

  console.log('');
}

function removeUnusedKeys(unusedKeys) {
  console.log('🧹 Cleaning up unused translations...\n');

  const stats = {
    total: 0,
    removed: 0,
    kept: 0,
  };

  CONFIG.languages.forEach(lang => {
    const filePath = path.join(CONFIG.localesDir, `${lang}.json`);

    if (!fs.existsSync(filePath)) {
      console.warn(`⚠️  ${lang}.json not found, skipping...`);
      return;
    }

    // Load current translations
    const translations = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const originalCount = Object.keys(translations).length;

    // Filter out unused keys
    const cleanedTranslations = {};
    let removedCount = 0;

    Object.keys(translations).forEach(key => {
      if (unusedKeys.includes(key)) {
        removedCount++;
        stats.removed++;
      } else {
        cleanedTranslations[key] = translations[key];
        stats.kept++;
      }
    });

    stats.total += originalCount;

    // Save cleaned translations
    fs.writeFileSync(filePath, JSON.stringify(cleanedTranslations, null, 2), 'utf-8');

    console.log(`✅ ${lang.toUpperCase()}: ${originalCount} → ${Object.keys(cleanedTranslations).length} keys (removed ${removedCount})`);
  });

  console.log('');
  return stats;
}

function generateReport(stats, unusedKeys) {
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('           TRANSLATION CLEANUP SUMMARY');
  console.log('═══════════════════════════════════════════════════════════════\n');

  console.log('📊 STATISTICS');
  console.log('─────────────────────────────────────────────────────────────');
  console.log(`Total keys before:         ${stats.total / CONFIG.languages.length}`);
  console.log(`Total keys after:          ${stats.kept / CONFIG.languages.length}`);
  console.log(`Keys removed per language: ${stats.removed / CONFIG.languages.length}`);
  console.log(`Reduction:                 ${((stats.removed / stats.total) * 100).toFixed(1)}%\n`);

  console.log('🗑️  REMOVED KEYS');
  console.log('─────────────────────────────────────────────────────────────');

  // Group by category
  const grouped = {};
  unusedKeys.forEach(key => {
    const prefix = key.split('.')[0];
    if (!grouped[prefix]) grouped[prefix] = [];
    grouped[prefix].push(key);
  });

  Object.keys(grouped).sort().forEach(prefix => {
    console.log(`  [${prefix}] (${grouped[prefix].length} keys)`);
  });

  console.log('\n💡 NOTE: If any of these keys are actually needed, you can restore them');
  console.log('   from the backup files in isla-gaia-frontend/src/locales/backup/\n');
}

function verifyIntegrity() {
  console.log('🔍 Verifying integrity...\n');

  let isValid = true;

  CONFIG.languages.forEach(lang => {
    const filePath = path.join(CONFIG.localesDir, `${lang}.json`);

    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const translations = JSON.parse(content);

      console.log(`✅ ${lang.toUpperCase()}: Valid JSON with ${Object.keys(translations).length} keys`);
    } catch (error) {
      console.error(`❌ ${lang.toUpperCase()}: Invalid JSON - ${error.message}`);
      isValid = false;
    }
  });

  console.log('');
  return isValid;
}

function main() {
  console.log('\n🚀 Starting Translation Cleanup...\n');
  console.log('⚠️  WARNING: This will modify your translation files!');
  console.log('   Backups will be created in isla-gaia-frontend/src/locales/backup/\n');

  try {
    // Load audit report
    const report = loadAuditReport();

    // Validate
    if (report.unusedKeys.length === 0) {
      console.log('✅ No unused keys found! Your translations are already optimized.\n');
      return;
    }

    // Create backups
    createBackups();

    // Remove unused keys
    const stats = removeUnusedKeys(report.unusedKeys);

    // Verify integrity
    const isValid = verifyIntegrity();

    if (!isValid) {
      console.error('❌ Integrity check failed! Please restore from backup and investigate.');
      process.exit(1);
    }

    // Generate summary
    generateReport(stats, report.unusedKeys);

    console.log('═══════════════════════════════════════════════════════════════');
    console.log('✅ Translation cleanup completed successfully!');
    console.log('═══════════════════════════════════════════════════════════════\n');

    console.log('📝 NEXT STEPS:');
    console.log('1. Test your application to ensure all translations work correctly');
    console.log('2. Run npm run dev to verify compilation');
    console.log('3. If everything works, you can delete the backup files');
    console.log('4. Commit the cleaned translation files to version control\n');

  } catch (error) {
    console.error('❌ Error during cleanup:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

main();
