/**
 * Sprite URLs from Pokémon Showdown's HOME-style render set. Entry keys are
 * already Showdown sprite ids, so the URL is a direct lookup. Images are
 * hotlinked at runtime; PokemonCard falls back to a placeholder onError.
 */
const BASE = 'https://play.pokemonshowdown.com/sprites';

export function spriteUrl(key: string, shiny: boolean): string {
  return `${BASE}/${shiny ? 'home-shiny' : 'home'}/${key}.png`;
}

/**
 * Serebii's Pokédex page for a species: lowercase name, accents stripped,
 * spaces and apostrophes (ASCII and typographic — @pkmn/dex spells
 * Farfetch’d with U+2019) removed, other punctuation kept
 * (mr.mime, farfetchd, type:null, ho-oh).
 */
export function serebiiUrl(speciesName: string): string {
  const slug = speciesName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[ '’]/g, '');
  return `https://www.serebii.net/pokemon/${slug}/`;
}
