import { Difficulty, KeyMode } from '../types/game';

export interface OpenScoreEntry {
  id: string;
  title: string;
  composer: string;
  difficulty: Difficulty;
  keyMode: KeyMode;
  description: string;
  license: 'CC0';
  source: 'OpenScore';
  musicXmlUrl: string;
  musescoreUrl?: string;
}

/** Curated piano-friendly OpenScore Lieder subset (CC0 MusicXML/MXL). */
const OPEN_SCORE_ENTRIES: OpenScoreEntry[] = [
  {
    id: 'os:schubert_ave_maria',
    title: 'Ave Maria (Ellens Gesang III, D.839)',
    composer: 'Franz Schubert',
    difficulty: 'Normal',
    keyMode: '28Key',
    description: 'Schubert’s beloved Ave Maria — lyrical voice line with flowing piano accompaniment.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Schubert%2C_Franz/Op.52/6_Ellens_Gesang_III%2C_D.839_%28Ave_Maria%29/lc6389103.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/6389103',
  },
  {
    id: 'os:schubert_an_die_musik',
    title: 'An die Musik, D.547',
    composer: 'Franz Schubert',
    difficulty: 'Easy',
    keyMode: '28Key',
    description: 'Schubert’s hymn to music — warm cantabile melody over gentle piano chords.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Schubert%2C_Franz/_/An_die_Musik%2C_D.547/lc6180725.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/6180725',
  },
  {
    id: 'os:schubert_die_forelle',
    title: 'Die Forelle, D.550',
    composer: 'Franz Schubert',
    difficulty: 'Normal',
    keyMode: '28Key',
    description: 'The Trout — sparkling piano figuration with the famous leaping vocal theme.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Schubert%2C_Franz/_/Die_Forelle%2C_Op.32%2C_D550d/lc6900961.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/6900961',
  },
  {
    id: 'os:schubert_lindenbaum',
    title: 'Der Lindenbaum (Winterreise)',
    composer: 'Franz Schubert',
    difficulty: 'Normal',
    keyMode: '28Key',
    description: 'From Winterreise — nostalgic major/minor shifts with clear piano writing.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Schubert%2C_Franz/Winterreise%2C_D.911/05_Der_Lindenbaum/lc5016466.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/5016466',
  },
  {
    id: 'os:schubert_gretchen',
    title: 'Gretchen am Spinnrade, D.118',
    composer: 'Franz Schubert',
    difficulty: 'Hard',
    keyMode: '28Key',
    description: 'Spinning-wheel ostinato in the piano under Gretchen’s restless melody.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Schubert%2C_Franz/_/Gretchen_am_Spinnrade%2C_D.118/lc7111114.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/7111114',
  },
  {
    id: 'os:schubert_heidenroslein',
    title: 'Heidenröslein, D.257',
    composer: 'Franz Schubert',
    difficulty: 'Easy',
    keyMode: '28Key',
    description: 'Schubert’s charming folk-like setting of Goethe’s wild rose poem.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Schubert%2C_Franz/Op.3/3_Heidenr%C3%B6slein%2C_D.257/lc30321236.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/30321236',
  },
  {
    id: 'os:schumann_mondnacht',
    title: 'Mondnacht (Liederkreis, Op.39)',
    composer: 'Robert Schumann',
    difficulty: 'Normal',
    keyMode: '28Key',
    description: 'Moonlit Romantic lieder — delicate piano textures and floating melody.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Schumann%2C_Robert/Liederkreis%2C_Op.39/05_Mondnacht/lc4987640.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/4987640',
  },
  {
    id: 'os:schumann_widmung',
    title: 'Widmung (Myrthen, Op.25)',
    composer: 'Robert Schumann',
    difficulty: 'Hard',
    keyMode: '28Key',
    description: 'Schumann’s passionate dedication song with rich piano writing.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Schumann%2C_Robert/Myrthen%2C_Op.25/01_Widmung/lc6885211.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/6885211',
  },
  {
    id: 'os:schumann_dichterliebe_1',
    title: 'Im wunderschönen Monat Mai',
    composer: 'Robert Schumann',
    difficulty: 'Normal',
    keyMode: '28Key',
    description: 'Opening of Dichterliebe — yearning harmony and intimate piano figures.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Schumann%2C_Robert/Dichterliebe%2C_Op.48/01_Im_wundersch%C3%B6nen_Monat_Mai/lc4976777.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/4976777',
  },
  {
    id: 'os:schumann_lotosblume',
    title: 'Die Lotosblume (Myrthen, Op.25)',
    composer: 'Robert Schumann',
    difficulty: 'Normal',
    keyMode: '28Key',
    description: 'Gentle Heine setting with luminous piano accompaniment.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Schumann%2C_Robert/Myrthen%2C_Op.25/07_Die_Lotosblume/lc6909797.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/6909797',
  },
  {
    id: 'os:beethoven_bitten',
    title: 'Bitten (6 Lieder, Op.48)',
    composer: 'Ludwig van Beethoven',
    difficulty: 'Easy',
    keyMode: '28Key',
    description: 'Devotional Gellert song — clear classical melody and supportive piano.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Beethoven%2C_Ludwig_van/6_Lieder%2C_Op.48/1_Bitten/lc5115311.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/5115311',
  },
  {
    id: 'os:brahms_wiegenlied',
    title: 'Wiegenlied, Op.49 No.4',
    composer: 'Johannes Brahms',
    difficulty: 'Easy',
    keyMode: '28Key',
    description: 'Brahms’s famous lullaby — simple rocking accompaniment and tender tune.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Brahms%2C_Johannes/5_Lieder%2C_Op.49/4_Wiegenlied/lc5701612.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/5701612',
  },
  {
    id: 'os:brahms_geistliches_wiegenlied',
    title: 'Geistliches Wiegenlied, Op.91 No.2',
    composer: 'Johannes Brahms',
    difficulty: 'Normal',
    keyMode: '28Key',
    description: 'Sacred lullaby with viola obbligato texture mapped into the piano score.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Brahms%2C_Johannes/2_Ges%C3%A4nge%2C_Op.91/2_Geistliches_Wiegenlied/lc6320420.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/6320420',
  },
  {
    id: 'os:beach_fairy_lullaby',
    title: 'Fairy Lullaby (Shakespeare Songs)',
    composer: 'Amy Beach',
    difficulty: 'Normal',
    keyMode: '28Key',
    description: 'American Romantic Shakespeare song with sparkling piano writing.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Beach%2C_Amy/3_Shakespeare_Songs%2C_Op.37/3_Fairy_Lullaby/lc6564816.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/6564816',
  },
  {
    id: 'os:arne_rule_britannia',
    title: 'Rule, Britannia!',
    composer: 'Thomas Arne',
    difficulty: 'Easy',
    keyMode: '28Key',
    description: 'Patriotic British anthem arranged for voice and piano.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Arne%2C_Thomas/_/Rule%2C_Britannia%21/lc29233346.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/29233346',
  },
  {
    id: 'os:chopin_zyczenie',
    title: 'Życzenie (Op.74 No.1)',
    composer: 'Frédéric Chopin',
    difficulty: 'Normal',
    keyMode: '28Key',
    description: 'Chopin’s Polish song “A Maiden’s Wish” with characteristic piano figures.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Chopin%2C_Fr%C3%A9d%C3%A9ric/Op.74/1_%C5%BByczenie/lc30707789.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/30707789',
  },
  {
    id: 'os:mayer_du_bist',
    title: 'Du bist wie eine Blume',
    composer: 'Emilie Mayer',
    difficulty: 'Easy',
    keyMode: '28Key',
    description: 'Emilie Mayer’s lyrical Heine setting — clear melody and simple accompaniment.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Mayer%2C_Emilie/3_Lieder%2C_Op.7/1_Du_bist_wie_eine_Blume/lc5840527.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/5840527',
  },
  {
    id: 'os:franz_lotosblume',
    title: 'Die Lotosblume (Franz, Op.1)',
    composer: 'Robert Franz',
    difficulty: 'Easy',
    keyMode: '28Key',
    description: 'Intimate Romantic art song with transparent piano writing.',
    license: 'CC0',
    source: 'OpenScore',
    musicXmlUrl:
      'https://raw.githubusercontent.com/OpenScore/Lieder/refs/heads/main/scores/Franz%2C_Robert/12_Ges%C3%A4nge%2C_Op.1/03_Die_Lotosblume/lc5660581.mxl?raw=true',
    musescoreUrl: 'https://musescore.com/openscore-lieder-corpus/scores/5660581',
  },
];

export const OPEN_SCORE_CATALOG: OpenScoreEntry[] = [...OPEN_SCORE_ENTRIES].sort((a, b) =>
  a.title.localeCompare(b.title)
);

export function isOpenScoreInstalled(entry: OpenScoreEntry, libraryTitles: string[]): boolean {
  const target = entry.title.trim().toLowerCase();
  return libraryTitles.some((t) => t.trim().toLowerCase() === target);
}
