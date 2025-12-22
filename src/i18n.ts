import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Translations
const resources = {
  en: {
    translation: {
      "Mission Complete!": "Mission Complete!",
      "Return to Base": "Return to Base",
      "Mission Control": "Mission Control",
      "Manage your learning journey.": "Manage your learning journey.",
      "Magic Deck": "Magic Deck",
      "New Deck": "New Deck",
      "Welcome Back!": "Welcome Back!",
      "Learn": "Learn",
      "Teach": "Teach",
      "Family": "Family",
      "Settings": "Settings",
      "Logout": "Logout",
      "Days": "Days",
      "Create First Mission": "Create First Mission",

      // Magic Deck
      "AI Magic Deck": "AI Magic Deck",
      "Upload Material (Optional)": "Upload Material (Optional)",
      "Click to upload PDF, Image, or Text": "Click to upload PDF, Image, or Text",
      "AI will generate cards from this file": "AI will generate cards from this file",
      "Click to change": "Click to change",
      "What is the topic?": "What is the topic?",
      "Number of Cards": "Number of Cards",
      "Question Language": "Question Language",
      "Answer Language": "Answer Language",
      "Generate Magic Deck": "Generate Magic Deck",
      "Asking AI to dream up cards...": "Asking AI to dream up cards...",
      "Reading file content...": "Reading file content...",

      // Settings
      "AI Integration": "AI Integration",
      "Use Gemini or OpenAI for Magic Deck Generator": "Use Gemini or OpenAI for Magic Deck Generator",
      "App Language / Sprache": "App Language",
      "API Key": "API Key (Google Gemini / OpenAI)",
      "Key Storage Note": "Key is stored locally in your browser. We auto-detect provider.",
      "Save": "Save",
      "Saved": "Saved",

      // Profile
      "Adjust Profile": "Adjust Profile",
      "Mission Codename": "Mission Codename",
      "Save Identity": "Save Identity",

      // Common
      "Cancel": "Cancel",
      "Delete": "Delete",
      "Delete Deck": "Delete Deck",
      "Are you sure delete deck": "Are you sure you want to delete this deck? This action cannot be undone and will remove all associated cards.",
      "Play": "Play",
      "CARDS": "CARDS",

      // Deck Detail & Study
      "Loading...": "Loading...",
      "Back to Dashboard": "Back to Dashboard",
      "Click to edit title": "Click to edit title",
      "Add Card": "Add Card",
      "This deck is empty": "This deck is empty",
      "Add your first cards!": "Add your first cards!",
      "Create Card Now": "Create Card Now",
      "Question": "Question",
      "Answer": "Answer",
      "Image/Audio": "Image/Audio",
      "Delete this card?": "Delete this card?",
      "cards remaining": "cards remaining",
      "Session XP": "Session XP",
      "TAP CARD TO REVEAL ANSWER": "TAP CARD TO REVEAL ANSWER",
      "Next Card": "Next Card",
      "You earned": "You earned",
      "Sparks Remaining": "Sparks Remaining",
      "Expand with AI": "Expand with AI",
      "Cost per card": "Cost per card"
    }
  },
  de: {
    translation: {
      "Mission Complete!": "Mission abgeschlossen!",
      "Return to Base": "Zurück zur Basis",
      "Mission Control": "Kommandozentrale",
      "Manage your learning journey.": "Verwalte deine Lernreise.",
      "Magic Deck": "Magisches Deck",
      "New Deck": "Neues Deck",
      "Welcome Back!": "Willkommen zurück!",
      "Learn": "Lernen",
      "Teach": "Lehren",
      "Family": "Familie",
      "Settings": "Einstellungen",
      "Logout": "Abmelden",
      "Days": "Tage",
      "Create First Mission": "Erste Mission erstellen",

      // Magic Deck
      "AI Magic Deck": "KI Magisches Deck",
      "Upload Material (Optional)": "Material hochladen (Optional)",
      "Click to upload PDF, Image, or Text": "Klick zum Hochladen (PDF, Bild, Text)",
      "AI will generate cards from this file": "KI erstellt Karten aus dieser Datei",
      "Click to change": "Klicken zum Ändern",
      "What is the topic?": "Was ist das Thema?",
      "Number of Cards": "Anzahl der Karten",
      "Question Language": "Fragesprache",
      "Answer Language": "Antwortsprache",
      "Generate Magic Deck": "Magisches Deck erstellen",
      "Asking AI to dream up cards...": "Bitte KI, Karten zu träumen...",
      "Reading file content...": "Lese Dateiinhalt...",

      // Settings
      "AI Integration": "KI Integration",
      "Use Gemini or OpenAI for Magic Deck Generator": "Nutze Gemini oder OpenAI für den Deck-Generator",
      "App Language / Sprache": "App Sprache",
      "API Key": "API Schlüssel (Google Gemini / OpenAI)",
      "Key Storage Note": "Schlüssel wird lokal gespeichert. Anbieter wird automatisch erkannt.",
      "Save": "Speichern",
      "Saved": "Gespeichert",

      // Profile
      "Adjust Profile": "Profil anpassen",
      "Mission Codename": "Mission Codename",
      "Save Identity": "Identität speichern",

      // Common
      "Cancel": "Abbrechen",
      "Delete": "Löschen",
      "Delete Deck": "Deck löschen",
      "Are you sure delete deck": "Bist du sicher, dass du dieses Deck löschen möchtest? Dies kann nicht rückgängig gemacht werden.",
      "Play": "Spielen",
      "CARDS": "KARTEN",

      // Deck Detail & Study
      "Loading...": "Laden...",
      "Back to Dashboard": "Zurück zum Dashboard",
      "Click to edit title": "Klicken zum Bearbeiten",
      "Add Card": "Karte hinzufügen",
      "This deck is empty": "Dieses Deck ist leer",
      "Add your first cards!": "Füge deine ersten Lernkarten hinzu!",
      "Create Card Now": "Jetzt Karte erstellen",
      "Question": "Frage",
      "Answer": "Antwort",
      "Image/Audio": "Bild/Audio",
      "Delete this card?": "Karte löschen?",
      "cards remaining": "Karten übrig",
      "Session XP": "Sitzungs-XP",
      "TAP CARD TO REVEAL ANSWER": "KARTE TIPPEN ZUM UMDREHEN",
      "Next Card": "Nächste Karte",
      "You earned": "Du hast verdient",
      "Sparks Remaining": "Verfügbare Sparks",
      "Expand with AI": "Erweitern mit KI",
      "Cost per card": "Kosten pro Karte"
    }
  },
  fr: {
    translation: {
      "Mission Complete!": "Mission accomplie !",
      "Return to Base": "Retour à la base",
      "Mission Control": "Contrôle de Mission",
      "Manage your learning journey.": "Gérez votre parcours d'apprentissage.",
      "Magic Deck": "Deck Magique",
      "New Deck": "Nouveau Deck",
      "Welcome Back!": "Bon retour !",
      "Learn": "Apprendre",
      "Teach": "Enseigner",
      "Family": "Famille",
      "Settings": "Paramètres",
      "Logout": "Déconnexion",
      "Days": "Jours",
      "Create First Mission": "Créer la première mission",

      // Magic Deck
      "AI Magic Deck": "Deck Magique IA",
      "Upload Material (Optional)": "Télécharger du matériel (Optionnel)",
      "Click to upload PDF, Image, or Text": "Cliquez pour télécharger (PDF, Image, Texte)",
      "AI will generate cards from this file": "L'IA générera des cartes à partir de ce fichier",
      "Click to change": "Cliquez pour changer",
      "What is the topic?": "Quel est le sujet ?",
      "Number of Cards": "Nombre de cartes",
      "Question Language": "Langue de la question",
      "Answer Language": "Langue de la réponse",
      "Generate Magic Deck": "Générer le Deck Magique",
      "Asking AI to dream up cards...": "L'IA rêve de nouvelles cartes...",
      "Reading file content...": "Lecture du fichier...",

      // Settings
      "AI Integration": "Intégration IA",
      "Use Gemini or OpenAI for Magic Deck Generator": "Utilisez Gemini ou OpenAI pour le générateur",
      "App Language / Sprache": "Langue de l'application",
      "API Key": "Clé API (Google Gemini / OpenAI)",
      "Key Storage Note": "La clé est stockée localement. Le fournisseur est détecté automatiquement.",
      "Save": "Enregistrer",
      "Saved": "Enregistré",

      // Common
      "Cancel": "Annuler",
      "Delete": "Supprimer",
      "Delete Deck": "Supprimer le deck",
      "Are you sure delete deck": "Êtes-vous sûr de vouloir supprimer ce deck ? Cette action est irréversible.",
      "Play": "Jouer",
      "CARDS": "CARTES",

      // Deck Detail & Study
      "Loading...": "Chargement...",
      "Back to Dashboard": "Retour au tableau de bord",
      "Click to edit title": "Cliquez pour modifier le titre",
      "Add Card": "Ajouter une carte",
      "This deck is empty": "Ce deck est vide",
      "Add your first cards!": "Ajoutez vos premières cartes !",
      "Create Card Now": "Créer une carte maintenant",
      "Question": "Question",
      "Answer": "Réponse",
      "Image/Audio": "Image/Audio",
      "Delete this card?": "Supprimer cette carte ?",
      "cards remaining": "cartes restantes",
      "Session XP": "XP de session",
      "TAP CARD TO REVEAL ANSWER": "APPUYEZ POUR RÉVÉLER",
      "Next Card": "Carte suivante",
      "You earned": "Vous avez gagné",
      "Sparks Remaining": "Sparks Restants",
      "Expand with AI": "Étendre avec IA",
      "Cost per card": "Coût par carte"
    }
  },
  pl: {
    translation: {
      "Mission Complete!": "Misja zakończona!",
      "Return to Base": "Powrót do bazy",
      "Mission Control": "Centrum Sterowania",
      "Manage your learning journey.": "Zarządzaj swoją nauką.",
      "Magic Deck": "Magiczna Talia",
      "New Deck": "Nowa Talia",
      "Welcome Back!": "Witaj z powrotem!",
      "Learn": "Ucz się",
      "Teach": "Nauczaj",
      "Family": "Rodzina",
      "Settings": "Ustawienia",
      "Logout": "Wyloguj",
      "Days": "Dni",
      "Create First Mission": "Utwórz pierwszą misję",

      // Magic Deck
      "AI Magic Deck": "Magiczna Talia AI",
      "Upload Material (Optional)": "Prześlij materiały (Opcjonalne)",
      "Click to upload PDF, Image, or Text": "Kliknij, aby przesłać (PDF, obraz, tekst)",
      "AI will generate cards from this file": "AI wygeneruje karty z tego pliku",
      "Click to change": "Kliknij, aby zmienić",
      "What is the topic?": "Jaki jest temat?",
      "Number of Cards": "Liczba kart",
      "Question Language": "Język pytań",
      "Answer Language": "Język odpowiedzi",
      "Generate Magic Deck": "Generuj Magiczną Talię",
      "Asking AI to dream up cards...": "AI marzy o nowych kartach...",
      "Reading file content...": "Czytanie zawartości pliku...",

      // Settings
      "AI Integration": "Integracja AI",
      "Use Gemini or OpenAI for Magic Deck Generator": "Użyj Gemini lub OpenAI do generatora talii",
      "App Language / Sprache": "Język aplikacji",
      "API Key": "Klucz API (Google Gemini / OpenAI)",
      "Key Storage Note": "Klucz jest przechowywany lokalnie. Dostawca jest wykrywany automatycznie.",
      "Save": "Zapisz",
      "Saved": "Zapisano",

      // Common
      "Cancel": "Anuluj",
      "Delete": "Usuń",
      "Delete Deck": "Usuń talię",
      "Are you sure delete deck": "Czy na pewno chcesz usunąć tę talię? Tej operacji nie można cofnąć.",
      "Play": "Graj",
      "CARDS": "KARTY",

      // Deck Detail & Study
      "Loading...": "Ładowanie...",
      "Back to Dashboard": "Powrót do kokpitu",
      "Click to edit title": "Kliknij, aby edytować tytuł",
      "Add Card": "Dodaj kartę",
      "This deck is empty": "Ta talia jest pusta",
      "Add your first cards!": "Dodaj swoje pierwsze karty!",
      "Create Card Now": "Utwórz kartę teraz",
      "Question": "Pytanie",
      "Answer": "Odpowiedź",
      "Image/Audio": "Obraz/Audio",
      "Delete this card?": "Usunąć tę kartę?",
      "cards remaining": "pozostało kart",
      "Session XP": "XP Sesji",
      "TAP CARD TO REVEAL ANSWER": "DOTKNIJ ABY ODKRYĆ",
      "Next Card": "Następna karta",
      "You earned": "Zdobyłeś",
      "Sparks Remaining": "Pozostałe Sparks",
      "Expand with AI": "Rozszerz z AI",
      "Cost per card": "Koszt za kartę"
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: "en",
    fallbackLng: "en",
    interpolation: {
      escapeValue: false // React already escapes values
    }
  });

export default i18n;
