/**
 * Translation Keys Audit Script
 *
 * This script analyzes the codebase to find:
 * 1. All translation keys defined in LanguageContext.tsx
 * 2. All translation keys actually used in the codebase
 * 3. Unused translation keys
 * 4. Missing translation keys (used but not defined)
 *
 * Run with: node audit-translations.js
 */

const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
  languageContextPath: './isla-gaia-frontend/src/contexts/LanguageContext.tsx',
  srcPath: './isla-gaia-frontend/src',
  excludeDirs: ['node_modules', '.git', 'dist', 'build'],
  fileExtensions: ['.tsx', '.ts', '.jsx', '.js'],
};

// Store results
const results = {
  definedKeys: new Set(),
  usedKeys: new Set(),
  unusedKeys: [],
  missingKeys: [],
  fileUsage: {},
};

/**
 * Extract all defined translation keys from LanguageContext.tsx
 */
function extractDefinedKeys(filePath) {
  console.log('📖 Reading LanguageContext.tsx...\n');

  const content = fs.readFileSync(filePath, 'utf-8');

  // Match translation keys like 'header.title': 'value'
  const keyPattern = /['"]([a-zA-Z0-9._-]+)['"]\s*:/g;

  let match;
  const keysPerLanguage = { pt: new Set(), en: new Set(), fr: new Set() };
  let currentLang = null;

  // Detect which language section we're in
  const lines = content.split('\n');

  for (const line of lines) {
    if (line.includes('pt: {')) currentLang = 'pt';
    else if (line.includes('en: {')) currentLang = 'en';
    else if (line.includes('fr: {')) currentLang = 'fr';

    // Extract keys from current line
    const keyMatch = line.match(/['"]([a-zA-Z0-9._-]+)['"]\s*:/);
    if (keyMatch && currentLang && !line.includes(': {')) {
      const key = keyMatch[1];
      if (!['pt', 'en', 'fr'].includes(key)) {
        keysPerLanguage[currentLang].add(key);
        results.definedKeys.add(key);
      }
    }
  }

  console.log(`✅ Found ${results.definedKeys.size} unique translation keys defined`);
  console.log(`   PT: ${keysPerLanguage.pt.size} keys`);
  console.log(`   EN: ${keysPerLanguage.en.size} keys`);
  console.log(`   FR: ${keysPerLanguage.fr.size} keys\n`);

  return keysPerLanguage;
}

/**
 * Recursively scan directory for files
 */
function scanDirectory(dir, fileList = []) {
  const files = fs.readdirSync(dir);

  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      if (!CONFIG.excludeDirs.includes(file)) {
        scanDirectory(filePath, fileList);
      }
    } else {
      const ext = path.extname(file);
      if (CONFIG.fileExtensions.includes(ext)) {
        fileList.push(filePath);
      }
    }
  });

  return fileList;
}

/**
 * Extract translation keys used in a file
 */
function extractUsedKeys(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const usedKeys = [];

  // Pattern to match t('key') or t("key")
  const patterns = [
    /t\(['"]([a-zA-Z0-9._-]+)['"]\)/g,
    /t\(`([a-zA-Z0-9._-]+)`\)/g,
  ];

  patterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(content)) !== null) {
      usedKeys.push(match[1]);
    }
  });

  return usedKeys;
}

/**
 * Scan all source files for translation usage
 */
function scanSourceFiles() {
  console.log('🔍 Scanning source files for translation usage...\n');

  const files = scanDirectory(CONFIG.srcPath);
  let totalFiles = 0;
  let filesWithTranslations = 0;

  files.forEach(filePath => {
    const usedKeys = extractUsedKeys(filePath);

    if (usedKeys.length > 0) {
      filesWithTranslations++;
      const relativePath = path.relative(process.cwd(), filePath);
      results.fileUsage[relativePath] = usedKeys;

      usedKeys.forEach(key => results.usedKeys.add(key));
    }

    totalFiles++;
  });

  console.log(`✅ Scanned ${totalFiles} files`);
  console.log(`   ${filesWithTranslations} files use translations`);
  console.log(`   ${results.usedKeys.size} unique translation keys used\n`);
}

/**
 * Compare defined vs used keys
 */
function compareKeys() {
  console.log('📊 Analyzing results...\n');

  // Find unused keys
  results.definedKeys.forEach(key => {
    if (!results.usedKeys.has(key)) {
      results.unusedKeys.push(key);
    }
  });

  // Find missing keys
  results.usedKeys.forEach(key => {
    if (!results.definedKeys.has(key)) {
      results.missingKeys.push(key);
    }
  });

  results.unusedKeys.sort();
  results.missingKeys.sort();
}

