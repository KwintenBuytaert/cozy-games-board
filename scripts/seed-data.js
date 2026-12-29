// The local test data: fixed, so figures can be checked by hand. `seed-local.js` stores it.

export const accounts = [
  { name: 'Ada Admin', email: 'ada@example.com', role: 'admin', playerId: 'ada' },
  { name: 'Pip Player', email: 'pip@example.com', role: 'player', playerId: 'pip' },
  { name: 'Wes Waiting', email: 'wes@example.com', role: 'pending' },
]

export const players = {
  ada: 'Ada',
  pip: 'Pip',
  noor: 'Noor',
  lars: 'Lars',
  mila: 'Mila',
  jonas: 'Jonas',
  eva: 'Eva',
}

export const games = {
  catan: {
    name: 'Catan',
    minPlayers: 3,
    maxPlayers: 4,
    complexity: 3,
    scoring: 'highest',
    modes: ['solo', 'teams'],
  },
  qwixx: {
    name: 'Qwixx',
    minPlayers: 2,
    maxPlayers: 5,
    complexity: 1,
    scoring: 'highest',
    modes: ['solo'],
  },
  take5: {
    name: 'Take 5',
    minPlayers: 2,
    maxPlayers: 10,
    complexity: 2,
    scoring: 'lowest',
    modes: ['solo'],
  },
  uno: {
    name: 'Uno',
    minPlayers: 2,
    maxPlayers: 10,
    complexity: 1,
    scoring: 'order',
    modes: ['solo'],
  },
  codenames: {
    name: 'Codenames',
    minPlayers: 4,
    maxPlayers: 8,
    complexity: 2,
    scoring: 'order',
    modes: ['teams'],
  },
  pandemic: {
    name: 'Pandemic',
    minPlayers: 2,
    maxPlayers: 4,
    complexity: 4,
    scoring: 'order',
    modes: ['coop'],
  },
}

export const sessions = {
  ardennen: {
    name: 'Ardennen nieuwjaar 2027',
    startDate: '2026-12-28',
    endDate: '2027-01-03',
    players: ['ada', 'pip', 'noor', 'lars', 'mila'],
  },
  // Pip isn't in this one, so he may see only its name and dates.
  spelweekend: {
    name: 'Spelweekend',
    startDate: '2026-11-13',
    endDate: '2026-11-15',
    players: ['ada', 'jonas', 'eva'],
  },
}

