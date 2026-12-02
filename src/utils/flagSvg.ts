import type { CountryCode } from '../game/types';

const COUNTRY_SVG_BODY: Record<CountryCode, string> = {
  BR: `<rect width='60' height='40' fill='#009b3a'/><path d='M30 4 56 20 30 36 4 20z' fill='#fedf00'/><circle cx='30' cy='20' r='8' fill='#002776'/><path d='M22.5 18.8 Q30 16.5 37.5 21' stroke='#fff' stroke-width='1.5' fill='none'/>`,
  IL: `<rect width='60' height='40' fill='#fff'/><rect y='5' width='60' height='5.2' fill='#0038b8'/><rect y='29.8' width='60' height='5.2' fill='#0038b8'/><polygon points='30,12 36.5,23.2 23.5,23.2' fill='none' stroke='#0038b8' stroke-width='2'/><polygon points='30,28 36.5,16.8 23.5,16.8' fill='none' stroke='#0038b8' stroke-width='2'/>`,
  IT: `<rect width='20' height='40' fill='#009246'/><rect x='20' width='20' height='40' fill='#fff'/><rect x='40' width='20' height='40' fill='#ce2b37'/>`,
  DE: `<rect width='60' height='13.4' fill='#111'/><rect y='13.3' width='60' height='13.4' fill='#d00'/><rect y='26.6' width='60' height='13.4' fill='#ffce00'/>`,
  CN: `<rect width='60' height='40' fill='#de2910'/><polygon points='12,5 13.88,10.41 19.61,10.53 15.04,13.99 16.7,19.47 12,16.2 7.3,19.47 8.96,13.99 4.39,10.53 10.12,10.41' fill='#ffde00'/><circle cx='22' cy='7' r='1.5' fill='#ffde00'/><circle cx='25' cy='11' r='1.5' fill='#ffde00'/><circle cx='25' cy='16' r='1.5' fill='#ffde00'/><circle cx='22' cy='20' r='1.5' fill='#ffde00'/>`,
  FR: `<rect width='20' height='40' fill='#0055a4'/><rect x='20' width='20' height='40' fill='#fff'/><rect x='40' width='20' height='40' fill='#ef4135'/>`,
  GB: `<rect width='60' height='40' fill='#012169'/><path d='M0 0 60 40M60 0 0 40' stroke='#fff' stroke-width='8'/><path d='M0 0 60 40M60 0 0 40' stroke='#c8102e' stroke-width='3'/><path d='M30 0V40M0 20H60' stroke='#fff' stroke-width='12'/><path d='M30 0V40M0 20H60' stroke='#c8102e' stroke-width='7'/>`,
  US: `<rect width='60' height='40' fill='#fff'/><path d='M0 1.5H60M0 7.7H60M0 13.8H60M0 20H60M0 26.2H60M0 32.3H60M0 38.5H60' stroke='#b22234' stroke-width='3.08'/><rect width='26' height='21.5' fill='#3c3b6e'/><circle cx='6' cy='5.5' r='1.4' fill='#fff'/><circle cx='13' cy='5.5' r='1.4' fill='#fff'/><circle cx='20' cy='5.5' r='1.4' fill='#fff'/><circle cx='9.5' cy='10.8' r='1.4' fill='#fff'/><circle cx='16.5' cy='10.8' r='1.4' fill='#fff'/><circle cx='6' cy='16' r='1.4' fill='#fff'/><circle cx='13' cy='16' r='1.4' fill='#fff'/><circle cx='20' cy='16' r='1.4' fill='#fff'/>`,
  MX: `<rect width='20' height='40' fill='#006847'/><rect x='20' width='20' height='40' fill='#fff'/><rect x='40' width='20' height='40' fill='#ce1126'/><circle cx='30' cy='20' r='4.6' fill='#8b5a2b'/>`,
  ES: `<rect width='60' height='40' fill='#aa151b'/><rect y='10' width='60' height='20' fill='#f1bf00'/><circle cx='18' cy='20' r='4.2' fill='#aa151b'/>`,
  JP: `<rect width='60' height='40' fill='#fff'/><circle cx='30' cy='20' r='10' fill='#bc002d'/>`,
  KR: `<rect width='60' height='40' fill='#fff'/><circle cx='30' cy='20' r='8.5' fill='#cd2e3a'/><path d='M21.5 20 a8.5 8.5 0 0 0 17 0 z' fill='#0047a0'/><rect x='10' y='8' width='7' height='2.5' fill='#111'/><rect x='43' y='29.5' width='7' height='2.5' fill='#111'/>`,
  AU: `<rect width='60' height='40' fill='#00008b'/><rect width='26' height='20' fill='#012169'/><path d='M13 0V20M0 10H26' stroke='#fff' stroke-width='4'/><path d='M13 0V20M0 10H26' stroke='#e4002b' stroke-width='2.1'/><circle cx='43' cy='11' r='2.2' fill='#fff'/><circle cx='49' cy='20' r='1.9' fill='#fff'/><circle cx='42' cy='29' r='2.2' fill='#fff'/><circle cx='13' cy='29' r='3.2' fill='#fff'/>`,
  CA: `<rect width='15' height='40' fill='#d80621'/><rect x='15' width='30' height='40' fill='#fff'/><rect x='45' width='15' height='40' fill='#d80621'/><polygon points='30,9 33.5,18 39,16 35,23 30,31 25,23 21,16 26.5,18' fill='#d80621'/>`,
  CH: `<rect width='60' height='40' fill='#da291c'/><rect x='25.5' y='8' width='9' height='24' fill='#fff'/><rect x='18' y='15.5' width='24' height='9' fill='#fff'/>`,
  IN: `<rect width='60' height='13.4' fill='#ff9933'/><rect y='13.3' width='60' height='13.4' fill='#fff'/><rect y='26.6' width='60' height='13.4' fill='#138808'/><circle cx='30' cy='20' r='4.6' fill='none' stroke='#000080' stroke-width='1.8'/>`,
  AE: `<rect x='15' width='45' height='13.4' fill='#00732f'/><rect x='15' y='13.3' width='45' height='13.4' fill='#fff'/><rect x='15' y='26.6' width='45' height='13.4' fill='#111'/><rect width='15' height='40' fill='#ff0000'/>`,
  EG: `<rect width='60' height='13.4' fill='#ce1126'/><rect y='13.3' width='60' height='13.4' fill='#fff'/><rect y='26.6' width='60' height='13.4' fill='#111'/><circle cx='30' cy='20' r='3.8' fill='#c09300'/>`,
  JO: `<rect width='60' height='13.4' fill='#111'/><rect y='13.3' width='60' height='13.4' fill='#fff'/><rect y='26.6' width='60' height='13.4' fill='#007a3d'/><polygon points='0,0 26,20 0,40' fill='#ce1126'/><circle cx='9' cy='20' r='2.5' fill='#fff'/>`,
  PE: `<rect width='20' height='40' fill='#d91023'/><rect x='20' width='20' height='40' fill='#fff'/><rect x='40' width='20' height='40' fill='#d91023'/>`,
};

export function getCountryFlagDataUrl(country: CountryCode): string {
  const body = COUNTRY_SVG_BODY[country];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='60' height='40' viewBox='0 0 60 40'>${body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function getGroupEmblemDataUrl(colorHex: string): string {
  const safeHex = colorHex || '#6d3df2';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='60' height='40' viewBox='0 0 60 40'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='${safeHex}'/><stop offset='100%' stop-color='#1a103a'/></linearGradient></defs><rect width='60' height='40' fill='url(#g)'/><path d='M0 32 L18 16 L31 26 L44 12 L60 28 L60 40 L0 40 Z' fill='#000' fill-opacity='0.35'/><circle cx='30' cy='18' r='8' fill='${safeHex}' stroke='#fff' stroke-width='2.5'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