/**
 * Generate detailed report
 */
function generateReport() {
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('                    TRANSLATION AUDIT REPORT                    ');
  console.log('═══════════════════════════════════════════════════════════════\n');

  // Summary
  console.log('📈 SUMMARY');
  console.log('─────────────────────────────────────────────────────────────');
  console.log(`Total keys defined:        ${results.definedKeys.size}`);
  console.log(`Total keys used:           ${results.usedKeys.size}`);
  console.log(`Unused keys:               ${results.unusedKeys.length} (${((results.unusedKeys.length / results.definedKeys.size) * 100).toFixed(1)}%)`);
  console.log(`Missing keys:              ${results.missingKeys.length}`);
  console.log(`Files with translations:   ${Object.keys(results.fileUsage).length}\n`);

  // Unused keys
  if (results.unusedKeys.length > 0) {
    console.log('🗑️  UNUSED TRANSLATION KEYS');
    console.log('─────────────────────────────────────────────────────────────');
    console.log(`Found ${results.unusedKeys.length} keys that are defined but never used:\n`);

    // Group by prefix
    const grouped = {};
    results.unusedKeys.forEach(key => {
      const prefix = key.split('.')[0];
      if (!grouped[prefix]) grouped[prefix] = [];
      grouped[prefix].push(key);
    });

    Object.keys(grouped).sort().forEach(prefix => {
      console.log(`  [${prefix}] (${grouped[prefix].length} keys)`);
      grouped[prefix].forEach(key => {
        console.log(`    - ${key}`);
      });
      console.log('');
    });
  } else {
    console.log('✅ No unused keys found!\n');
  }

  // Missing keys
  if (results.missingKeys.length > 0) {
    console.log('⚠️  MISSING TRANSLATION KEYS');
    console.log('─────────────────────────────────────────────────────────────');
    console.log(`Found ${results.missingKeys.length} keys used in code but not defined:\n`);
    results.missingKeys.forEach(key => {
      console.log(`  - ${key}`);
    });
    console.log('');
  } else {
    console.log('✅ No missing keys!\n');
  }

  // Files with most translations
  console.log('📁 TOP FILES BY TRANSLATION USAGE');
  console.log('─────────────────────────────────────────────────────────────');
  const sortedFiles = Object.entries(results.fileUsage)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 10);

  sortedFiles.forEach(([file, keys], index) => {
    console.log(`  ${index + 1}. ${file}`);
    console.log(`     ${keys.length} translation keys used`);
  });
  console.log('');

  // Save detailed report to file
  saveDetailedReport();
}

/**
 * Save detailed JSON report
 */
function saveDetailedReport() {
  const report = {
    summary: {
      totalDefined: results.definedKeys.size,
      totalUsed: results.usedKeys.size,
      totalUnused: results.unusedKeys.length,
      totalMissing: results.missingKeys.length,
      unusedPercentage: ((results.unusedKeys.length / results.definedKeys.size) * 100).toFixed(2) + '%',
    },
    unusedKeys: results.unusedKeys,
    missingKeys: results.missingKeys,
    usedKeys: Array.from(results.usedKeys).sort(),
    fileUsage: results.fileUsage,
  };

  const reportPath = './translation-audit-report.json';
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  console.log('💾 DETAILED REPORT SAVED');
  console.log('─────────────────────────────────────────────────────────────');
  console.log(`Full report saved to: ${reportPath}\n`);
}

/**
 * Main execution
 */
function main() {
  console.log('\n🚀 Starting Translation Audit...\n');

  try {
    // Check if files exist
    if (!fs.existsSync(CONFIG.languageContextPath)) {
      console.error(`❌ Error: LanguageContext.tsx not found at ${CONFIG.languageContextPath}`);
      process.exit(1);
    }

    if (!fs.existsSync(CONFIG.srcPath)) {
      console.error(`❌ Error: Source directory not found at ${CONFIG.srcPath}`);
      process.exit(1);
    }

    // Step 1: Extract defined keys
    const keysPerLanguage = extractDefinedKeys(CONFIG.languageContextPath);

    // Step 2: Scan source files
    scanSourceFiles();

    // Step 3: Compare and analyze
    compareKeys();

    // Step 4: Generate report
    generateReport();

    console.log('═══════════════════════════════════════════════════════════════');
    console.log('✅ Audit completed successfully!');
    console.log('═══════════════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ Error during audit:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run the audit
main();
