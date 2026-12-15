<script lang="ts">
  import { Color } from 'three/webgpu';
  import {
    altitudeLimits,
    cottonClouds,
    higherClouds,
    referenceClouds,
    secondProfile,
    type CloudDeck,
    type CloudLayer,
    type CloudProfile,
  } from './cloudSettings';

  import type { Relief } from './scene';

  let {
    profile,
    relief,
    diameter,
    scale,
    ondiameter,
    onrelief,
    selected,
    onchange,
    onselect,
    onclose,
    visible,
  }: {
    profile: CloudProfile;
    relief: Relief;
    diameter: number;
    scale: number;
    ondiameter: (pixels: number) => void;
    onrelief: (mode: Relief) => void;
    selected: CloudDeck;
    onchange: (next: CloudProfile) => void;
    onselect: (id: CloudDeck) => void;
    onclose: () => void;
    visible: boolean;
  } = $props();

  const names = { banks: 'Bancs bas', veil: 'Voile haut' };
  const ids = ['banks', 'veil'] as const;
  const height = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1 });
  const ratio = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  function shownAltitude(value: number) {
    return height.format(Math.round(value * scale * 10) / 100);
  }
  let layer = $derived(profile[selected]);
  let limits = $derived(altitudeLimits(profile, selected));
  function adjust(key: keyof CloudLayer, value: number) {
    onchange({ ...profile, [selected]: { ...layer, [key]: value } });
  }

  type Tint = keyof CloudProfile['palette'];
  function recolor(key: Tint, hex: string) {
    const original = referenceClouds.palette[key];
    const color = hex === '#' + original.getHexString() ? original : new Color(hex);
    onchange({ ...profile, palette: { ...profile.palette, [key]: color } });
  }
</script>

