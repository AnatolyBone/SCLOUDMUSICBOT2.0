import test from 'node:test';
import assert from 'node:assert/strict';
import { getSpotifyPlaylistTracks, getSpotifyErrorMessage } from '../services/spotifyApiCompat.js';

const track = {
  id: 'trackA', type: 'track', name: 'Песня',
  artists: [{ name: 'Автор' }], duration_ms: 205000,
  album: { images: [{ url: 'cover' }] },
  external_urls: { spotify: 'https://open.spotify.com/track/trackA' },
  external_ids: { isrc: 'RU-123' }
};

test('parses Spotify 2026 playlist items and keeps track identity', () => {
  const result = getSpotifyPlaylistTracks({
    items: { items: [{ item: track }, { item: { ...track, id: 'ep', type: 'episode' } }] }
  });
  assert.equal(result.length, 1);
  assert.deepEqual(result[0], {
    index: 0, title: 'Песня', artist: 'Автор', duration: 205,
    thumbnail: 'cover', searchQuery: 'Автор - Песня',
    originalUrl: 'https://open.spotify.com/track/trackA',
    spotifyTrackId: 'trackA', isrc: 'RU-123'
  });
});

test('accepts legacy playlist.tracks.items[].track', () => {
  assert.equal(getSpotifyPlaylistTracks({ tracks: { items: [{ track }] } })[0].spotifyTrackId, 'trackA');
});

test('distinguishes unavailable playlist contents from empty playlist', () => {
  assert.equal(getSpotifyPlaylistTracks({ name: 'Restricted playlist' }), null);
  assert.deepEqual(getSpotifyPlaylistTracks({ items: { items: [] } }), []);
});

test('reports Spotify quota and permission errors without claiming a download succeeded', () => {
  assert.match(getSpotifyErrorMessage({ status: 429, reason: 'QUOTA_EXCEEDED' }), /квота/i);
  assert.match(getSpotifyErrorMessage({ status: 403 }), /доступе/i);
  assert.match(getSpotifyErrorMessage({ status: 401 }), /авторизоваться/i);
  assert.match(getSpotifyErrorMessage({ message: 'SPOTIFY_PLAYLIST_ITEMS_UNAVAILABLE' }), /плейлиста/i);
});
