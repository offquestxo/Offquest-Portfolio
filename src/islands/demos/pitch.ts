// Thanh Việt's pitch needle, running alone in the browser. The pitch detection and the needle's rules are the
// app's own file (vendor/thanhviet/pitch.ts). Audio is read a frame at a time from an analyser and thrown away:
// nothing is recorded, stored or sent, and nothing is played back.
import t from '../../content/demos/pitch.json';
import { h, svg } from './dom.ts';
import { hzAt, needleFor, type Point, SHAPES, sideOf, type Tone, traceOf } from './shapes.ts';
import type { Mount } from './types.ts';
import { detectPitch } from './vendor/thanhviet/pitch.ts';

const EVERY_MS = 25;
const LISTEN_MS = 5000;
/** A pause this long after a word means the next sound is a new try. */
const NEW_TRY_MS = 600;
const SWEEP = 60; // degrees from the centre to either end

export const mount: Mount = (body) => {
  let tone = t.tones[2]!;
  let ctx: AudioContext | null = null;
  let stream: MediaStream | null = null;
  let source: AudioNode | null = null;
  let tick = 0;
  let limit = 0;
  /** Bumped by every start and stop, so a late permission answer can't open the mic after Stop. */
  let turn = 0;
  let trace: Point[] = [];

  // ---- the picture ----
  const needle = svg('g', { class: 'pn-needle' }, svg('polygon', { points: '100,22 105,100 95,100' }), svg('circle', { cx: 100, cy: 100, r: 7 }));
  const line = svg('path', { class: 'pn-line', d: '' });
  const word = h('p', { className: 'pn-word', lang: 'vi' });
  const name = h('p', { className: 'pn-name' });
  const left = h('span');
  const right = h('span');
  const verdict = h('p', { className: 'pn-verdict' });
  const status = h('p', { className: 'pn-status' });
  status.setAttribute('role', 'status');

  const arc = svg('svg', { viewBox: '0 0 200 112', class: 'pn-dial', 'aria-hidden': 'true', focusable: 'false' },
    svg('path', { class: 'pn-arc', d: 'M 30.7 60 A 80 80 0 0 1 169.3 60' }),
    svg('path', { class: 'pn-centre', d: 'M 85.8 21.3 A 80 80 0 0 1 114.2 21.3' }), needle);
  const plot = svg('svg', { viewBox: '0 0 300 80', class: 'pn-plot', 'aria-hidden': 'true', focusable: 'false', preserveAspectRatio: 'none' }, line);

  const mic = h('button', { type: 'button', className: 'btn btn-primary' }, t.mic);
  const hear = h('button', { type: 'button', className: 'btn btn-ghost' }, t.hear);
  const picks = t.tones.map((x) => {
    const b = h('button', { type: 'button', className: 'pn-tone' }, h('strong', { lang: 'vi' }, x.word), h('span', { lang: 'vi' }, x.vi), h('span', {}, x.en));
    b.addEventListener('click', () => choose(x));
    return b;
  });
  const group = h('div', { className: 'pn-tones' }, ...picks);
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', t.pick);

  body.append(
    h('p', { className: 'dm-label' }, t.pick), group,
    h('div', { className: 'pn-stage' },
      h('div', { className: 'pn-gauge' }, arc, h('div', { className: 'pn-ends' }, left, h('span', { className: 'pn-mid' }, t.centre), right), word, name),
      h('div', { className: 'pn-side' }, plot, verdict, status, h('div', { className: 'dm-buttons' }, mic, hear), h('p', { className: 'dm-small' }, `${t.hint} ${t.hearNote}`))),
  );

  function point(v: number | null): void {
    needle.style.transform = `rotate(${((v ?? 0) * SWEEP).toFixed(1)}deg)`;
    needle.classList.toggle('on', v !== null);
  }
  const words = (v: number): string => ({ left: tone.left, centre: t.centre, right: tone.right })[sideOf(v)];

  function draw(): void {
    const v = needleFor(tone.id as Tone, trace);
    point(v);
    if (v !== null) verdict.textContent = words(v);
    const voiced = trace.filter((p) => p.hz !== null);
    const first = voiced[0];
    if (!first?.hz) { line.setAttribute('d', ''); return; }
    const span = Math.max(900, (trace.at(-1)?.tMs ?? 0) - first.tMs);
    let pen = 'M';
    let d = '';
    for (const p of trace) {
      if (p.hz === null) { pen = 'M'; continue; }
      const st = Math.max(-9, Math.min(9, 12 * Math.log2(p.hz / first.hz)));
      d += `${pen}${(4 + ((p.tMs - first.tMs) / span) * 292).toFixed(1)} ${(40 - st * 4).toFixed(1)}`;
      pen = 'L';
    }
    line.setAttribute('d', d);
  }
  function clear(): void { trace = []; verdict.textContent = ''; status.classList.remove('said'); line.setAttribute('d', ''); point(null); }

  function choose(x: typeof tone): void {
    stop();
    tone = x;
    picks.forEach((b, i) => b.setAttribute('aria-pressed', String(t.tones[i] === x)));
    word.textContent = x.word;
    name.replaceChildren(h('span', { lang: 'vi' }, x.vi), ` · ${x.en}`);
    left.textContent = x.left;
    right.textContent = x.right;
    status.textContent = t.ready;
    clear();
  }

  // ---- sound in: the same loop reads the microphone and the hum ----
  function audio(): AudioContext {
    ctx ??= new AudioContext();
    void ctx.resume();
    return ctx;
  }
  function follow(node: AudioNode, ac: AudioContext): void {
    const ear = ac.createAnalyser();
    ear.fftSize = 2048;
    node.connect(ear);
    source = node;
    const frame = new Float32Array(ear.fftSize);
    const from = performance.now();
    let lastVoice = 0;
    clear();
    tick = window.setInterval(() => {
      ear.getFloatTimeDomainData(frame);
      const hz = detectPitch(frame, ac.sampleRate) as number | null;
      const tMs = performance.now() - from;
      if (hz !== null) {
        if (trace.length && tMs - lastVoice > NEW_TRY_MS) clear();
        lastVoice = tMs;
      }
      if (hz !== null || trace.length) trace.push({ tMs, hz });
      if (hz !== null) draw();
    }, EVERY_MS);
  }
  /** Stops everything and lets go of the microphone. Safe to call at any time. */
  function stop(): void {
    turn++;
    clearInterval(tick);
    clearTimeout(limit);
    source?.disconnect();
    source = null;
    stream?.getTracks().forEach((x) => x.stop());
    stream = null;
    mic.textContent = t.mic;
    mic.setAttribute('aria-pressed', 'false');
  }
  function finish(): void {
    stop();
    const v = needleFor(tone.id as Tone, trace);
    status.textContent = v === null ? t.noVoice : words(v);
    status.classList.toggle('said', v !== null); // announced, but the verdict above already shows it
  }

  async function listen(): Promise<void> {
    stop();
    clear();
    const mine = turn;
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === 'undefined') { status.textContent = t.unsupported; return; }
    const ac = audio(); // inside the press, or iOS keeps it muted
    status.textContent = t.asking;
    mic.textContent = t.stop;
    mic.setAttribute('aria-pressed', 'true');
    let got: MediaStream;
    try {
      got = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      if (mine !== turn) return;
      stop();
      const why = (e as DOMException).name;
      status.textContent = why === 'NotFoundError' ? t.missing : why === 'NotAllowedError' || why === 'SecurityError' ? t.denied : t.unsupported;
      return;
    }
    if (mine !== turn) { got.getTracks().forEach((x) => x.stop()); return; }
    stream = got;
    status.textContent = t.listening;
    follow(ac.createMediaStreamSource(got), ac);
    limit = window.setTimeout(finish, LISTEN_MS);
  }

  function showSilently(id: Tone): void { trace = traceOf(id); draw(); status.textContent = t.noAudio; }
  function hum(): void {
    stop();
    clear();
    const id = tone.id as Tone;
    const { ms } = SHAPES[id];
    status.textContent = t.humming;
    if (typeof AudioContext === 'undefined') { showSilently(id); return; }
    const ac = audio();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    const t0 = ac.currentTime + 0.06;
    gain.gain.setValueAtTime(0, ac.currentTime);
    const steps = Math.round(ms / 10);
    for (let i = 0; i <= steps; i++) {
      const hz = hzAt(id, i / steps);
      const at = t0 + (i * 10) / 1000;
      if (hz !== null) osc.frequency.setValueAtTime(hz, at);
      gain.gain.setTargetAtTime(hz === null || i === steps ? 0 : 0.25, at, 0.006);
    }
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(t0 + ms / 1000 + 0.1);
    follow(gain, ac);
    // The audio may take a moment to start, so its own end decides, not a clock. The clock is only a backstop.
    const mine = turn;
    const end = (): void => {
      if (mine !== turn) return;
      finish();
      if (trace.some((p) => p.hz !== null)) return;
      showSilently(id); // sound is stuck on this device
    };
    osc.onended = end;
    limit = window.setTimeout(end, ms + 3000);
  }

  mic.addEventListener('click', () => { if (mic.getAttribute('aria-pressed') === 'true') finish(); else void listen(); });
  hear.addEventListener('click', hum);
  const hidden = (): void => { if (document.hidden && (stream || mic.getAttribute('aria-pressed') === 'true')) { stop(); status.textContent = t.ready; } };
  document.addEventListener('visibilitychange', hidden);
  addEventListener('pagehide', stop);
  choose(tone);

  return () => {
    stop();
    document.removeEventListener('visibilitychange', hidden);
    removeEventListener('pagehide', stop);
    void ctx?.close();
    ctx = null;
  };
};
