/**
 * Sprite URLs from Pokémon Showdown's HOME-style render set. Entry keys are
 * already Showdown sprite ids, so the URL is a direct lookup. Images are
 * hotlinked at runtime; PokemonCard falls back to a placeholder onError.
 */
const BASE = 'https://play.pokemonshowdown.com/sprites';

export function spriteUrl(key: string, shiny: boolean): string {
  return `${BASE}/${shiny ? 'home-shiny' : 'home'}/${key}.png`;
}
