// All text on screen, in Dutch (Belgium). Kept in one place so another language can be added.
export const text = {
  common: {
    appName: 'Cozy Games Board',
    tagline: 'Bordspellen, sessies en scores op één plek.',
    back: 'Terug',
    cancel: 'Annuleren',
    close: 'Sluiten',
  },
  nav: {
    label: 'Hoofdnavigatie',
    plays: 'Partijen',
    leaderboard: 'Klassement',
    players: 'Spelers',
    menu: 'Menu',
    games: 'Spellen',
    sessions: 'Sessies',
    admin: 'Beheer',
  },
  account: {
    loading: 'Laden…',
    signIn: 'Aanmelden met Google',
    signOut: 'Afmelden',
    signedInAs: (name: string) => `Aangemeld als ${name}`,
    waiting: (name: string) =>
      `Dag ${name}, je aanvraag wacht op goedkeuring. Deze pagina gaat vanzelf verder zodra je toegang hebt.`,
    offline:
      'Je bent offline. Maak één keer verbinding met internet om je account op dit toestel te laden.',
    failed: 'Je account kon niet geladen worden. Herlaad de pagina om het opnieuw te proberen.',
    popupBlocked:
      'Je browser blokkeerde het aanmeldvenster. Sta pop-ups toe voor deze site en probeer het opnieuw.',
    noConnection: 'Geen verbinding. Ga online om je aan te melden.',
    unauthorizedDomain: 'Dit adres staat niet in de lijst met toegelaten domeinen in Firebase.',
    signInFailed: 'Aanmelden is niet gelukt. Probeer het opnieuw.',
  },
  start: {
    title: 'Partijen',
    emptyTitle: 'Hier komen jullie partijen',
    emptyText: 'Een partij toevoegen kan nog niet. We werken eraan.',
  },
  admin: {
    title: 'Beheer',
    accounts: 'Accounts',
    admin: 'Beheerder',
    adminYou: 'Beheerder (jij)',
    approve: 'Goedkeuren',
    revoke: 'Toegang intrekken',
    loadFailed: 'De accounts konden niet geladen worden.',
    changeFailed: (name: string) => `De toegang van ${name} kon niet gewijzigd worden.`,
  },
  save: {
    offline: 'Je bent offline. Verbind met internet en probeer opnieuw.',
    unavailable: 'Geen verbinding met de server. Probeer het straks opnieuw.',
    denied: 'Je hebt geen toegang om dit te bewaren.',
    failed: 'Bewaren is niet gelukt. Probeer het opnieuw.',
  },
  picture: {
    choose: 'Foto kiezen',
    change: 'Andere foto kiezen',
    remove: 'Foto verwijderen',
    busy: 'Foto verwerken…',
    unusable: 'Deze foto kan niet gebruikt worden. Kies een andere, liefst een JPEG of PNG.',
  },
  install: {
    button: 'Installeer de app',
    ios: [
      'Tik op Deel, het vierkant met een pijl omhoog. Zie je dat niet? Open dan eerst het menu in of naast de adresbalk.',
      'Kies Zet op beginscherm. Scrol omlaag of toon meer opties als je het niet meteen ziet.',
      'Laat Open als webapp aan staan en tik op Voeg toe.',
    ],
    android: [
      'Open het menu van je browser.',
      'Kies App installeren of Toevoegen aan startscherm.',
    ],
    desktop: [
      'Chrome of Edge: klik op het installeericoon rechts in de adresbalk.',
      'Safari op een Mac: klik op Deel en kies Voeg toe aan Dock.',
      'Firefox op Windows: klik op het webapp-icoon in de adresbalk.',
    ],
    unsupported:
      'Zie je dit niet? Dan is de app misschien al geïnstalleerd, of kan je browser dit niet. In een gewoon tabblad werkt alles ook.',
  },
  notFound: {
    title: 'Niet gevonden',
    text: 'Deze pagina bestaat niet of is niet voor jou beschikbaar.',
    home: 'Naar de startpagina',
  },
  leave: {
    title: 'Pagina verlaten?',
    text: 'Wat je hebt ingevuld, is nog niet bewaard en gaat verloren.',
    confirm: 'Verlaten',
  },
}