// The plays of the first session: time in Belgium, game, mode and sides.
// Sides are separated by '|' and players by '+', with their points after them. Without points the
// winner comes first. Cooperative plays end with 'won' or 'lost'.
// Some times are equal on purpose, also where the first page of 20 plays ends (40 and 41).
export const plays = [
  ['2026-12-28 14:00', 'catan', 'solo', 'ada 10 | pip 8 | noor 6 | lars 5'],
  ['2026-12-28 15:45', 'qwixx', 'solo', 'pip 78 | mila 64 | lars 51'],
  ['2026-12-28 16:30', 'uno', 'solo', 'mila | ada | lars | noor | pip'],
  ['2026-12-28 17:00', 'take5', 'solo', 'noor 12 | ada 19 | pip 19 | mila 33'],
  ['2026-12-28 20:00', 'codenames', 'teams', 'ada+lars | pip+noor'],
  ['2026-12-28 20:30', 'codenames', 'teams', 'pip+mila | ada+noor+lars'],
  ['2026-12-28 21:15', 'pandemic', 'coop', 'ada+pip+noor+lars lost'],
  ['2026-12-28 22:30', 'uno', 'solo', 'pip | noor'],

  ['2026-12-29 10:00', 'qwixx', 'solo', 'ada 82 | noor 82 | pip 45'],
  ['2026-12-29 10:30', 'qwixx', 'solo', 'lars 91 | mila 70 | ada 66 | pip 66'],
  ['2026-12-29 11:15', 'take5', 'solo', 'mila 8 | lars 21 | ada 40'],
  ['2026-12-29 14:00', 'catan', 'solo', 'noor 11 | mila 9 | pip 9'],
  ['2026-12-29 16:00', 'catan', 'teams', 'ada+mila 13 | pip+lars 10'],
  ['2026-12-29 17:30', 'uno', 'solo', 'lars | pip | mila'],
  ['2026-12-29 20:00', 'pandemic', 'coop', 'pip+mila+noor won'],
  ['2026-12-29 20:00', 'uno', 'solo', 'ada | lars'],
  ['2026-12-29 21:30', 'codenames', 'teams', 'noor+mila | ada+pip'],

  ['2026-12-30 10:15', 'take5', 'solo', 'pip 5 | noor 14 | lars 14 | mila 27 | ada 31'],
  ['2026-12-30 11:00', 'uno', 'solo', 'noor | mila | ada | pip'],
  ['2026-12-30 13:30', 'qwixx', 'solo', 'mila 95 | ada 73'],
  ['2026-12-30 14:15', 'catan', 'solo', 'pip 10 | lars 9 | ada 7 | mila 7'],
  ['2026-12-30 16:15', 'pandemic', 'coop', 'ada+lars won'],
  ['2026-12-30 17:30', 'take5', 'solo', 'ada 11 | pip 11 | noor 25'],
  ['2026-12-30 20:00', 'codenames', 'teams', 'lars+mila | noor+pip'],
  ['2026-12-30 20:30', 'codenames', 'teams', 'noor+pip | lars+mila'],
  ['2026-12-30 21:00', 'codenames', 'teams', 'ada+noor | pip+lars+mila'],

  ['2026-12-31 10:30', 'uno', 'solo', 'pip | ada | noor'],
  ['2026-12-31 11:00', 'qwixx', 'solo', 'noor 88 | pip 76 | lars 59 | ada 42'],
  ['2026-12-31 13:45', 'catan', 'solo', 'lars 12 | ada 9 | noor 8 | pip 4'],
  ['2026-12-31 15:30', 'take5', 'solo', 'lars 17 | mila 22'],
  ['2026-12-31 16:00', 'qwixx', 'teams', 'pip+noor 140 | ada 71'],
  ['2026-12-31 17:00', 'uno', 'solo', 'ada | mila | pip | lars | noor'],
  ['2026-12-31 20:30', 'pandemic', 'coop', 'ada+pip+lars+mila won'],
  ['2026-12-31 22:00', 'codenames', 'teams', 'ada+pip+mila | noor+lars'],
  ['2026-12-31 23:15', 'uno', 'solo', 'mila | noor | lars | ada | pip'],

  ['2027-01-01 13:00', 'qwixx', 'solo', 'ada 69 | mila 69 | noor 69'],
  ['2027-01-01 13:45', 'take5', 'solo', 'noor 0 | lars 6 | pip 18 | ada 18'],
  ['2027-01-01 15:00', 'catan', 'solo', 'mila 10 | noor 9 | lars 6'],
  ['2027-01-01 17:00', 'pandemic', 'coop', 'noor+lars+mila lost'],
  ['2027-01-01 20:00', 'uno', 'solo', 'pip | lars | ada'],
  ['2027-01-01 20:00', 'uno', 'solo', 'noor | mila'],
  ['2027-01-01 21:00', 'codenames', 'teams', 'pip+lars | ada+mila'],
  ['2027-01-01 21:30', 'codenames', 'teams', 'ada+mila | pip+lars'],

  ['2027-01-02 10:00', 'qwixx', 'solo', 'pip 103 | lars 84 | mila 77 | noor 60 | ada 58'],
  ['2027-01-02 10:45', 'take5', 'solo', 'ada 9 | mila 15 | noor 15'],
  ['2027-01-02 11:30', 'uno', 'solo', 'lars | noor | ada | mila'],
  ['2027-01-02 14:00', 'catan', 'solo', 'ada 10 | mila 8 | pip 8 | noor 5'],
  ['2027-01-02 16:00', 'catan', 'teams', 'noor+lars 12 | ada+pip 12'],
  ['2027-01-02 17:30', 'pandemic', 'coop', 'pip+noor won'],
  ['2027-01-02 20:00', 'take5', 'solo', 'mila 13 | pip 24 | lars 36 | noor 41 | ada 52'],
  ['2027-01-02 20:45', 'uno', 'solo', 'ada | pip'],
  ['2027-01-02 21:15', 'codenames', 'teams', 'mila+noor | ada+pip+lars'],

  ['2027-01-03 09:30', 'qwixx', 'solo', 'lars 72 | pip 55'],
  ['2027-01-03 10:00', 'uno', 'solo', 'noor | lars | pip | ada'],
  ['2027-01-03 10:30', 'take5', 'solo', 'pip 7 | mila 7 | lars 20 | noor 29'],
  ['2027-01-03 11:15', 'pandemic', 'coop', 'ada+pip+noor+mila lost'],
  ['2027-01-03 13:00', 'catan', 'solo', 'pip 11 | ada 10 | lars 8'],
  ['2027-01-03 14:45', 'qwixx', 'solo', 'mila 86 | noor 80 | ada 80'],
  ['2027-01-03 14:45', 'uno', 'solo', 'lars | pip'],
  ['2027-01-03 15:30', 'codenames', 'teams', 'ada+noor | pip+mila'],
]
