<script>
  import { onDestroy, onMount } from 'svelte';

  const starterCode = `void karelsFirstProgram()
{
    moveForward();
    pickBeeper();
    turnRight();
}
`;

  let levels = [];
  let selectedId = 0;
  let level = null;
  let world = null;
  let source = starterCode;
  let draftWorld = null;
  let frames = [];
  let frameIndex = 0;
  let status = 'Connecting to Karel server…';
  let busy = false;
  let playing = false;
  let statusError = false;
  let editMode = 'off';
  let speed = 180;
  let timer;

  $: level = levels.find((item) => item.id === Number(selectedId)) ?? null;
  $: world = frames[frameIndex] ?? draftWorld ?? level?.world ?? null;

  onMount(async () => {
    try {
      const response = await fetch('/api/levels');
      if (!response.ok) throw new Error(`Server returned ${response.status}`);
      levels = await response.json();
      draftWorld = copyWorld(levels[0].world);
      source = localStorage.getItem('karel-code') ?? starterCode;
      status = 'Ready';
      statusError = false;
    } catch (error) {
      status = `Could not connect to Karel server: ${error.message}`;
      statusError = true;
    }
  });

  onDestroy(() => stopPlayback());

  function copyWorld(value) {
    return {
      ...value,
      beepers: [...value.beepers],
      walls: [...value.walls]
    };
  }

  function stopPlayback() {
    if (timer) clearInterval(timer);
    timer = undefined;
    playing = false;
  }

  function persistSource() {
    localStorage.setItem('karel-code', source);
  }

  function selectLevel(event) {
    stopPlayback();
    selectedId = Number(event.currentTarget.value);
    const selected = levels.find((item) => item.id === selectedId);
    draftWorld = copyWorld(selected.world);
    frames = [];
    frameIndex = 0;
    editMode = 'off';
    status = 'Level loaded';
    statusError = false;
  }

  function reset() {
    stopPlayback();
    frames = [];
    frameIndex = 0;
    if (level) draftWorld = copyWorld(level.world);
    status = 'World reset';
    statusError = false;
  }

  async function execute(autoplay) {
    if (!level || busy) return;
    stopPlayback();
    persistSource();
    busy = true;
    status = 'Running program…';
    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source, levelId: level.id, world: draftWorld })
      });
      const result = await response.json();
      frames = result.frames?.length ? result.frames : [copyWorld(draftWorld)];
      frameIndex = response.ok ? 0 : frames.length - 1;
      if (!response.ok) {
        status = result.error ?? `Run failed (${response.status})`;
        statusError = true;
      } else {
        status = `${result.message} · ${result.steps} steps`;
        statusError = false;
        if (autoplay && frames.length > 1) startPlayback();
      }
    } catch (error) {
      status = `Could not run program: ${error.message}`;
      statusError = true;
    } finally {
      busy = false;
    }
  }

  function startPlayback() {
    stopPlayback();
    if (frameIndex >= frames.length - 1) frameIndex = 0;
    playing = true;
    timer = setInterval(() => {
      if (frameIndex >= frames.length - 1) {
        stopPlayback();
      } else {
        frameIndex++;
      }
    }, Number(speed));
  }

  function togglePlayback() {
    if (playing) {
      stopPlayback();
    } else if (frames.length > 1) {
      startPlayback();
    } else {
      execute(true);
    }
  }

  function step() {
    if (playing) stopPlayback();
    if (!frames.length) {
      execute(false);
    } else if (frameIndex < frames.length - 1) {
      frameIndex++;
    }
  }

  function editWorld(event) {
    if (editMode === 'off' || !draftWorld || !level) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 600;
    const y = ((event.clientY - bounds.top) / bounds.height) * 600;
    const cellX = Math.max(0, Math.min(9, Math.floor(x / 60)));
    const cellY = Math.max(0, Math.min(9, Math.floor(y / 60)));
    const nearestX = Math.round(x / 60);
    const nearestY = Math.round(y / 60);
    const onVertical = Math.abs(x - nearestX * 60) < Math.abs(y - nearestY * 60);
    const nearEdge = Math.min(Math.abs(x - nearestX * 60), Math.abs(y - nearestY * 60)) < 12;

    stopPlayback();
    frames = [];
    frameIndex = 0;
    if (editMode === 'beeper' || !nearEdge) {
      const key = cellY * 10 + cellX;
      const beepers = new Set(draftWorld.beepers);
      if (beepers.has(key)) beepers.delete(key);
      else beepers.add(key);
      draftWorld = { ...draftWorld, beepers: [...beepers] };
      return;
    }

    const wall = onVertical
      ? `V:${nearestX}:${cellY}`
      : `H:${cellX}:${nearestY}`;
    const walls = new Set(draftWorld.walls);
    if (walls.has(wall)) walls.delete(wall);
    else walls.add(wall);
    draftWorld = { ...draftWorld, walls: [...walls] };
  }

  function handleShortcut(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      execute(true);
    }
    if (event.key === 'Escape') stopPlayback();
  }
</script>

<svelte:window onkeydown={handleShortcut} />

