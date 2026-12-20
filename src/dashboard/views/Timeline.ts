import {
  ArrowLeftRight, ArrowUpDown, Check, ChevronDown, createElement,
  Home, Keyboard, Maximize, Minimize, Mouse, ZoomIn, ZoomOut
} from 'lucide';

import type { ViewContext } from '../../types/dashboard';
import type { Streamer } from '../../types/database';
import { Empty } from '../components/Empty';
import { Heading } from '../components/Heading';
import { t } from '../utils';


type TimelineMode = 'compact' | 'streamers';

interface TimelineEntry {
  streamer: Streamer;
  start: number;
  end: number;
  row: number;
  color: string;
}


const rowHeight = 34, rulerHeight = 40, labelWidth = 190, tolerance = 30 * 60 * 1000, colors = [
  '#6441a5', '#087f8c', '#b45309', '#1d4ed8', '#be185d', '#4d7c0f', '#0e7490', '#7e22ce',
  '#c2410c', '#4338ca', '#047857', '#be123c', '#6d28d9', '#0369a1', '#a16207', '#a21caf'
];


export const Timeline = ( { dashboard: { intervals, streamers }, page, site, content }: ViewContext ) => {
  const selected = new Set( streamers.map( ( { id } ) => id ) );
  const now = Date.now(), from = now - 10 * 60 * 60 * 1000, to = now + 2 * 60 * 60 * 1000;
  let mode: TimelineMode = 'compact';


  queueMicrotask( () => {
    const root = content.querySelector< HTMLElement >( '#timeline-canvas' );
    const canvas = root?.querySelector< HTMLCanvasElement >( 'canvas' );
    const ctx = canvas?.getContext( '2d' );
    const selection = content.querySelector< HTMLDetailsElement >( '#timeline-selection' );
    const reset = content.querySelector< HTMLButtonElement >( '#timeline-reset' );
    const fullscreen = content.querySelector< HTMLButtonElement >( '#timeline-fullscreen' );

    if ( ! root || ! canvas || ! ctx || ! reset || ! fullscreen ) return;

    let entries: TimelineEntry[] = [], rows: Streamer[] = [], rowCount = 0, viewStart = from;
    let scale = 1, offsetY = 0, fitted = true, dragging = false, pointerX = 0, pointerY = 0;


    const layout = () => {
      const map = new Map( streamers.map( streamer => [ streamer.id, streamer ] ) );

      entries = intervals.flatMap( ( { streamerId, start, end } ) => {
        const streamer = map.get( streamerId );
        return streamer && selected.has( streamer.id ) ? [ {
          streamer, start, end: end ?? Date.now(), row: 0, color: colors[ streamer.id % colors.length ]
        } ] : [];
      } ).sort( ( a, b ) => a.start - b.start );

      if ( mode === 'streamers' ) {
        rows = streamers.filter( ( { id } ) => selected.has( id ) ).sort( ( a, b ) => a.displayName.localeCompare( b.displayName ) );

        const indexes = new Map( rows.map( ( { id }, i ) => [ id, i ] ) );
        entries.forEach( entry => entry.row = indexes.get( entry.streamer.id )! );
        rowCount = rows.length;

        return;
      }

      const ends: number[] = [], last = new Map< number, { row: number, end: number } >();

      entries.forEach( ( { streamer: { id }, start, end }, i ) => {
        const prev = last.get( id );
        let row = prev && start - prev.end <= tolerance && ends[ prev.row ] <= start ? prev.row : ends.findIndex( v => v <= start );
        if ( row < 0 ) row = ends.length;

        ends[ row ] = end, entries[ i ].row = row;
        last.set( id, { row, end } );
      } );

      rowCount = ends.length;
    };


    const updateControls = () => {
      reset.classList.toggle( 'hidden', fitted && offsetY === 0 );

      const active = document.fullscreenElement === root;
      fullscreen.innerHTML = createElement( active ? Minimize : Maximize, { class: 'size-4' } ).outerHTML;
      fullscreen.title = t( active ? 'timelineExitFullscreen' : 'timelineFullscreen' );
      fullscreen.setAttribute( 'aria-label', fullscreen.title );
    };


    const draw = () => {
      const width = root.clientWidth, height = root.clientHeight;
      if ( ! width || ! height ) return;

      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr, canvas.height = height * dpr;
      ctx.setTransform( dpr, 0, 0, dpr, 0, 0 );

      const dark = [ document.documentElement, document.body, site ].some( el => el.classList.contains( 'dark' ) ) ||
        window.matchMedia( '(prefers-color-scheme: dark)' ).matches;

      const background = dark ? '#09090b' : '#ffffff';
      const foreground = dark ? '#e4e4e7' : '#27272a';
      const muted = dark ? '#71717a' : '#a1a1aa';
      const grid = dark ? '#27272a' : '#e4e4e7';
      const left = mode === 'streamers' ? labelWidth : 0;
      const available = width - left;

      if ( fitted ) viewStart = from, scale = available / Math.max( 1, to - from );

      const viewEnd = viewStart + available / scale;
      const maxOffset = Math.max( 0, rowCount * rowHeight - height + rulerHeight );
      offsetY = Math.max( 0, Math.min( offsetY, maxOffset ) );

      ctx.fillStyle = background;
      ctx.fillRect( 0, 0, width, height );

      ctx.fillStyle = dark ? '#18181b' : '#f4f4f5';
      ctx.fillRect( 0, 0, width, rulerHeight );

      if ( left ) {
        ctx.fillStyle = background;
        ctx.fillRect( 0, rulerHeight, left, height - rulerHeight );
      }

      const steps = [
        1000, 5000, 15000, 30000, 60000, 300000, 900000, 1800000, 3600000, 10800000, 21600000,
        43200000, 86400000, 172800000, 604800000, 1209600000, 2592000000, 7776000000, 31536000000
      ];

      const step = steps.find( v => v >= 110 / scale ) ?? 31536000000 * Math.ceil( 110 / scale / 31536000000 );

      const format = new Intl.DateTimeFormat( undefined, step < 86400000 ? { hour: '2-digit', minute: '2-digit' }
        : step < 31536000000 ? { day: '2-digit', month: 'short' } : { month: 'short', year: 'numeric' } );

      ctx.save();
      ctx.beginPath();
      ctx.rect( left, 0, available, rulerHeight );
      ctx.clip();

      ctx.font = '11px system-ui';
      ctx.fillStyle = muted;
      ctx.strokeStyle = grid;
      ctx.lineWidth = 1;

      for ( let time = Math.floor( viewStart / step ) * step; time <= viewEnd; time += step )
        ctx.fillText( format.format( time ), ( left + ( time - viewStart ) * scale ) + 5, 25 );

      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect( left, rulerHeight, available, height - rulerHeight );
      ctx.clip();

      ctx.strokeStyle = grid;
      ctx.lineWidth = 1;

      for ( let time = Math.floor( viewStart / step ) * step; time <= viewEnd; time += step ) {
        const x = left + ( time - viewStart ) * scale;

        ctx.beginPath();
        ctx.moveTo( Math.round( x ) + 0.5, rulerHeight );
        ctx.lineTo( Math.round( x ) + 0.5, height );
        ctx.stroke();
      }

      ctx.fillStyle = grid;

      for ( let row = 0; row < rowCount; row++ ) {
        const y = rulerHeight + row * rowHeight - offsetY;
        if ( y < rulerHeight || y > height ) continue;

        ctx.fillRect( left, y + rowHeight - 1, available, 1 );
      }

      const prefix: number[] = [];
      entries.forEach( ( { end }, i ) => prefix[ i ] = Math.max( i ? prefix[ i - 1 ] : 0, end ) );

      let low = 0, high = prefix.length;

      while ( low < high ) {
        const middle = ( low + high ) >>> 1;
        if ( prefix[ middle ] < viewStart ) low = middle + 1;
        else high = middle;
      }

      ctx.font = '11px system-ui';

      for ( let i = low; i < entries.length && entries[ i ].start <= viewEnd; i++ ) {
        const { streamer: { displayName }, start, end, row, color } = entries[ i ];
        const y = rulerHeight + row * rowHeight - offsetY;
        if ( y + rowHeight < rulerHeight || y > height || end < viewStart ) continue;

        const x1 = Math.max( left, left + ( start - viewStart ) * scale );
        const x2 = Math.min( width, left + ( end - viewStart ) * scale );
        if ( x2 <= x1 ) continue;

        ctx.fillStyle = color;
        ctx.fillRect( x1, y + 5, x2 - x1, rowHeight - 10 );

        if ( x2 - x1 >= 65 ) {
          ctx.save();
          ctx.beginPath();
          ctx.rect( x1 + 5, y + 5, x2 - x1 - 10, rowHeight - 10 );
          ctx.clip();
          ctx.fillStyle = '#ffffff';
          ctx.fillText( displayName, x1 + 9, y + 21 );
          ctx.restore();
        }
      }

      ctx.restore();

      if ( left ) {
        ctx.fillStyle = grid;
        ctx.fillRect( left - 1, 0, 1, height );

        ctx.save();
        ctx.beginPath();
        ctx.rect( 0, rulerHeight, left - 1, height - rulerHeight );
        ctx.clip();

        ctx.font = '12px system-ui';
        ctx.fillStyle = foreground;

        for ( let row = 0; row < rowCount; row++ ) {
          const y = rulerHeight + row * rowHeight - offsetY;
          if ( y + rowHeight < rulerHeight || y > height ) continue;

          ctx.fillText( rows[ row ].displayName, 10, y + 21, left - 20 );
        }

        ctx.restore();
      }

      updateControls();
    };


    const refresh = () => { layout(), draw() };


    const zoom = ( factor: number ) => {
      const width = root.clientWidth, left = mode === 'streamers' ? labelWidth : 0;
      const x = ( width - left ) / 2, anchor = viewStart + x / scale;
      const next = Math.max( 1 / 31_536_000_000, Math.min( 1000 / 60000, scale * factor ) );

      viewStart = anchor - x / next, scale = next, fitted = false;
      draw();
    };


    // --- mutation observer ---

    new ResizeObserver( draw ).observe( root );
    window.matchMedia( '(prefers-color-scheme: dark)' ).addEventListener( 'change', draw );
    const themeObserver = new MutationObserver( draw );

    [ document.documentElement, document.body, site ].forEach( el =>
      themeObserver.observe( el, { attributes: true, attributeFilter: [ 'class' ] } )
    );


    // --- event listener ---

    document.addEventListener( 'fullscreenchange', () => {
      const active = document.fullscreenElement === root;
      root.classList.toggle( 'rounded-none', active );
      root.classList.toggle( 'border-0', active );

      draw();
    } );

    reset.addEventListener( 'click', () => {
      viewStart = from, scale = 1, offsetY = 0, fitted = true;
      draw();
    } );

    fullscreen.addEventListener( 'click', async () => {
      if ( document.fullscreenElement === root ) await document.exitFullscreen();
      else await root.requestFullscreen();
    } );


    // --- dragging ---

    canvas.addEventListener( 'pointerdown', ( { pointerId, clientX, clientY } ) => {
      dragging = true, pointerX = clientX, pointerY = clientY;
      canvas.setPointerCapture( pointerId );
      canvas.style.cursor = 'grabbing';
    } );

    canvas.addEventListener( 'pointermove', ( { clientX, clientY } ) => {
      if ( ! dragging ) return;

      viewStart -= ( clientX - pointerX ) / scale, offsetY -= clientY - pointerY;
      pointerX = clientX, pointerY = clientY, fitted = false;

      draw();
    } );

    const stop = ( { pointerId }: PointerEvent ) => {
      if ( ! dragging ) return;

      dragging = false;
      canvas.style.cursor = 'grab';

      if ( canvas.hasPointerCapture( pointerId ) ) canvas.releasePointerCapture( pointerId );
    };

    canvas.addEventListener( 'pointerup', stop );
    canvas.addEventListener( 'pointercancel', stop );


    // --- zooming ---

    canvas.addEventListener( 'wheel', e => {
      e.preventDefault();

      const left = mode === 'streamers' ? labelWidth : 0, x = e.offsetX - left, anchor = viewStart + x / scale;
      const next = Math.max( 1 / 31_536_000_000, Math.min( 1000 / 60000, scale * Math.exp( -e.deltaY * 0.001 ) ) );

      viewStart = anchor - x / next, scale = next, fitted = false;
      draw();
    }, { passive: false } );


    // --- keyboard controls ---

    canvas.addEventListener( 'keydown', e => {
      if ( e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a' ) viewStart -= root.clientWidth / scale * 0.1;
      else if ( e.key === 'ArrowRight' || e.key.toLowerCase() === 'd' ) viewStart += root.clientWidth / scale * 0.1;
      else if ( e.key === 'ArrowUp' || e.key.toLowerCase() === 'w' ) offsetY = Math.max( 0, offsetY - rowHeight * 2 );
      else if ( e.key === 'ArrowDown' || e.key.toLowerCase() === 's' ) offsetY += rowHeight * 2;

      else if ( e.key === '+' || e.key === '=' ) {
        zoom( 1.2 );
        e.preventDefault();
        return;

      } else if ( e.key === '-' ) {
        zoom( 1 / 1.2 );
        e.preventDefault();
        return;
      }

      else return;

      fitted = false;
      draw();
      e.preventDefault();
    } );


    // --- draw ---

    canvas.style.cursor = 'grab';
    refresh();


    // --- global event listener ---

    content.onclick = e => {
      const target = e.target as HTMLElement;
      const button = target.closest< HTMLButtonElement >( '[data-mode]' );

      if ( button ) {
        mode = button.dataset.mode as TimelineMode;

        content.querySelectorAll< HTMLButtonElement >( '[data-mode]' ).forEach( item => {
          const active = item === button;
          item.classList.toggle( 'bg-accent', active );
          item.classList.toggle( 'text-white', active );
          item.classList.toggle( 'bg-white', ! active );
          item.classList.toggle( 'dark:bg-zinc-950', ! active );
          item.setAttribute( 'aria-pressed', String( active ) );
        } );

        refresh();
      }
    };

    content.onchange = e => {
      const target = e.target as HTMLInputElement;

      if ( target.name === 'all-streamers' ) {
        selected.clear();
        if ( target.checked ) streamers.forEach( ( { id } ) => selected.add( id ) );

        content.querySelectorAll< HTMLInputElement >( '[name="streamer"]' ).forEach( c => c.checked = target.checked );
      }

      if ( target.name === 'streamer' ) {
        if ( target.checked ) selected.add( Number( target.value ) );
        else selected.delete( Number( target.value ) );

        const all = content.querySelector< HTMLInputElement >( '[name="all-streamers"]' );
        if ( all ) all.checked = selected.size === streamers.length;
      }

      const label = content.querySelector< HTMLElement >( '[data-selection-label]' );
      if ( label ) label.textContent = selected.size === streamers.length ? t( 'timelineAllStreamers' ) :
        `${ selected.size } / ${ streamers.length }`;

      refresh();
    };

    document.addEventListener( 'pointerdown', e => {
      if ( selection && ! selection.contains( e.target as Node ) ) selection.open = false;
    } );
  } );


  const help = ( icon: typeof Mouse, label: string ) => `
    <span class="inline-flex items-center gap-1.5 text-xs text-zinc-500">
      ${ createElement( icon, { class: 'size-4' } ).outerHTML }
      <span>${ label }</span>
    </span>
  `;


  return `
    <div class="flex flex-col gap-6 h-[calc(100vh-4rem)] min-h-120">
      <div class="shrink-0 flex flex-wrap justify-between items-center gap-4">
        ${ Heading( page ) }

        <div class="flex flex-wrap items-center gap-3 select-none">
          <div class="flex gap-2">
            <button data-mode="compact" class="px-3 py-2 text-sm bg-accent text-white rounded-md">
              ${ t( 'timelineCompact' ) }
            </button>
            <button data-mode="streamers" class="px-3 py-2 text-sm bg-white dark:bg-zinc-950 rounded-md">
              ${ t( 'timelineStreamers' ) }
            </button>
          </div>

          <details id="timeline-selection" class="group relative">
            <summary class="list-none flex items-center gap-3 px-3 py-2 text-sm bg-white dark:bg-zinc-950 rounded-md cursor-pointer">
              <span data-selection-label>${ t( 'timelineAllStreamers' ) }</span>
              ${ createElement( ChevronDown, { class: 'size-4 group-open:rotate-180' } ).outerHTML }
            </summary>

            <div class="
              absolute top-full right-0 z-10 mt-2 w-64 max-h-80 overflow-y-auto p-3 space-y-2 bg-white
              dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg
              *:cursor-pointer
            ">
              <label class="flex items-center gap-2 text-sm font-medium pb-2 border-b border-zinc-200 dark:border-zinc-800">
                <input type="checkbox" name="all-streamers" class="peer sr-only" checked />
                <span class="
                  flex size-4 shrink-0 items-center justify-center rounded-sm border border-zinc-300 dark:border-zinc-700
                  bg-white dark:bg-zinc-950 peer-checked:border-accent peer-checked:bg-accent
                  peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40 [&>svg]:hidden peer-checked:[&>svg]:block
                ">
                  ${ createElement( Check, { class: 'size-3 text-white' } ).outerHTML }
                </span>
                ${ t( 'timelineAllStreamers' ) }
              </label>

              ${ streamers.map( ( { id, displayName } ) => `
                <label class="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="streamer" value="${ id }" class="peer sr-only" checked />
                  <span class="
                    flex size-4 shrink-0 items-center justify-center rounded-sm border border-zinc-300 dark:border-zinc-700
                    bg-white dark:bg-zinc-950 peer-checked:border-accent peer-checked:bg-accent
                    peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40 [&>svg]:hidden peer-checked:[&>svg]:block
                  ">
                    ${ createElement( Check, { class: 'size-3 text-white' } ).outerHTML }
                  </span>
                  <span class="truncate">${ displayName }</span>
                </label>
              ` ).join( '' ) }
            </div>
          </details>
        </div>
      </div>

      <div id="timeline-canvas" class="
        relative flex-1 min-h-0 overflow-hidden bg-white dark:bg-zinc-950 border
        border-zinc-200 dark:border-zinc-800 rounded-lg
      ">
        <canvas tabindex="0" class="absolute inset-0 size-full touch-none outline-none"></canvas>
        ${ ! intervals.length ? `
          <div class="absolute inset-0 flex justify-center items-center pointer-events-none">
            ${ Empty( { text: t( 'timelineEmpty' ) } ) }
          </div>
        ` : '' }

        <div class="absolute right-3 bottom-3 z-10 flex gap-1.5 select-none">
          <button id="timeline-reset" title="${ t( 'timelineReset' ) }" aria-label="${ t( 'timelineReset' ) }" class="
            hidden p-2 dark:text-zinc-300 bg-white dark:bg-zinc-950/90 hover:bg-zinc-100
            dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md
          ">
            ${ createElement( Home, { class: 'size-4' } ).outerHTML }
          </button>
          <button id="timeline-fullscreen" title="${ t( 'timelineFullscreen' ) }" aria-label="${ t( 'timelineFullscreen' ) }" class="
            p-2 dark:text-zinc-300 bg-white dark:bg-zinc-950/90 hover:bg-zinc-100
            dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md
          ">
            ${ createElement( Maximize, { class: 'size-4' } ).outerHTML }
          </button>
        </div>
      </div>

      <div class="shrink-0 flex flex-wrap justify-center items-center gap-x-6 gap-y-2">
        ${ help( Mouse, t( 'timelineDrag' ) ) }
        ${ help( ArrowLeftRight, t( 'timelinePanX' ) ) }
        ${ help( ArrowUpDown, t( 'timelinePanY' ) ) }
        ${ help( ZoomIn, t( 'timelineZoomIn' ) ) }
        ${ help( ZoomOut, t( 'timelineZoomOut' ) ) }
        ${ help( Keyboard, t( 'timelineKeyboard' ) ) }
      </div>
    </div>
  `;
};
