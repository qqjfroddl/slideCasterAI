
// Decodes a base64 string into a Uint8Array
export function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Decodes raw PCM data (Int16) into an AudioBuffer
export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      // Convert Int16 to Float32 (-1.0 to 1.0)
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export interface AudioPlayer {
    stop: () => void;
    promise: Promise<void>;
}

export const playAudioData = (base64String: string, onStart?: (duration: number) => void): AudioPlayer => {
  let isStopped = false;
  let audioContext: AudioContext | null = null;
  let source: AudioBufferSourceNode | null = null;

  const promise = new Promise<void>(async (resolve, reject) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContext = new AudioContextClass({ sampleRate: 24000 });
      
      const audioBytes = decodeBase64(base64String);
      const audioBuffer = await decodeAudioData(audioBytes, audioContext);
      
      if (isStopped) {
          audioContext.close();
          resolve();
          return;
      }

      if (onStart) {
          onStart(audioBuffer.duration);
      }

      source = audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContext.destination);
      source.start(0);

      source.onended = () => {
        if (audioContext && audioContext.state !== 'closed') {
            source?.disconnect();
            audioContext.close();
        }
        resolve();
      };

    } catch (e) {
      console.error("Error playing audio:", e);
      reject(e);
    }
  });

  const stop = () => {
      isStopped = true;
      try {
          if (source) source.stop();
          if (audioContext && audioContext.state !== 'closed') audioContext.close();
      } catch (e) {
          // Ignore errors during stop
      }
  };

  return { stop, promise };
};