{#snippet picker(key: Tint, title: string)}
  {@const hex = '#' + profile.palette[key].getHexString()}
  <label class="picker">
    <input
      type="color"
      aria-label={title}
      value={hex}
      oninput={(event) => recolor(key, event.currentTarget.value)}
    />
    <span>{title}</span>
    <output>{hex.toUpperCase()}</output>
  </label>
{/snippet}

{#snippet slider(key: keyof CloudLayer, title: string, min = 0, max = 100)}
  {@const altitude = key === 'base' || key === 'top'}
  {@const value = (altitude ? height.format(layer[key] / 10) : layer[key]) + ' %'}
  <label>
    <span>{title}</span><output>{value}</output>
    <input
      type="range"
      {min}
      {max}
      step="1"
      value={layer[key]}
      aria-label={title}
      aria-valuetext={value}
      oninput={(event) => adjust(key, event.currentTarget.valueAsNumber)}
    />
  </label>
{/snippet}

<section id="cloud-panel" aria-label="Réglages des nuages">
  <div class="heading">
    <span>FL-01 d　/　Atmosphère</span>
    <button class="close" aria-label="Fermer les réglages" onclick={onclose}>×</button>
  </div>
  <div class="projection">
    <strong>Diamètre du globe</strong><output>{diameter} px</output>
  </div>
  <div class="choices">
    {#each [700, 500, 280] as pixels (pixels)}
      <button aria-pressed={pixels === diameter} onclick={() => ondiameter(pixels)}
        >{pixels} px</button
      >
    {/each}
  </div>
  <div class="choices">
    <button aria-pressed={relief === 'enveloppe'} onclick={() => onrelief('enveloppe')}
      >Relief fixe</button
    >
    <button aria-pressed={relief === 'adaptatif'} onclick={() => onrelief('adaptatif')}
      >Adaptatif</button
    >
  </div>
  <p class="factor">
    {#if !visible}
      Mode Base · Choisis Couches ou Ombres.
    {:else if relief === 'actuel'}
      Relief désactivé · Rendu initial
    {:else if relief === 'adaptatif' && profile.veil.top >= 50}
      ×1,00 · Voile déjà à 5 % ou plus
    {:else}
      Altitudes affichées ×{ratio.format(scale)}
    {/if}
  </p>
  <div class="tabs">
    {#each ids as id (id)}
      <button aria-pressed={selected === id} onclick={() => onselect(id)}>
        {names[id]}
        <small aria-hidden="true"
          >{shownAltitude(profile[id].base)} – {shownAltitude(profile[id].top)} %</small
        >
      </button>
    {/each}
  </div>
  <div class="palette">
    {#if selected === 'banks'}
      {@render picker('warm', 'Tons chauds')}
      {@render picker('cool', 'Tons froids')}
    {:else}
      {@render picker('veil', 'Teinte du voile')}
    {/if}
  </div>
  <button
    class="restore"
    onclick={() => onchange({ ...profile, palette: referenceClouds.palette })}
    title="Restaurer les trois teintes sans modifier les curseurs">Palette d’origine</button
  >
  {@render slider('opacity', 'Opacité maximale')}
  {@render slider('coverage', 'Couverture')}
  <p>Surface estimée des nuages denses.</p>
  <h2>Altitude de référence <span>en % du rayon</span></h2>
  {@render slider('base', 'Base des nuages', limits.minBase, limits.maxBase)}
  {@render slider('top', 'Sommet', limits.minTop, limits.maxTop)}
  <p>Le voile reste au-dessus des bancs.</p>
  <div class="actions">
    <button
      aria-pressed={profile === cottonClouds}
      onclick={() => onchange(cottonClouds)}
      title="Bancs de 0,3 à 1 %, voile de 1,5 à 2 %, couverture et opacité du profil 2"
      >Coton</button
    >
    <button
      aria-pressed={profile === secondProfile}
      onclick={() => onchange(secondProfile)}
      title="Profil 2 du 14 décembre, bancs de 0,5 à 3 %, voile de 3,5 à 6 %">Profil 2</button
    >
    <button
      onclick={() => onchange(higherClouds(profile))}
      title="Doubler les altitudes de référence des deux couches">Altitudes ×2</button
    >
    <button
      onclick={() => onchange(referenceClouds)}
      title="Rétablir les deux couches et leurs teintes">Réinitialiser</button
    >
  </div>
</section>

<style>
  section {
    position: absolute;
    top: 49%;
    transform: translateY(-50%);
    right: var(--space);
    width: clamp(288px, 24vw, 370px);
    max-height: calc(100% - 180px);
    overflow: auto;
    box-sizing: border-box;
    background: linear-gradient(140deg, #0b1822f7, #060c14ef);
    border: 1px solid #aac9d83d;
    border-radius: 9px;
    box-shadow: 0 15px 48px #0005;
    padding: 14px 21px 20px;
    font-size: 13px;
    scrollbar-width: thin;
    scrollbar-color: #48717a transparent;
  }
  .heading,
  .tabs,
  .projection,
  .choices,
  h2 {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .heading {
    color: var(--cyan);
    font: 12px monospace;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  button {
    flex: 1;
    color: #ccdae2;
    font: inherit;
    background: #070e15;
    border: 1px solid #9db9ca52;
    border-radius: 4px;
    cursor: pointer;
    min-height: 34px;
  }
  button:hover,
  button[aria-pressed='true'] {
    background: #153036;
    color: var(--cyan);
    border-color: var(--cyan);
  }
  .close {
    font-size: 22px;
    background: none;
    border-color: transparent;
    flex: 0 0 32px;
    margin-right: -8px;
  }
  .tabs {
    margin: 10px 0 12px;
  }
  .tabs button {
    padding: 7px 0;
  }
  small {
    display: block;
    font: 11px monospace;
    margin-top: 3px;
    opacity: 0.85;
  }
  .projection {
    margin: 6px 0;
  }
  .choices {
    margin-top: 5px;
  }
  .actions {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 5px;
    margin-top: 12px;
  }
  .factor {
    margin: 6px 0;
    font-variant-numeric: tabular-nums;
  }
  label {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    margin-top: 11px;
  }
  output {
    color: var(--cyan);
    font: 13px monospace;
  }
  .palette {
    display: flex;
    gap: 8px;
  }
  .picker {
    flex: 1;
    grid-template-columns: 35px 1fr;
    column-gap: 8px;
    margin-top: 0;
    font-size: 12px;
    cursor: pointer;
  }
  input[type='color'] {
    grid-row: span 2;
    width: 35px;
    height: 35px;
    padding: 1px;
    background: #070e15;
    border: 1px solid #9db9ca80;
    border-radius: 5px;
    cursor: pointer;
  }
  .restore {
    display: block;
    margin: 3px 0 0 auto;
    padding: 0;
    min-height: 24px;
    font-size: 12px;
    color: var(--cyan);
    border: none;
    background: none;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  input[type='range'] {
    grid-column: 1 / -1;
    width: 100%;
    margin: 3px 0 0;
    height: 22px;
    accent-color: var(--cyan);
    cursor: ew-resize;
  }
  :focus-visible {
    outline: 2px solid white;
    outline-offset: 3px;
  }
  h2 {
    font-size: 13px;
    font-weight: 550;
    margin: 17px 0 0;
    padding-top: 14px;
    border-top: 1px solid #9db9ca40;
  }
  p,
  h2 span {
    font: 12px system-ui;
    color: #aec1cd;
    margin: 0;
  }
  @media (max-height: 890px) {
    section {
      padding: 8px 16px 12px;
      max-height: calc(100% - 155px);
    }
    label {
      margin-top: 6px;
    }
    h2 {
      margin-top: 8px;
      padding-top: 8px;
    }
    .tabs {
      margin: 6px 0;
    }
    .actions {
      margin-top: 7px;
    }
  }
  @media (max-width: 820px) {
    section {
      top: auto;
      bottom: 121px;
      transform: none;
      max-height: min(51vh, calc(100% - 155px));
      width: calc(100% - 36px);
      right: 18px;
      padding: 10px 16px 14px;
    }
    label {
      margin-top: 6px;
    }
    .tabs,
    .actions,
    h2 {
      margin: 6px 0 0;
    }
    .palette {
      margin-top: 10px;
    }
    h2 {
      padding-top: 8px;
    }
  }
  @media (max-width: 470px) {
    section {
      bottom: 160px;
      max-height: min(35vh, calc(100% - 225px));
    }
  }
  @media (max-height: 560px) and (min-width: 821px) {
    section {
      max-height: calc(100% - 115px);
    }
  }
</style>
