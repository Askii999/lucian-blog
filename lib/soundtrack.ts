export const scoreUrl = '/__local/score';

async function loadTrack(context: AudioContext, signal: AbortSignal) {
  const response = await fetch(scoreUrl, { signal });
  if (!response.ok || !response.body) throw new Error('Missing preview soundtrack');
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  return context.decodeAudioData(await new Response(stream).arrayBuffer());
}

// Leave a short lead-in so the attack of the first piano note stays intact.
function firstNote(buffer: AudioBuffer) {
  const limit = Math.min(buffer.length, buffer.sampleRate * 2);
  let first = limit;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < first; i++) {
      if (Math.abs(samples[i]) > .001) {
        first = i;
        break;
      }
    }
  }
  return first < limit ? Math.max(0, first / buffer.sampleRate - .02) : 0;
}

// One clock for the entire session. Suspending it preserves the exact position
// across pauses and hidden tabs, including a pause while the track is decoding.
export function createSoundtrack(onError: () => void) {
  const context = new AudioContext();
  const gain = context.createGain();
  gain.gain.value = 0;
  gain.connect(context.destination);
  const controller = new AbortController();
  let suspend: ReturnType<typeof setTimeout> | undefined;
  let source: AudioBufferSourceNode | undefined;
  let offset = 0;
  let started = false;
  let audible = false;
  let level = 0;

  function fail() {
    if (!controller.signal.aborted) onError();
  }

  function fade(value: number, seconds: number) {
    gain.gain.setTargetAtTime(value, context.currentTime, seconds / 4);
  }

  function start() {
    if (!source || started || !audible) return;
    gain.gain.cancelScheduledValues(context.currentTime);
    gain.gain.setValueAtTime(level, context.currentTime);
    source.start(0, offset);
    started = true;
  }

  void loadTrack(context, controller.signal).then(buffer => {
    if (controller.signal.aborted) return;
    offset = firstNote(buffer);
    source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    start();
  }).catch(fail);

  return {
    update(playing: boolean, volume: number, reading: boolean) {
      level = volume * (reading ? .42 : 1);
      const changed = audible !== playing;
      audible = playing;
      clearTimeout(suspend);
      if (audible) {
        if (changed) void context.resume().catch(fail);
        if (started) fade(level, changed ? .12 : .24);
        else start();
      } else {
        fade(0, .22);
        suspend = setTimeout(() => void context.suspend().catch(fail), 280);
      }
    },
    dispose() {
      controller.abort();
      clearTimeout(suspend);
      void context.close();
    },
  };
}
