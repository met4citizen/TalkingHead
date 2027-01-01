// Run with Node.js 22+ using node --test tests/speech-queue.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { TalkingHead } from '../modules/talkinghead.mjs';
import { LipsyncEn } from '../modules/lipsync-en.mjs';

const response = { status: 200, json: async () => ({ audioContent: 'AA==', timepoints: [] }) };

// Exercise the speech queue without a renderer, a TTS service or an audio device.
class TestHead extends TalkingHead {
  constructor(t) {
    super(null, { avatarOnly: true, lipsyncLang: 'en', lipsyncModules: [] });
    this.avatar = {};
    this.armature = {};
    this.morphs = [];
    this.lipsync.en = new LipsyncEn();
    this.started = [];
    const started = this.started;
    this.audioCtx = {
      currentTime: 0,
      decodeAudioData: async () => ({ duration: 1 }),
      createBufferSource: () => ({
        playbackRate: {}, connect() {}, disconnect() {}, stop() {},
        start() { started.push(this.buffer); }
      })
    };
    t.mock.method(globalThis, 'fetch', async () => response);
  }

  initAudioGraph() {}
  lookAtCamera() {}
  speakWithHands() {}
}

test('stopSpeaking during fetch discards the late response', async t => {
  const head = new TestHead(t);
  const request = Promise.withResolvers();
  // Let the response arrive even if the caller aborted the request.
  fetch.mock.mockImplementationOnce(() => request.promise);
  head.speakText('old', null, () => {});
  head.stopSpeaking();
  request.resolve(response);
  await setImmediate();

  assert.equal(head.started.length, 0);
  assert.equal(head.animQueue.length, 0);
  assert.equal(head.isSpeaking, false);
  assert.equal(fetch.mock.calls[0].arguments[1].signal.aborted, true);
});

test('a late decode cannot add audio or replace subtitles after a restart', async t => {
  const head = new TestHead(t);
  const decode = Promise.withResolvers();
  const decoder = t.mock.method(head.audioCtx, 'decodeAudioData');
  decoder.mock.mockImplementationOnce(() => decode.promise);
  head.speakText('old', null, () => {});
  await setImmediate();
  assert.equal(decoder.mock.callCount(), 1);

  head.stopSpeaking();
  const subtitles = () => {};
  head.speakText('new', null, subtitles);
  await setImmediate();
  decode.resolve({ duration: 2 });
  await setImmediate();

  assert.deepEqual(head.started, [{ duration: 1 }]);
  assert.equal(head.audioPlaylist.length, 0);
  assert.equal(head.onSubtitles, subtitles);
  assert.ok(head.animQueue.some(x => x.template.name === 'viseme'));
  assert.ok(head.animQueue.some(x => x.vs.subtitles?.[0] === 'new'));
});

test('a failed TTS request cannot mark a new stream as idle', async t => {
  const head = new TestHead(t);
  const request = Promise.withResolvers();
  fetch.mock.mockImplementationOnce(() => request.promise);
  head.speakText('old');
  head.streamWorkletNode = { context: head.audioCtx, port: { postMessage() {} }, numberOfOutputs: 1 };
  await head.streamStart();
  head.streamAudio({ audio: new Int16Array(16) });
  request.reject(new Error('late TTS failure'));
  await setImmediate();

  assert.equal(head.isSpeaking, true);
  assert.equal(head.stateName, 'speaking');
});

test('uninterrupted speech advances to the next sentence after a break', async t => {
  const head = new TestHead(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  head.speakText('One. Two.');
  await setImmediate();
  assert.equal(head.started.length, 1);
  head.audioSpeechSource.onended();
  t.mock.timers.tick(100);
  await setImmediate();
  assert.equal(head.started.length, 2);
  head.audioSpeechSource.onended();
  t.mock.timers.tick(100);
  t.mock.timers.tick(1000);
  assert.equal(head.isSpeaking, false);
});

test('stopping while the audio context resumes prevents playback', async t => {
  const head = new TestHead(t);
  const resume = Promise.withResolvers();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  head.audioCtx.state = 'suspended';
  head.audioCtx.resume = () => resume.promise;
  head.speakText('old');
  await setImmediate();
  assert.equal(head.isAudioPlaying, true);
  head.stopSpeaking();
  resume.resolve();
  await setImmediate();
  assert.equal(head.started.length, 0);
});

for (const stage of ['playback', 'break']) {
  test('stopping during ' + stage + ' leaves the next queue intact', async t => {
    const head = new TestHead(t);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    head.speakText('old');
    await setImmediate();
    const source = head.audioSpeechSource;
    if (stage === 'break') source.onended();
    head.stopSpeaking();
    head.speakText('new');
    const pending = head.speechQueue.slice();
    if (stage === 'playback') source.onended?.();
    else t.mock.timers.tick(100);
    assert.deepEqual(head.speechQueue, pending);
  });
}
