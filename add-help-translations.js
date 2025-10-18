const fs = require('fs');
const path = require('path');

const localesDir = './isla-gaia-frontend/src/locales';

// New translations to add
const newTranslations = {
  pt: {
    "help.subtitle": "Aprenda a tirar o máximo partido da Biblioteca Digital",
    "help.step1Description": "Use palavras-chave, autores ou títulos para encontrar o que procura rapidamente",
    "help.step2Description": "Filtre por área, tipo de recurso, idioma e disponibilidade para resultados mais precisos",
    "help.step3Description": "Explore coleções organizadas por Gestão, Tecnologia, Turismo e Comunicação",
    "help.step4Description": "Aceda a recursos digitais especializados e bases de dados académicas",
    "help.step5Description": "Crie uma conta para gerir empréstimos, reservas e favoritos",
    "help.faqTitle": "Perguntas Frequentes",
    "help.faq1Question": "Como posso emprestar um livro?",
    "help.faq1Answer": "Após fazer login, pesquise o livro desejado e clique em 'Emprestar'. O livro ficará disponível no seu perfil.",
    "help.faq2Question": "Quantos livros posso emprestar simultaneamente?",
    "help.faq2Answer": "Estudantes podem emprestar até 3 livros, docentes até 5 livros e investigadores até 10 livros.",
    "help.faq3Question": "Qual é o prazo de empréstimo?",
    "help.faq3Answer": "O prazo padrão é de 15 dias para estudantes e 30 dias para docentes e investigadores. Pode renovar online antes do prazo.",
    "help.faq4Question": "Como acedo aos recursos digitais?",
    "help.faq4Answer": "Recursos marcados como 'Só Digital' podem ser descarregados diretamente após login. Clique no botão 'Descarregar' no detalhe do recurso.",
    "help.faq5Question": "Esqueci-me da minha palavra-passe, o que faço?",
    "help.faq5Answer": "Clique em 'Esqueceu a palavra-passe?' na página de login. Receberá um email com instruções para criar uma nova palavra-passe."
  },
  en: {
    "help.subtitle": "Learn how to get the most out of the Digital Library",
    "help.step1Description": "Use keywords, authors, or titles to quickly find what you're looking for",
    "help.step2Description": "Filter by area, resource type, language, and availability for more precise results",
    "help.step3Description": "Explore collections organized by Management, Technology, Tourism, and Communication",
    "help.step4Description": "Access specialized digital resources and academic databases",
    "help.step5Description": "Create an account to manage loans, reservations, and favorites",
    "help.faqTitle": "Frequently Asked Questions",
    "help.faq1Question": "How can I borrow a book?",
    "help.faq1Answer": "After logging in, search for the desired book and click 'Borrow'. The book will be available in your profile.",
    "help.faq2Question": "How many books can I borrow simultaneously?",
    "help.faq2Answer": "Students can borrow up to 3 books, teachers up to 5 books, and researchers up to 10 books.",
    "help.faq3Question": "What is the loan period?",
    "help.faq3Answer": "The standard period is 15 days for students and 30 days for teachers and researchers. You can renew online before the deadline.",
    "help.faq4Question": "How do I access digital resources?",
    "help.faq4Answer": "Resources marked as 'Digital Only' can be downloaded directly after login. Click the 'Download' button in the resource details.",
    "help.faq5Question": "I forgot my password, what do I do?",
    "help.faq5Answer": "Click 'Forgot password?' on the login page. You will receive an email with instructions to create a new password."
  },
  fr: {
    "help.subtitle": "Apprenez à tirer le meilleur parti de la Bibliothèque Numérique",
    "help.step1Description": "Utilisez des mots-clés, des auteurs ou des titres pour trouver rapidement ce que vous cherchez",
    "help.step2Description": "Filtrez par domaine, type de ressource, langue et disponibilité pour des résultats plus précis",
    "help.step3Description": "Explorez les collections organisées par Gestion, Technologie, Tourisme et Communication",
    "help.step4Description": "Accédez à des ressources numériques spécialisées et des bases de données académiques",
    "help.step5Description": "Créez un compte pour gérer les emprunts, les réservations et les favoris",
    "help.faqTitle": "Questions Fréquemment Posées",
    "help.faq1Question": "Comment puis-je emprunter un livre?",
    "help.faq1Answer": "Après vous être connecté, recherchez le livre souhaité et cliquez sur 'Emprunter'. Le livre sera disponible dans votre profil.",
    "help.faq2Question": "Combien de livres puis-je emprunter simultanément?",
    "help.faq2Answer": "Les étudiants peuvent emprunter jusqu'à 3 livres, les enseignants jusqu'à 5 livres et les chercheurs jusqu'à 10 livres.",
    "help.faq3Question": "Quelle est la période d'emprunt?",
    "help.faq3Answer": "La période standard est de 15 jours pour les étudiants et de 30 jours pour les enseignants et les chercheurs. Vous pouvez renouveler en ligne avant la date limite.",
    "help.faq4Question": "Comment accéder aux ressources numériques?",
    "help.faq4Answer": "Les ressources marquées comme 'Numérique uniquement' peuvent être téléchargées directement après connexion. Cliquez sur le bouton 'Télécharger' dans les détails de la ressource.",
    "help.faq5Question": "J'ai oublié mon mot de passe, que dois-je faire?",
    "help.faq5Answer": "Cliquez sur 'Mot de passe oublié?' sur la page de connexion. Vous recevrez un email avec des instructions pour créer un nouveau mot de passe."
  }
};

function addTranslations() {
  console.log('🌍 Adding new help page translations...\n');

  ['pt', 'en', 'fr'].forEach(lang => {
    const filePath = path.join(localesDir, `${lang}.json`);

    // Read existing translations
    const existing = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

    // Merge new translations
    const updated = { ...existing, ...newTranslations[lang] };

    // Sort keys alphabetically for better organization
    const sorted = Object.keys(updated).sort().reduce((obj, key) => {
      obj[key] = updated[key];
      return obj;
    }, {});

    // Write back
    fs.writeFileSync(filePath, JSON.stringify(sorted, null, 2), 'utf-8');

    console.log(`✅ ${lang.toUpperCase()}: Added ${Object.keys(newTranslations[lang]).length} new keys`);
  });

  console.log('\n✅ All translations added successfully!\n');
}

addTranslations();
