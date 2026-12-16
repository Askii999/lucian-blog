export const scoreUrl = '/audio/just-a-little.mp3';

// Let the browser buffer the opening bars without decoding the whole track.
export function createSoundtrack(onError: () => void) {
  const audio = new Audio();
  let playing = false;
  let request = 0;
  audio.preload = 'auto';
  audio.loop = true;
  audio.onerror = onError;
  audio.src = scoreUrl;

  return {
    update(play: boolean, volume: number, reading: boolean) {
      audio.volume = volume * (reading ? .42 : 1);
      if (play === playing) return;
      playing = play;
      const current = ++request;
      if (!play) {
        audio.pause();
        return;
      }
      // This call must stay synchronous with DIVE IN or the speaker click.
      void audio.play().catch(() => {
        if (current === request) onError();
      });
    },
    dispose() {
      ++request;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    },
  };
}
