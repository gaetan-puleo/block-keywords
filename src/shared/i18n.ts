type UiLanguage = 'fr' | 'en'

const getUiLanguage = (): UiLanguage => {
  const lang = (navigator.language || '').toLowerCase()
  return lang.startsWith('fr') ? 'fr' : 'en'
}

export const getUiStrings = () => {
  const language = getUiLanguage()
  if (language === 'fr') {
    return {
      popup: {
        title: "Bloqueur d'actu",
        subtitle: 'Ajout rapide de mot-cle',
        blockingEnabled: 'Blocage actif',
        blockingStyle: 'Style de blocage',
        hide: 'Masquer',
        blur: 'Flouter',
        emoji: 'Bloc emoji',
        keywordLabel: 'Mot-cle ou expression',
        keywordPlaceholder: 'ex. actualite chaude',
        add: 'Ajouter',
        openSettings: 'Ouvrir les parametres',
        statusEmpty: 'Champ vide',
        statusExists: 'Deja present',
        statusAdded: 'Ajoute',
      },
      options: {
        title: "Bloqueur d'actu",
        subtitle: 'Gerer la liste complete des mots-cles qui declenchent le blocage.',
        keywordCount: 'mots-cles',
        blockingEnabled: 'Blocage actif',
        blockingEnabledHint: 'Desactivez pour mettre le blocage en pause.',
        blockingStyle: 'Style de blocage',
        blockingStyleHint: 'Choisissez comment le contenu est traite.',
        hide: 'Masquer',
        blur: 'Flouter',
        emoji: 'Remplacer par un bloc emoji',
        keywordsLabel: 'Mots-cles ou expressions (un par ligne)',
        keywordsPlaceholder: 'ex. actualite chaude\npolitique mondiale\ntitre',
        save: 'Enregistrer',
        reset: 'Reinitialiser',
        statusSaved: 'Enregistre',
        statusCleared: 'Liste effacee',
      },
      youtubeOverlay: {
        title: 'Lecture bloquee par mots-cles',
        body: 'Cette video correspond a vos filtres. Voulez-vous quand meme la lire ?',
        button: 'Lire quand meme',
      },
      blockAction: {
        blockedContent: 'Contenu bloque',
      },
    }
  }

  return {
    popup: {
      title: 'News Blocker',
      subtitle: 'Quick add keyword',
      blockingEnabled: 'Blocking enabled',
      blockingStyle: 'Blocking style',
      hide: 'Hide',
      blur: 'Blur',
      emoji: 'Emoji block',
      keywordLabel: 'Keyword or phrase',
      keywordPlaceholder: 'e.g. breaking news',
      add: 'Add',
      openSettings: 'Open settings',
      statusEmpty: 'Empty input',
      statusExists: 'Already exists',
      statusAdded: 'Added',
    },
    options: {
      title: 'News Blocker',
      subtitle: 'Manage the full keyword list that triggers hiding.',
      keywordCount: 'keywords',
      blockingEnabled: 'Blocking enabled',
      blockingEnabledHint: 'Turn off to pause hiding everywhere.',
      blockingStyle: 'Blocking style',
      blockingStyleHint: 'Choose how matched content is handled.',
      hide: 'Hide',
      blur: 'Blur',
      emoji: 'Replace with emoji block',
      keywordsLabel: 'Keywords or phrases (one per line)',
      keywordsPlaceholder: 'e.g. breaking news\nworld politics\nheadline',
      save: 'Save',
      reset: 'Reset',
      statusSaved: 'Saved',
      statusCleared: 'Cleared',
    },
    youtubeOverlay: {
      title: 'Playback blocked by keywords',
      body: 'This video matches your filters. Do you want to play it anyway?',
      button: 'Play anyway',
    },
    blockAction: {
      blockedContent: 'Blocked content',
    },
  }
}
