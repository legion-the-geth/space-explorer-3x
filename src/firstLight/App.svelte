<script lang="ts">
  import { onMount } from 'svelte';
  import { SeededRandom } from '../game/generation/SeededRandom';
  import { firstLight, measurementsFor } from '../simulation/firstLight';
  import { observe, type Relief, type Target } from './scene';
  import CloudPanel from './CloudPanel.svelte';
  import {
    cottonClouds,
    referenceClouds,
    secondProfile,
    type CloudDeck,
    type CloudProfile,
  } from './cloudSettings';
  import { isGiantView } from './views';

  const params = new URLSearchParams(location.search);
  const forceWebGL = params.has('webgl');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let playing = $state(!reduced.matches && !params.has('still'));
  let tuning = $state(params.has('clouds'));
  let selected = $state<CloudDeck>('banks');
  const preset = params.get('profil');
  let profile = $state.raw(
    preset === 'coton' ? cottonClouds : preset === '2' ? secondProfile : referenceClouds
  );
  const initialRelief = params.get('relief');
  let relief = $state<Relief>(
    initialRelief === 'adaptatif' || initialRelief === 'enveloppe' ? initialRelief : 'actuel'
  );
  let previousRelief: Relief = 'enveloppe';
  let diameter = $state(0);
  let scale = $state(1);
  let limb = $state(params.get('limbe') !== '0');
  const view = params.get('vue');
  const seconds = Number(params.get('t') ?? 0);

  function setRelief(next: Relief, withLimb = limb) {
    if (relief !== 'actuel') previousRelief = relief;
    relief = next;
    limb = withLimb;
    scene?.setRelief(next, withLimb);
  }

  function setProfile(next: CloudProfile) {
    profile = next;
    scene?.setCloudProfile(next);
  }
  // mode=0, 1 or 2 opens on Base, Couches or Ombres.
  const openingMode = ['0', '1', '2'].indexOf(params.get('mode') ?? '');
  let weather = $state(openingMode < 0 ? 2 : openingMode);
  const modes = ['Base', 'Couches', 'Ombres'];
  let canvas: HTMLCanvasElement;
  let sky: HTMLCanvasElement;
  let scene: ReturnType<typeof observe> | undefined;
  let backend = $state('');
  let error = $state('');
  let hidden = $state(false);
  let target = $state<Target>('giant');
  const { giant, ice } = firstLight.bodies;
  const targets: Target[] = ['giant', 'ice'];
  const names = { giant: 'Auréon', ice: 'Iska' };
  const kinds = { giant: 'Géante annelée', ice: 'Lune glacée' };
  const labels = { giant: 'FL-01 d', ice: 'FL-01 d I' };
  let body = $derived(firstLight.bodies[target]);
  let measurements = $derived(measurementsFor(target));
  const { format } = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });

  function focus(id: Target) {
    target = id;
    scene?.focus(id);
  }

  function setWeather(mode: number, animate: boolean) {
    weather = mode;
    playing = animate;
    scene?.setWeather(mode, animate);
  }

  function reduceMotion() {
    if (reduced.matches) setWeather(weather, false);
  }

  function keyboard(event: KeyboardEvent) {
    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
    if (event.key.toLowerCase() === 'h') hidden = !hidden;
    if (event.key === 'Escape') {
      if (hidden) hidden = false;
      else if (tuning && target === 'giant') tuning = false;
      else focus('giant');
    }
  }

  onMount(() => {
    const ctx = sky.getContext('2d');
    const random = new SeededRandom(firstLight.seed + ':sky');
    if (ctx) {
      for (let i = 0; i < 980; i++) {
        const intensity = random.random() ** 5;
        ctx.fillStyle = `rgba(205,226,255,${0.17 + intensity * 0.81})`;
        ctx.beginPath();
        ctx.arc(
          random.random() * sky.width,
          random.random() * sky.height,
          0.45 + intensity * 0.95,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    try {
      scene = observe(
        canvas,
        forceWebGL,
        (value) => {
          backend = value;
          if (profile !== referenceClouds) scene?.setCloudProfile(profile);
          if (Number.isFinite(seconds) && seconds) scene?.setPhase(seconds);
          scene?.setRelief(relief, limb);
          setWeather(weather, playing);
        },
        (message) => (error = message),
        (pixels, factor) => {
          diameter = pixels;
          scale = factor;
        }
      );
      if (isGiantView(view)) scene.setView(view);
      else if (view) console.warn('First Light · vue inconnue', view);
    } catch (reason) {
      console.error(reason);
      error = 'Impossible de démarrer la vue 3D dans ce navigateur.';
    }
    reduced.addEventListener('change', reduceMotion);
    return () => {
      reduced.removeEventListener('change', reduceMotion);
      scene?.dispose();
    };
  });
</script>

<svelte:window onkeydown={keyboard} />
<main>
  <canvas bind:this={sky} width="2400" height="1350" aria-hidden="true"></canvas>
  <canvas bind:this={canvas} aria-label="Vue orbitale de la géante et de sa lune"></canvas>
  {#if error}
    <p role="alert">
      {error}
      {#if !forceWebGL}<a href="?webgl">Réessayer avec WebGL 2</a>{/if}
    </p>
  {:else if !backend}
    <p role="status">Préparation des surfaces…</p>
  {:else if !hidden}
    <header>
      <svg
        viewBox="0 0 42 42"
        width="38"
        height="38"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
      >
        <circle cx="21" cy="21" r="13" /><ellipse
          cx="21"
          cy="21"
          rx="22"
          ry="5"
          transform="rotate(-32 21 21)"
        /><circle cx="32" cy="9" r="2" fill="currentColor" />
      </svg>
      First Light
      <small>{backend}</small>
    </header>
    {#if !tuning || target === 'ice'}
      <aside aria-live="polite">
        <div class="eyebrow"><span></span> Système d’arrivée</div>
        <h1>{names[target]}</h1>
        <div class="code">{labels[target]} · {kinds[target]}</div>
        <dl>
          <dt>Corps parent</dt>
          <dd>{target === 'giant' ? 'Étoile FL-01' : names.giant}</dd>
          <dt>Distance</dt>
          <dd>
            {target === 'giant'
              ? format(giant.orbit.distanceAu) + ' UA'
              : format(ice.orbit.distanceKm) + ' km'}
          </dd>
          <dt>Rayon</dt>
          <dd>{format(body.radiusEarth)} R⊕</dd>
          <dt>Masse</dt>
          <dd>{format(body.massEarth)} M⊕</dd>
          <dt>Période orbitale <sup>*</sup></dt>
          <dd>{format(measurements.periodDays)} j</dd>
          <dt>Gravité <sup>*</sup></dt>
          <dd>{format(measurements.gravityMps2)} m/s²</dd>
        </dl>
        <div class="note"><sup>*</sup> Valeurs calculées</div>
      </aside>
    {/if}
    <footer>
      <nav aria-label="Cible de l’observation">
        {#each targets as id (id)}
          <button aria-pressed={target === id} onclick={() => focus(id)}>
            <svg
              viewBox="0 0 30 30"
              width="26"
              height="26"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              {#if id === 'giant'}
                <circle cx="15" cy="15" r="9" /><ellipse
                  cx="15"
                  cy="15"
                  rx="15"
                  ry="3"
                  transform="rotate(-25 15 15)"
                />
              {:else}
                <circle cx="15" cy="15" r="8" /><path
                  d="M12 7.6Q24 14 12 22.4A8 8 0 0 0 12 7.6"
                  fill="currentColor"
                />
              {/if}
            </svg>
            {id === 'giant' ? 'Géante' : 'Lune'}
          </button>
        {/each}
        <button
          aria-label="Réinitialiser la caméra"
          title="Réinitialiser la caméra"
          onclick={() => focus(target)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            aria-hidden="true"><path d="M4 10a8 8 0 1 1 1.4 7M4 4v6h6" /></svg
          >
        </button>
      </nav>
      {#if target === 'giant'}
        <div class="weather" role="group" aria-label="Atmosphère de la géante">
          {#each modes as mode, index (mode)}
            <button aria-pressed={weather === index} onclick={() => setWeather(index, playing)}
              >{mode}</button
            >
          {/each}
          <button
            aria-pressed={relief !== 'actuel'}
            title="Bancs et voile en relief dans une enveloppe, à la manière de Nérée"
            onclick={() => setRelief(relief === 'actuel' ? previousRelief : 'actuel')}
            >Relief</button
          >
          <button
            aria-pressed={limb}
            disabled={relief === 'actuel' || !weather}
            title="Laisser les crêtes dépasser du disque"
            onclick={() => setRelief(relief, !limb)}>Limbe</button
          >
          <button class="motion" disabled={!weather} onclick={() => setWeather(weather, !playing)}>
            {playing && weather ? 'Pause' : 'Animer'}
          </button>
          <button
            aria-expanded={tuning}
            aria-controls="cloud-panel"
            onclick={() => (tuning = !tuning)}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              stroke="currentColor"
              fill="none"
              aria-hidden="true"
            >
              <path d="M1 5h3m4 0h7M1 11h7m4 0h3" /><circle cx="6" cy="5" r="2" /><circle
                cx="10"
                cy="11"
                r="2"
              />
            </svg>
            <span>Nuages</span>
          </button>
        </div>
      {/if}
      <div class="help">Glisser pour tourner <i></i> Molette pour zoomer</div>
      <button onclick={() => (hidden = true)}><kbd>H</kbd> Masquer l’interface</button>
    </footer>
    {#if tuning && target === 'giant'}
      <CloudPanel
        {profile}
        {selected}
        {relief}
        {diameter}
        {scale}
        ondiameter={(pixels) => scene?.setDiameter(pixels)}
        onrelief={setRelief}
        visible={weather > 0}
        onchange={setProfile}
        onselect={(id) => (selected = id)}
        onclose={() => (tuning = false)}
      />
    {/if}
  {/if}
</main>

<style>
  main {
    position: fixed;
    inset: 0;
    color: #f4f4ef;
    background: radial-gradient(ellipse at 42% 42%, #0d141f, #03060b 66%, #020408);
    font:
      14px system-ui,
      sans-serif;
    --cyan: #92e4ec;
    --space: clamp(24px, 3.3vw, 72px);
  }
  canvas {
    position: absolute;
    width: 100%;
    height: 100%;
  }
  canvas + canvas {
    cursor: grab;
  }
  canvas + canvas:active {
    cursor: grabbing;
  }
  header,
  footer {
    position: absolute;
    left: 0;
    right: 0;
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 26px var(--space);
  }
  header {
    top: 0;
    font-size: 14px;
    font-weight: 550;
    letter-spacing: 0.29em;
    text-transform: uppercase;
    background: linear-gradient(#02050999, transparent);
    pointer-events: none;
  }
  header svg {
    color: var(--cyan);
  }
  small {
    margin-left: auto;
    text-transform: none;
    letter-spacing: 0.08em;
    color: #b5c7d4;
    font: 12px monospace;
  }
  aside {
    position: absolute;
    right: 5%;
    top: 48%;
    transform: translateY(-50%);
    width: clamp(270px, 23vw, 410px);
    pointer-events: none;
    text-shadow: 0 2px 6px #000;
  }
  aside::before {
    content: '';
    position: absolute;
    inset: -18% -28%;
    z-index: -1;
    background: radial-gradient(ellipse, #020509ed 5%, #02050999 48%, transparent 73%);
  }
  .eyebrow,
  .code {
    font: 12px monospace;
    color: var(--cyan);
    text-transform: uppercase;
    letter-spacing: 0.16em;
  }
  .eyebrow {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .eyebrow span {
    width: 26px;
    height: 1px;
    background: currentColor;
  }
  h1 {
    font-size: clamp(28px, 2.4vw, 48px);
    line-height: 1.15;
    font-weight: 380;
    letter-spacing: -0.04em;
    margin: 18px 0 9px;
  }
  .code {
    color: #b4bfca;
    text-transform: none;
  }
  dl {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 16px;
    border-block: 1px solid #8ca3b34d;
    padding: 22px 0;
    margin: 26px 0 14px;
  }
  dd {
    margin: 0;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  dt,
  .note,
  .help {
    color: #b4bfca;
  }
  sup {
    color: var(--cyan);
    font-size: 12px;
    vertical-align: baseline;
  }
  .note,
  .help {
    font-size: 12px;
  }
  footer {
    bottom: 0;
    background: linear-gradient(transparent, #01050ada);
    gap: 30px;
  }
  nav,
  .weather {
    display: flex;
    gap: 5px;
  }
  .weather button {
    padding-inline: 10px;
    height: 36px;
  }
  .motion {
    justify-content: center;
    min-width: 70px;
  }
  .motion:disabled {
    opacity: 0.45;
  }
  button {
    display: flex;
    gap: 9px;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    background: #060b12b8;
    border: 1px solid #aec5ce50;
    border-radius: 4px;
    padding: 0 15px;
    height: 44px;
    color: #c6d5dc;
    font: 13px system-ui;
  }
  button:hover,
  button[aria-expanded='true'],
  button[aria-pressed='true'] {
    border-color: var(--cyan);
    color: var(--cyan);
    background: #10252be6;
  }
  button:focus-visible {
    outline: 2px solid white;
    outline-offset: 3px;
  }
  footer > button {
    margin-left: auto;
    background: none;
    border-color: transparent;
    padding-inline: 0;
  }
  kbd {
    border: 1px solid #aebbbe80;
    border-radius: 3px;
    padding: 2px 6px;
  }
  i {
    display: inline-block;
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background: #a5c1cb;
    margin: 2px 8px;
  }
  a {
    display: block;
    color: white;
    margin-top: 1em;
  }
  p[role='alert'] {
    background: #03060be6;
    padding: 24px;
  }
  p {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    color: var(--cyan);
  }
  @media (max-width: 1320px) {
    .help {
      display: none;
    }
  }
  @media (max-aspect-ratio: 5/4), (max-width: 760px) {
    aside {
      right: var(--space);
      top: auto;
      bottom: 95px;
      transform: none;
      width: min(290px, 82vw);
      font-size: 12px;
    }
    dl {
      gap: 6px;
      padding: 10px 0;
      margin: 10px 0;
    }
    header,
    footer {
      padding: 14px 18px;
      gap: 8px;
    }
    h1 {
      font-size: 24px;
      margin: 6px 0;
    }
    button {
      padding: 0 8px;
      gap: 4px;
    }
    footer > button {
      font-size: 0;
    }
  }
  @media (max-width: 950px) {
    footer {
      gap: 8px;
    }
    footer > button {
      font-size: 0;
    }
    kbd {
      font-size: 12px;
    }
  }
  @media (max-width: 820px) {
    .weather {
      position: absolute;
      bottom: 69px;
      left: 18px;
    }
    .weather button {
      padding-inline: 6px;
    }
    .weather svg {
      display: none;
    }
    .motion {
      min-width: 60px;
    }
    main:has(.weather) aside {
      bottom: 121px;
    }
  }
  @media (max-width: 470px) {
    .weather {
      right: 18px;
      flex-wrap: wrap;
      justify-content: center;
    }
    main:has(.weather) aside {
      bottom: 160px;
    }
  }
  @media (max-width: 370px) {
    .weather {
      gap: 3px;
      left: 8px;
    }
    .weather button {
      padding-inline: 4px;
      font-size: 12px;
    }
    .motion {
      min-width: 52px;
    }
  }
  @media (max-height: 560px) {
    aside {
      zoom: 0.8;
      bottom: 75px;
      top: auto;
      transform: none;
    }
    header,
    footer {
      padding-block: 8px;
    }
  }
</style>
