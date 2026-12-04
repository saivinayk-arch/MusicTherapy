import React, { createContext, useContext, useEffect, useCallback, useMemo, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';

const PlayerContext = createContext({ currentId: null, playing: false, toggle: () => {}, stop: () => {} });

// Where to send the user when a track has no playable 30s preview
const externalUrl = (track) => {
  const uri = track.spotify_uri || '';
  if (uri.startsWith('http')) return uri;
  const id = track.spotify_track_id || '';
  if (id && !id.startsWith('mock_') && !id.startsWith('itunes_')) return `https://open.spotify.com/track/${id}`;
  return null;
};

// One shared audio player so only one track plays at a time across screens
export function PlayerProvider({ children }) {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [currentId, setCurrentId] = useState(null);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  useEffect(() => {
    if (status.didJustFinish) setCurrentId(null);
  }, [status.didJustFinish]);

  const stop = useCallback(() => {
    try { player.pause(); } catch (e) {}
    setCurrentId(null);
  }, [player]);

  const toggle = useCallback((track) => {
    const id = track.spotify_track_id;
    try {
      if (currentId === id) {
        if (status.playing) player.pause(); else player.play();
        return;
      }
      if (track.preview_url) {
        player.replace({ uri: track.preview_url });
        player.play();
        setCurrentId(id);
        return;
      }
    } catch (e) {
      Alert.alert('Playback error', 'Could not play this preview.');
      return;
    }
    const url = externalUrl(track);
    if (url) Linking.openURL(url).catch(() => {});
    else Alert.alert('No preview available', 'This track has no playable preview.');
  }, [currentId, status.playing, player]);

  const value = useMemo(() => ({ currentId, playing: status.playing, toggle, stop }), [currentId, status.playing, toggle, stop]);
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export const usePlayer = () => useContext(PlayerContext);