<main class="app-shell">
  <header class="topbar">
    <a class="brand" href="/" aria-label="Karel home">
      <span class="brand-mark">K</span>
      <span>Karel <span class="brand-muted">the Robot</span></span>
    </a>
    <div class="topbar-note"><span class="online-dot"></span> Browser programming lab</div>
  </header>

  <div class="workspace">
    <section class="workbench" aria-label="Program editor">
      <div class="section-heading">
        <div>
          <div class="eyebrow">YOUR CHALLENGE</div>
          <h1>Program Karel</h1>
        </div>
        <span class="language-tag">KAREL · JAVA-LIKE</span>
      </div>

      <label class="field-label" for="level">Choose a level</label>
      <select id="level" value={selectedId} onchange={selectLevel} disabled={!levels.length}>
        {#each levels as item}
          <option value={item.id}>{String(item.id + 1).padStart(2, '0')} · {item.name}</option>
        {/each}
      </select>

      {#if level}
        <div class="challenge-card">
          <span class="challenge-icon" aria-hidden="true">✦</span>
          <p>{level.story}</p>
        </div>
      {/if}

      <div class="editor-heading">
        <label class="field-label" for="source">Your program</label>
        <span class="autosave">Saved in this browser</span>
      </div>
      <textarea
        id="source"
        class="code-editor"
        bind:value={source}
        oninput={persistSource}
        spellcheck="false"
        autocapitalize="off"
        autocomplete="off"
        aria-label="Karel program source code"
      ></textarea>

      <div class="action-row">
        <button class="primary-button" onclick={() => execute(true)} disabled={busy || !level}>
          <span aria-hidden="true">▶</span> Run program
        </button>
        <button class="icon-button" onclick={step} disabled={busy} aria-label="Step forward" title="Step forward">
          <span aria-hidden="true">▷|</span>
        </button>
        <button class="icon-button" onclick={reset} disabled={busy} aria-label="Reset world" title="Reset world">
          <span aria-hidden="true">↺</span>
        </button>
      </div>

      <div class="status-line" class:error={statusError}>
        <span class="status-indicator"></span>
        <span>{status}</span>
      </div>

      <div class="reference">
        <div class="reference-title">COMMANDS</div>
        <div class="command-list">
          <code>moveForward();</code><code>turnLeft();</code><code>turnRight();</code>
          <code>pickBeeper();</code><code>dropBeeper();</code><code>repeat (n) &#123; &#125;</code>
          <code>if (frontIsClear()) &#123; &#125;</code><code>while (onBeeper()) &#123; &#125;</code>
        </div>
      </div>
    </section>

    <section class="world-panel" aria-label="Karel world">
      <div class="world-toolbar">
        <div>
          <div class="eyebrow">WORLD VIEW</div>
          <h2>{level?.name ?? 'Loading world'}</h2>
        </div>
        <div class="world-controls">
          <label for="edit-mode">Edit world</label>
          <select id="edit-mode" bind:value={editMode} disabled={playing}>
            <option value="off">Off</option>
            <option value="beeper">Beeper / wall</option>
          </select>
        </div>
      </div>

      <p class="world-hint">Click a square to toggle a beeper. Click near a grid edge to add or remove a wall.</p>

      <div class="board-wrap">
        {#if world}
          <svg
            class:editable={editMode !== 'off'}
            class="world-board"
            viewBox="0 0 600 600"
            role="img"
            aria-label={`Karel world: position ${world.karelX + 1}, ${world.karelY + 1}`}
            onpointerdown={editWorld}
          >
            <rect width="600" height="600" fill="#dbe7f2" />
            {#each Array.from({ length: 10 }, (_, index) => index) as row}
              {#each Array.from({ length: 10 }, (_, index) => index) as column}
                <rect x={column * 60 + 1} y={row * 60 + 1} width="58" height="58" rx="3" fill="#f3f7fb" />
              {/each}
            {/each}
            {#each world.beepers as key}
              {@const bx = key % 10}
              {@const by = Math.floor(key / 10)}
              <circle cx={bx * 60 + 30} cy={by * 60 + 30} r="12" fill="#efa92b" stroke="#ad6d10" stroke-width="2" />
              <circle cx={bx * 60 + 26} cy={by * 60 + 26} r="3" fill="#fff2c7" opacity=".8" />
            {/each}
            {#each world.walls as wall}
              {@const parts = wall.split(':')}
              {@const wx = Number(parts[1]) * 60}
              {@const wy = Number(parts[2]) * 60}
              {#if parts[0] === 'V'}
                <line x1={wx} y1={wy} x2={wx} y2={wy + 60} class="wall" />
              {:else}
                <line x1={wx} y1={wy} x2={wx + 60} y2={wy} class="wall" />
              {/if}
            {/each}
            <g transform={`rotate(${-world.direction * 90} ${world.karelX * 60 + 30} ${world.karelY * 60 + 30})`}>
              <circle cx={world.karelX * 60 + 30} cy={world.karelY * 60 + 30} r="22" fill="#dce4ff" />
              <path
                d={`M ${world.karelX * 60 + 47} ${world.karelY * 60 + 30} L ${world.karelX * 60 + 19} ${world.karelY * 60 + 14} L ${world.karelX * 60 + 19} ${world.karelY * 60 + 46} Z`}
                fill="#5269df"
                stroke="#3447ae"
                stroke-width="2"
                stroke-linejoin="round"
              />
            </g>
            <rect x="2.5" y="2.5" width="595" height="595" rx="2" fill="none" stroke="#26364a" stroke-width="5" />
          </svg>
        {:else}
          <div class="loading-board">Loading levels…</div>
        {/if}
      </div>

      <div class="world-footer">
        <div class="legend"><span class="legend-karel"></span> Karel <span class="legend-beeper"></span> Beeper <span class="legend-wall"></span> Wall</div>
        <div class="playback">
          <button class="play-button" onclick={togglePlayback} disabled={busy || !frames.length && !level} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? 'Ⅱ' : '▶'}
          </button>
          <input aria-label="Animation speed" type="range" min="60" max="700" step="20" bind:value={speed} />
          <span class="frame-count">{frames.length ? `${frameIndex + 1} / ${frames.length}` : 'Ready'}</span>
        </div>
      </div>
    </section>
  </div>
</main>
