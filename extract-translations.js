/**
 * Extract Translations Script
 *
 * This script extracts translations from LanguageContext.tsx
 * and creates separate JSON files for each language
 */

const fs = require('fs');
const path = require('path');

const CONFIG = {
  languageContextPath: './isla-gaia-frontend/src/contexts/LanguageContext.tsx',
  outputDir: './isla-gaia-frontend/src/locales',
  languages: ['pt', 'en', 'fr']
};

function extractTranslations() {
  console.log('📖 Reading LanguageContext.tsx...\n');

  const content = fs.readFileSync(CONFIG.languageContextPath, 'utf-8');

  // Extract the translations object
  const translationsMatch = content.match(/const translations[^=]*=\s*({[\s\S]*?^};)/m);

  if (!translationsMatch) {
    console.error('❌ Could not find translations object');
    process.exit(1);
  }

  // Use eval to parse the object (safe since we control the source)
  // But we'll do it more carefully by extracting each language section

  const translations = {};

  CONFIG.languages.forEach(lang => {
    console.log(`Extracting ${lang.toUpperCase()} translations...`);

    // Find the language section
    const langRegex = new RegExp(`${lang}:\\s*{([\\s\\S]*?)^  }`, 'm');
    const langMatch = content.match(langRegex);

    if (!langMatch) {
      console.error(`❌ Could not find ${lang} translations`);
      return;
    }

    // Parse the translations for this language
    translations[lang] = {};
    const lines = langMatch[1].split('\n');

    for (const line of lines) {
      // Match pattern: 'key': 'value',
      const match = line.match(/^\s*['"]([^'"]+)['"]:\s*['"](.*)['"],?\s*$/);
      if (match) {
        const [, key, value] = match;
        // Unescape the value
        const unescapedValue = value
          .replace(/\\'/g, "'")
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, '\\');
        translations[lang][key] = unescapedValue;
      }
    }

    console.log(`  ✅ Extracted ${Object.keys(translations[lang]).length} keys`);
  });

  return translations;
}

function saveTranslations(translations) {
  console.log('\n💾 Saving translation files...\n');

  // Ensure output directory exists
  if (!fs.existsSync(CONFIG.outputDir)) {
    fs.mkdirSync(CONFIG.outputDir, { recursive: true });
  }

  CONFIG.languages.forEach(lang => {
    const filePath = path.join(CONFIG.outputDir, `${lang}.json`);
    const jsonContent = JSON.stringify(translations[lang], null, 2);

    fs.writeFileSync(filePath, jsonContent, 'utf-8');
    console.log(`✅ Created ${filePath}`);
    console.log(`   ${Object.keys(translations[lang]).length} translation keys`);
  });
}

function createIndexFile() {
  console.log('\n📝 Creating index file...\n');

  const indexContent = `// Auto-generated translation index
// Import all language files

import pt from './pt.json';
import en from './en.json';
import fr from './fr.json';

export const translations = {
  pt,
  en,
  fr
};

export type Language = 'pt' | 'en' | 'fr';

export default translations;
`;

  const indexPath = path.join(CONFIG.outputDir, 'index.ts');
  fs.writeFileSync(indexPath, indexContent, 'utf-8');
  console.log(`✅ Created ${indexPath}`);
}

function main() {
  console.log('\n🚀 Starting Translation Extraction...\n');

  try {
    const translations = extractTranslations();
    saveTranslations(translations);
    createIndexFile();

    console.log('\n═══════════════════════════════════════════════════════════════');
    console.log('✅ Translation extraction completed successfully!');
    console.log('═══════════════════════════════════════════════════════════════\n');
    console.log('Next steps:');
    console.log('1. Update LanguageContext.tsx to import from ./locales');
    console.log('2. Test the application');
    console.log('3. Remove old hardcoded translations\n');

  } catch (error) {
    console.error('❌ Error during extraction:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

main();
