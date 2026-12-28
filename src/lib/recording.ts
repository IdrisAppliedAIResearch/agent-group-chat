/** What the recognizer on the desktop takes: 16,000 samples a second, one channel, 16 bits each, at most two minutes. */
const RATE = 16_000;
const MOST_SECONDS = 120;
/** Two minutes of uncompressed stereo are smaller. A larger file is too long, and decoding it would only fill the memory. */
const MOST_BYTES = 24 * 1024 * 1024;

/** A WAV file in its simplest form: 44 bytes that describe the sound, then the samples. */
function wav(samples: Int16Array<ArrayBuffer>): Blob {
  const header = new Uint32Array([
    0x46464952, 36 + samples.byteLength, 0x45564157, // "RIFF", the size of the rest, "WAVE"
    0x20746d66, 16, 0x00010001, RATE, RATE * 2, 0x00100002, // "fmt ", its size, plain and mono, samples and bytes a second, 2 bytes of 16 bits
    0x61746164, samples.byteLength, // "data", its size
  ]);
  return new Blob([header, samples], { type: "audio/wav" });
}

/** Browsers take every .webm for a film. One that names only a sound track is a recording. */
export async function isRecording(file: Blob): Promise<boolean> {
  if (file.type !== "video/webm") return file.type.startsWith("audio/");
  const start = await file.slice(0, 4096).text();
  return /A_(?:OPUS|VORBIS)/.test(start) && !/V_(?:VP|AV1|MPEG)/.test(start);
}

/** A recording in the form the recognizer takes. Nothing if it is too long, or if this browser cannot decode it. */
export async function plainRecording(file: Blob): Promise<Blob | null> {
  if (file.size > MOST_BYTES) return null;
  try {
    // Decoding at this rate resamples cleanly. Playing the sound into a second context instead leaves false tones in it.
    const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await file.arrayBuffer());
    if (sound.length === 0 || sound.duration > MOST_SECONDS) return null;
    const samples = new Int16Array(sound.length);
    for (let channel = 0; channel < sound.numberOfChannels; channel += 1) {
      sound.getChannelData(channel).forEach((level, at) => {
        samples[at] += (Math.max(-1, Math.min(1, level)) * 0x7fff) / sound.numberOfChannels;
      });
    }
    return wav(samples);
  } catch {
    return null;
  }
}
