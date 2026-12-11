import type { CorridorDirection, Terminal } from '../types/terminal.ts';

/**
 * Normalize user search input so variations in capitalization, extra spacing,
 * hyphens, or slashes match cleanly.
 */
export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[/\\\-_.,()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Addis Ababa terminal / transit hub dataset.
 * Coordinates and district/locality strings were verified via OpenStreetMap Nominatim.
 * Street-level bay layouts, regulated fares, and operating hours are explicitly marked
 * as unverified / pending field survey rather than fabricated.
 */
export const ADDIS_TERMINALS: Terminal[] = [
  {
    id: 'meskel-square',
    name: 'Meskel Square',
    amharicName: 'መስቀል አደባባይ',
    aliases: ['meskel', 'mesqel', 'meshuwalekiya', 'st estifanos'],
    subcity: 'Kirkos',
    locality: 'Meshuwalekiya, Kirkos',
    corridor: 'Central',
    lat: 9.01023,
    lng: 38.76063,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['stadium-legehar', 'kazanchis', 'bole-medhanialem'],
    documentedNotes:
      'Central intersection hub connecting east-west and north-south arterial avenues in Kirkos.',
    streetAddress: null,
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'mexico-square',
    name: 'Mexico Square',
    amharicName: 'ሜክሲኮ',
    aliases: ['mexico', 'mekisiko', 'chad street', 'lideta'],
    subcity: 'Lideta',
    locality: 'Chad Street, Mexico, Lideta',
    corridor: 'Central',
    lat: 9.01038,
    lng: 38.74448,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['stadium-legehar', 'sarbet', 'tor-hailoch'],
    documentedNotes:
      'Major western-central roundabout serving connections toward Lideta, Sarbet, and Tor Hailoch.',
    streetAddress: 'Chad Street Junction (exact stall unverified)',
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'megenagna',
    name: 'Megenagna',
    amharicName: 'መገናኛ',
    aliases: ['megenagna', 'meganagna', 'yeka hub', 'zemed'],
    subcity: 'Yeka',
    locality: 'Megenagna, Yeka',
    corridor: 'East',
    lat: 9.01961,
    lng: 38.80167,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['cmc', 'bole-medhanialem', 'kazanchis'],
    documentedNotes:
      'Major eastern interchange in Yeka linking central corridors with CMC and Bole routes.',
    streetAddress: null,
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'piassa',
    name: 'Piassa',
    amharicName: 'ፒያሳ',
    aliases: ['piassa', 'piyassa', 'arada', 'st george', 'mahmud'],
    subcity: 'Arada',
    locality: 'Piassa Area, Arada',
    corridor: 'North',
    lat: 9.0337,
    lng: 38.75475,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['arat-kilo', 'mercato', 'stadium-legehar'],
    documentedNotes:
      'Historic Arada commercial district hub linking northern neighborhoods with Mercato and central avenues.',
    streetAddress: null,
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'mercato',
    name: 'Mercato / Autobis Tera',
    amharicName: 'መርካቶ ገበያ',
    aliases: ['mercato', 'merkato', 'autobis tera', 'addis ketema', 'gojjam berenda'],
    subcity: 'Addis Ketema',
    locality: 'Dej. Wolde Michael Street, Mercato, Addis Ketema',
    corridor: 'West',
    lat: 9.02963,
    lng: 38.7396,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['piassa', 'mexico-square', 'tor-hailoch'],
    documentedNotes:
      'High-density market district hub in Addis Ketema near Dej. Wolde Michael Street.',
    streetAddress: 'Dej. Wolde Michael Street area (exact bay unverified)',
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'stadium-legehar',
    name: 'Stadium / Legehar',
    amharicName: 'ለገሐር',
    aliases: ['stadium', 'legehar', 'lagare', 'ras mekonnen', 'addis ababa stadium'],
    subcity: 'Kirkos',
    locality: 'Ras Mekonnen Avenue, Legehar, Kirkos',
    corridor: 'Central',
    lat: 9.01204,
    lng: 38.75768,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['meskel-square', 'mexico-square', 'piassa'],
    documentedNotes:
      'Central transit corridor node along Ras Mekonnen Avenue between Meskel Square and Mexico Square.',
    streetAddress: 'Ras Mekonnen Avenue (exact bay unverified)',
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'bole-medhanialem',
    name: 'Bole Medhanialem',
    amharicName: 'ቦሌ መድኃኔዓለም',
    aliases: ['bole medhanialem', 'bole', 'namibia avenue', 'cameroon street', 'edna mall'],
    subcity: 'Bole',
    locality: 'Namibia Avenue, Bole',
    corridor: 'East',
    lat: 8.99834,
    lng: 38.78606,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['bole-airport', 'megenagna', 'meskel-square'],
    documentedNotes:
      'Commercial Bole hub along Namibia Avenue connecting central corridors with Bole airport routes.',
    streetAddress: 'Namibia Avenue area (exact bay unverified)',
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'bole-airport',
    name: 'Bole International Airport',
    amharicName: 'ቦሌ ሚካኤል አካባቢ',
    aliases: ['bole airport', 'add', 'airport', 'bole michael', 'terminal 2'],
    subcity: 'Bole',
    locality: 'BL_02_359 St, Bole Michael Area, Bole',
    corridor: 'East',
    lat: 8.97919,
    lng: 38.79658,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['bole-medhanialem', 'gotera'],
    documentedNotes:
      'Airport precinct node in southeastern Bole; metered airport taxis and nearby Bole Michael transit connections operate in this zone.',
    streetAddress: 'Bole International Airport Precinct (specific pickup lane unverified)',
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; airport taxi lane rules and regulated tariffs require on-site verification.',
  },
  {
    id: 'kazanchis',
    name: 'Kazanchis',
    amharicName: 'ካዛንቺስ',
    aliases: ['kazanchis', 'casanchis', 'kirkos', 'uneca'],
    subcity: 'Kirkos',
    locality: 'Kazanchis, Kirkos',
    corridor: 'Central',
    lat: 9.01593,
    lng: 38.77122,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['meskel-square', 'megenagna', 'arat-kilo'],
    documentedNotes:
      'Central business and institutional district hub linking Meskel Square toward Yeka and Megenagna.',
    streetAddress: null,
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'arat-kilo',
    name: 'Arat Kilo',
    amharicName: 'አራት ኪሎ',
    aliases: ['arat kilo', '4 kilo', '4kilo', 'menelik ii square'],
    subcity: 'Arada',
    locality: 'Arat Kilo, Arada',
    corridor: 'North',
    lat: 9.03295,
    lng: 38.76338,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['sidist-kilo', 'piassa', 'kazanchis'],
    documentedNotes:
      'Northern civic and university corridor hub along King George VI Street in Arada.',
    streetAddress: null,
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'sidist-kilo',
    name: 'Sidist Kilo',
    amharicName: 'ስድስት ኪሎ',
    aliases: ['sidist kilo', '6 kilo', '6kilo', 'aau', 'yekatit 12'],
    subcity: 'Gullele',
    locality: 'Sidist Kilo, Gullele',
    corridor: 'North',
    lat: 9.04747,
    lng: 38.76104,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['arat-kilo', 'entoto-gate', 'piassa'],
    documentedNotes:
      'University and Yekatit 12 Square transit hub serving northern Gullele and Arat Kilo corridors.',
    streetAddress: null,
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'sarbet',
    name: 'Sarbet',
    amharicName: 'ሳር ቤት',
    aliases: ['sarbet', 'sar bet', 'old airport', 'au headquarters'],
    subcity: 'Lideta',
    locality: 'Sarbet, Lideta',
    corridor: 'West',
    lat: 8.99541,
    lng: 38.73771,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['mexico-square', 'jemo', 'gotera'],
    documentedNotes:
      'Southwestern intersection linking Mexico Square with Old Airport, Jemo, and Nifas Silk corridors.',
    streetAddress: null,
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'tor-hailoch',
    name: 'Tor Hailoch',
    amharicName: 'ጦር ሃይሎች',
    aliases: ['tor hailoch', 'torhayloch', 'smuts avenue', 'kolfe'],
    subcity: 'Kolfe Keranio',
    locality: 'Smuts Avenue, Tor Hailoch',
    corridor: 'West',
    lat: 9.01145,
    lng: 38.72288,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['mexico-square', 'mercato'],
    documentedNotes:
      'Western arterial interchange along Smuts Avenue connecting Mexico Square with Kolfe Keranio.',
    streetAddress: 'Smuts Avenue (exact bay unverified)',
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'cmc',
    name: 'CMC',
    amharicName: 'ሲኤምሲ',
    aliases: ['cmc', 'cmc michael', 'yeka', 'ayat corridor'],
    subcity: 'Bole',
    locality: 'CMC, Bole',
    corridor: 'East',
    lat: 9.01977,
    lng: 38.84758,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['megenagna', 'ayat'],
    documentedNotes:
      'Eastern corridor hub between Megenagna and Ayat serving residential zones in Bole and Yeka.',
    streetAddress: null,
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'ayat',
    name: 'Ayat',
    aliases: ['ayat', 'ayat zone 2', 'road 2'],
    subcity: 'Yeka',
    locality: 'Road 2, Ayat Zone 2',
    corridor: 'East',
    lat: 9.02118,
    lng: 38.87173,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['cmc', 'megenagna'],
    documentedNotes:
      'Far-eastern residential terminus along the CMC–Ayat corridor.',
    streetAddress: 'Road 2, Ayat Zone 2 (exact bay unverified)',
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'gotera',
    name: 'Gotera',
    amharicName: 'ጎተራ',
    aliases: ['gotera', 'gotera interchange', 'saris road'],
    subcity: 'Kirkos',
    locality: 'Gotera, Kirkos',
    corridor: 'South',
    lat: 8.98208,
    lng: 38.75847,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['meskel-square', 'kality', 'sarbet'],
    documentedNotes:
      'Southern interchange hub connecting Meskel Square toward Saris and Kality.',
    streetAddress: null,
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'kality',
    name: 'Kality',
    amharicName: 'ቃሊቲ',
    aliases: ['kality', 'kaliti', 'saris abo', 'debre zeit road', 'akaki'],
    subcity: 'Akaki Kality',
    locality: 'Debre Zeit Road, Saris Abo / Kality',
    corridor: 'South',
    lat: 8.93801,
    lng: 38.76311,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['gotera'],
    documentedNotes:
      'Southern gateway hub along Debre Zeit Road serving Akaki Kality and southern corridors.',
    streetAddress: 'Debre Zeit Road corridor (exact bay unverified)',
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'jemo',
    name: 'Jemo',
    amharicName: 'ጀሞ',
    aliases: ['jemo', 'jemo 1', 'nefas silk'],
    subcity: 'Nifas Silk-Lafto',
    locality: 'Jemo, Nifas Silk',
    corridor: 'South',
    lat: 8.95996,
    lng: 38.71148,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['sarbet'],
    documentedNotes:
      'Southwestern residential terminal node in Nifas Silk-Lafto connecting toward Sarbet and Mexico Square.',
    streetAddress: null,
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
  {
    id: 'entoto-gate',
    name: 'Entoto Park Gate',
    aliases: ['entoto', 'entoto park', 'shromeda', 'gullele'],
    subcity: 'Gullele',
    locality: 'Entoto Ridge, Gullele',
    corridor: 'North',
    lat: 9.0825,
    lng: 38.7634,
    coordinateSource: 'OpenStreetMap Nominatim',
    coordinateVerified: true,
    fieldSurveyStatus: 'pending_field_survey',
    nearbyTerminalIds: ['sidist-kilo'],
    documentedNotes:
      'Northern ridge access point above Sidist Kilo and Shiro Meda.',
    streetAddress: null,
    operatingHours: null,
    fareNote: null,
    verificationNote:
      'Coordinates verified via OpenStreetMap; exact taxi bay assignments, operating hours, and regulated fares require on-site survey.',
  },
];

export const SUBCITY_OPTIONS: string[] = Array.from(
  new Set(ADDIS_TERMINALS.map((t) => t.subcity))
).sort();

export const CORRIDOR_OPTIONS: CorridorDirection[] = [
  'Central',
  'East',
  'North',
  'South',
  'West',
];

export function filterTerminals(
  terminals: Terminal[],
  options: {
    query?: string;
    subcity?: string;
    corridor?: string;
  }
): Terminal[] {
  const normalizedQuery = normalizeSearchText(options.query ?? '');
  const subcity = (options.subcity ?? 'all').trim();
  const corridor = (options.corridor ?? 'all').trim();

  return terminals.filter((t) => {
    if (subcity !== 'all' && t.subcity.toLowerCase() !== subcity.toLowerCase()) {
      return false;
    }
    if (corridor !== 'all' && t.corridor.toLowerCase() !== corridor.toLowerCase()) {
      return false;
    }
    if (!normalizedQuery) return true;

    const searchableFields = [
      t.name,
      t.amharicName ?? '',
      t.subcity,
      t.locality,
      t.corridor,
      t.documentedNotes,
      ...t.aliases,
    ].map(normalizeSearchText);

    // Match every whitespace-separated token across the combined searchable fields
    const tokens = normalizedQuery.split(' ');
    const combined = searchableFields.join(' ');
    return tokens.every((tok) => combined.includes(tok));
  });
}
