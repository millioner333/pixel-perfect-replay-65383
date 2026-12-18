/* Decode once, store compressed frames, and keep scrubbing independent of video seeking. */
importScripts('/vendor/mp4box.all.min.js');
// Start every download immediately; decode serially to bound decoder memory.
self.onmessage = async ({ data: { clips } }) => {
  const downloads = Object.entries(clips).map(([key, url]) => ({
    key,
    result: fetch(url, { mode: 'cors' }).then(response => {
      if (!response.ok) throw new Error(`Film request failed: ${response.status}`);
      return response.arrayBuffer();
    }).then(buffer => ({ buffer }), error => ({ error }))
  }));
  for (const { key, result } of downloads) {
    const downloaded = await result;
    if (downloaded.error) self.postMessage({ key, error: String(downloaded.error) });
    else await decodeFilm(key, downloaded.buffer);
  }
};
async function decodeFilm(key, buffer) {
  try {
    if (!self.VideoDecoder) throw new Error('WebCodecs unavailable');
    const file = MP4Box.createFile();
    const samples = [];
    let track;
    file.onReady = info => {
      track = info.videoTracks[0];
      file.setExtractionOptions(track.id, null, { nbSamples: 1000 });
      file.start();
    };
    file.onSamples = (_id, _user, batch) => samples.push(...batch);
    buffer.fileStart = 0;
    file.appendBuffer(buffer);
    file.flush();
    if (!track || !samples.length) throw new Error('No video samples');
    const entry = file.getTrackById(track.id).mdia.minf.stbl.stsd.entries[0];
    const stream = new DataStream(undefined, 0, DataStream.BIG_ENDIAN);
    entry.avcC.write(stream);
    const description = new Uint8Array(stream.buffer, 8);
    const canvas = new OffscreenCanvas(1600, 900);
    const ctx = canvas.getContext('2d');
    let chain = Promise.resolve();
    let decodeError;
    const decoder = new VideoDecoder({
      output(frame) {
        chain = chain.then(async () => {
          const i = Math.round(frame.timestamp / 1e6 * 25);
          ctx.drawImage(frame, 0, 0, 1600, 900);
          frame.close();
          const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: .9 });
          self.postMessage({ key, i, blob });
        });
      },
      error(error) { decodeError = error; }
    });
    decoder.configure({ codec: track.codec, codedWidth: track.video.width, codedHeight: track.video.height, description });
    for (const sample of samples) {
      decoder.decode(new EncodedVideoChunk({ type: sample.is_sync ? 'key' : 'delta', timestamp: sample.cts / sample.timescale * 1e6, duration: sample.duration / sample.timescale * 1e6, data: sample.data }));
    }
    await decoder.flush();
    await chain;
    decoder.close();
    if (decodeError) throw decodeError;
    self.postMessage({ key, done: true });
  } catch (error) { self.postMessage({ key, error: String(error) }); }
}
