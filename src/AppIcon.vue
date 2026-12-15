<script setup lang="ts">
defineProps<{
  name:
    | 'home'
    | 'moon'
    | 'sun'
    | 'settings'
    | 'expand'
    | 'collapse'
    | 'center'
    | 'close'
    | 'down'
    | 'arrow'
    | 'next'
    | 'folder'
    | 'eye'
    | 'pose'
    | 'film'
    | 'paint'
    | 'wire'
    | 'layers'
    | 'grid'
    | 'spin'
    | 'play'
    | 'pause'
    | 'start'
    | 'tick'
    | 'book'
    | 'pulse'
    | 'shield'
    | 'cube'
    | 'undo'
    | 'save'
    | 'refresh'
    | 'sparkle';
}>();
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <g v-if="name === 'home'">
      <path d="M3 10.4 12 3l9 7.4V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
    </g>
    <g v-else-if="name === 'moon'">
      <path d="M20.7 13.6A9 9 0 0 1 10.4 3.3a9 9 0 1 0 10.3 10.3Z" />
    </g>
    <g v-else-if="name === 'sun'">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </g>
    <g v-else-if="name === 'settings'">
      <path
        d="m9 4 1-2h4l1 2 2.3 1.4 2.2.1 2 3.5-1.2 2v2l1.2 2-2 3.5-2.2.1L15 20l-1 2h-4l-1-2-2.3-1.4-2.2-.1-2-3.5 1.2-2v-2L2.5 9l2-3.5 2.2-.1z"
      />
      <circle cx="12" cy="12" r="3.5" />
    </g>
    <g v-else-if="name === 'expand'">
      <path
        d="M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4"
      />
    </g>
    <g v-else-if="name === 'collapse'"><path d="M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6" /></g>
    <g v-else-if="name === 'center'">
      <circle cx="12" cy="12" r="7.7" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
    </g>
    <g v-else-if="name === 'close'"><path d="m6 6 12 12M6 18 18 6" /></g>
    <g v-else-if="name === 'down'"><path d="m5 9 7 7 7-7" /></g>
    <g v-else-if="name === 'arrow'"><path d="M4 12h16m-7-7 7 7-7 7" /></g>
    <g v-else-if="name === 'next'"><path d="m9 5 7 7-7 7" /></g>
    <g v-else-if="name === 'folder'">
      <path
        d="M2.4 7a2 2 0 0 1 2-2h5l2.3 2.5h7.9a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4.4a2 2 0 0 1-2-2z"
      />
      <path d="M9 14h6m-3-3v6" />
    </g>
    <g v-else-if="name === 'eye'">
      <path d="M2 12q10-16 20 0-10 16-20 0Z" />
      <circle cx="12" cy="12" r="3" />
    </g>
    <g v-else-if="name === 'pose'">
      <circle cx="12" cy="4" r="2" fill="currentColor" stroke="none" />
      <path d="M3 7.3 12 10l9-2.7M12 10v4l-5 7m5-7 5 7" stroke-width="2.5" />
    </g>
    <g v-else-if="name === 'film'">
      <path
        d="m2.4 6.1 18-3.5.8 4-18 3.5zM3.2 10v9.3A1.7 1.7 0 0 0 5 21h14a1.7 1.7 0 0 0 1.7-1.7V10zM6.5 5.3l3 3.5M13 4l3 3.6"
      />
    </g>
    <g v-else-if="name === 'paint'">
      <path
        d="M12 21.4a9.4 9.4 0 1 1 9.4-9.4 3 3 0 0 1-3.3 3.1h-2.5a2 2 0 0 0-1.6 3c1.2 2.1.1 3.3-2 3.3Z"
      />
      <g fill="currentColor" stroke="none">
        <circle cx="7" cy="12" r="1.5" />
        <circle cx="10" cy="7.5" r="1.5" />
        <circle cx="15.8" cy="8" r="1.5" />
      </g>
    </g>
    <g v-else-if="name === 'wire'">
      <path d="M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M3 17l9-5 9 5M12 2v10" />
    </g>
    <g v-else-if="name === 'layers'">
      <path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5" />
    </g>
    <g v-else-if="name === 'grid'"><path d="M6 5h12l4 14H2L6 5zm-2 6h16M12 5v14" /></g>
    <g v-else-if="name === 'spin'">
      <path d="M6 7a8 8 0 1 1-1.5 8M2 4v6h6" />
      <path d="m10.5 9 5 3-5 3Z" fill="currentColor" stroke-width="1.1" />
    </g>
    <g v-else-if="name === 'play'"><path fill="currentColor" d="m7 4 13 8-13 8z" /></g>
    <g v-else-if="name === 'pause'"><path d="M8 5v14m8-14v14" stroke-width="4.4" /></g>
    <g v-else-if="name === 'start'"><path d="M5 5v14M19 5 9 12l10 7z" fill="currentColor" /></g>
    <g v-else-if="name === 'tick'"><path d="m5 12 4.8 4.8L19 7" stroke-width="2.6" /></g>
    <g v-else-if="name === 'book'">
      <path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1Zm0 0v14" />
    </g>
    <g v-else-if="name === 'pulse'"><path d="M2 13h5l3-9 4 16 3-10 2 3h3" /></g>
    <g v-else-if="name === 'shield'">
      <path d="m12 2 8 3v7q0 6-8 10-8-4-8-10V5zM8.5 12l2.5 2.5 5-5" />
    </g>
    <g v-else-if="name === 'cube'"><path d="M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10" /></g>
    <g v-else-if="name === 'undo'">
      <path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12" transform="translate(0 -1)" />
    </g>
    <g v-else-if="name === 'save'"><path d="M4 4h13l4 4v13H3V4zM8 4v6h8V4m-9 17v-7h10v7" /></g>
    <g v-else-if="name === 'refresh'"><path d="M21 4v6h-6m6 0a9 9 0 1 0-.7 6" /></g>
    <g v-else-if="name === 'sparkle'">
      <path
        fill="#fec204"
        stroke="#241148"
        stroke-width="1.5"
        d="M10 2c1.5 6 2 7 8 8-6 1.4-6.8 2-8 8-1.4-6-2-6.6-8-8 6-1 6.6-2 8-8Z"
      />
      <path d="M19 14v7m-3.5-3.5h7" stroke-width="1.8" />
    </g>
  </svg>
</template>
