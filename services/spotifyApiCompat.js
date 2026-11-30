/**
 * Compatibility helpers for Spotify's 2026 Web API responses.
 * Pure functions so metadata error states can be tested without Telegram/API access.
 */
export function getSpotifyPlaylistTracks(playlist, fallbackUrl = '') {
  // 2026: items.items[].item; older API: tracks.items[].track.
  const entries = playlist?.items?.items ?? playlist?.tracks?.items;
  if (!Array.isArray(entries)) return null; // API did not expose playlist contents.
  return entries
    .map(entry => entry?.item ?? entry?.track)
    .filter(track =>
      track?.type !== 'episode' &&
      typeof track?.name === 'string' &&
      typeof track?.id === 'string' &&
      Array.isArray(track?.artists) && track.artists.length > 0 &&
      Number.isFinite(track?.duration_ms)
    )
    .map((track, index) => ({
      index,
      title: track.name,
      artist: track.artists.map(artist => artist.name).filter(Boolean).join(', '),
      duration: Math.round(track.duration_ms / 1000),
      thumbnail: track.album?.images?.[0]?.url,
      searchQuery: `${track.artists[0]?.name} - ${track.name}`,
      originalUrl: track.external_urls?.spotify || fallbackUrl,
      spotifyTrackId: track.id,
      isrc: track.external_ids?.isrc || null
    }));
}

export function getSpotifyErrorMessage(error) {
  if (error?.message === 'SPOTIFY_PLAYLIST_ITEMS_UNAVAILABLE') {
    return '❌ Spotify не предоставляет состав этого плейлиста через API. Попробуйте ссылку на отдельный трек.';
  }
  if (error?.status === 429) {
    return error.reason === 'QUOTA_EXCEEDED'
      ? '⏳ Spotify временно ограничил запросы: исчерпана квота API. Попробуйте позже.'
      : '⏳ Spotify временно ограничил количество запросов. Попробуйте позже.';
  }
  if (error?.status === 403) {
    return '❌ Spotify отказал в доступе к данным. Проверяем настройки Spotify API.';
  }
  if (error?.status === 401 || /^Spotify auth failed:/.test(error?.message || '')) {
    return '❌ Не удалось авторизоваться в Spotify API. Проверяем подключение.';
  }
  if (error?.status === 404) {
    return '❌ Spotify не нашел этот трек или плейлист. Проверьте ссылку.';
  }
  return '❌ Ошибка при обработке Spotify ссылки. Попробуйте позже.';
}
