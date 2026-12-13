import type {
  IdentityCandidate, ReactFiber, StreamerIdentity, TwitchElement,
  TwitchPageState, TwitchPageStateListener, TwitchPageType
} from '../types/twitch';


const PLAYER_SELECTOR = '[data-a-target="video-player"]';
const LIVE_SELECTOR = '[data-a-target="animated-channel-viewers-count"]';

const VIDEO_EVENTS = [ 'play', 'playing', 'pause', 'ended', 'emptied', 'waiting', 'seeking', 'seeked' ];

const RESERVED_ROUTES = new Set( [
  'directory', 'videos', 'clip', 'clips', 'collections', 'settings', 'downloads', 'wallet',
  'inventory', 'subscriptions', 'turbo', 'search', 'jobs', 'p', 'moderator', 'popout', 'embed',
  'drops', 'friends', 'messages', 'user', 'prime', 'bits', 'store'
] );

const identities = new Map< string, StreamerIdentity >();


function getPageType () : TwitchPageType {
  if ( ! /^(www\.)?twitch\.tv$/i.test( location.hostname ) ) return 'other';

  const segments = location.pathname.split( '/' ).filter( Boolean );
  if ( ! segments.length ) return 'other';
  if ( segments[ 0 ].toLowerCase() === 'videos' ) return 'vod';
  if ( segments.length !== 1 ) return 'other';

  const login = segments[ 0 ].toLowerCase();
  if ( RESERVED_ROUTES.has( login ) || ! /^[a-zA-Z0-9_]{1,25}$/.test( login ) ) return 'other';

  return 'channel';
}


function findIdentity ( value: unknown, login: string, depth = 0, seen = new WeakSet< object >() ) : StreamerIdentity | null {
  if ( ! value || typeof value !== 'object' || depth > 6 || seen.has( value ) ) return null;
  seen.add( value );

  if ( Array.isArray( value ) ) {
    for ( const item of value ) {
      const result = findIdentity( item, login, depth + 1, seen );
      if ( result ) return result;
    }

    return null;
  }

  const candidate = value as IdentityCandidate;
  const candidateLogin = candidate.userLogin ?? candidate.channelLogin ?? candidate.login;

  if ( typeof candidateLogin === 'string' && candidateLogin.toLowerCase() === login ) {
    const twitchId = candidate.userID ?? candidate.channelID ?? candidate.id;

    if ( twitchId != null && /^\d+$/.test( String( twitchId ) ) ) return {
      twitchId: String( twitchId ), login, displayName: candidate.displayName ?? candidate.formattedDisplayName ?? null
    };
  }

  for ( const key of Object.keys( candidate ) ) {
    const result = findIdentity( ( candidate as Record< string, unknown > )[ key ], login, depth + 1, seen );
    if ( result ) return result;
  }

  return null;
}


function getReactIdentity ( login: string ) : StreamerIdentity | null {
  const visited = new WeakSet< object >();

  for ( const element of document.querySelectorAll( '*' ) ) {
    const pageElement = ( element as TwitchElement ).wrappedJSObject ?? element;
    const properties = pageElement as unknown as Record< string, unknown >;

    for ( const key of Object.keys( pageElement ) ) {
      if ( ! key.startsWith( '__reactFiber$' ) && ! key.startsWith( '__reactProps$' ) ) continue;

      const root = properties[ key ];
      if ( ! root || typeof root !== 'object' ) continue;

      if ( key.startsWith( '__reactProps$' ) ) {
        const identity = findIdentity( root, login );
        if ( identity ) return identity;
        continue;
      }

      let fiber = root as ReactFiber | null;

      for ( let depth = 0; fiber && depth < 12; depth++, fiber = fiber.return ?? null ) {
        if ( visited.has( fiber ) ) continue;
        visited.add( fiber );

        const identity = findIdentity( fiber.pendingProps, login ) ?? findIdentity( fiber.memoizedProps, login );
        if ( identity ) return identity;
      }
    }
  }

  return null;
}


function getStreamerIdentity ( login: string, resolve = true ) : StreamerIdentity {
  const cached = identities.get( login );
  if ( cached ) return cached;

  const identity = resolve ? getReactIdentity( login ) : null;
  if ( identity ) identities.set( login, identity );

  return identity ?? { twitchId: null, login, displayName: null };
}


function sameState ( a: TwitchPageState, b: TwitchPageState ) : boolean {
  return a.type === b.type && a.isLive === b.isLive && a.isPlaying === b.isPlaying &&
    a.isBuffering === b.isBuffering && a.video === b.video &&
    a.streamer?.twitchId === b.streamer?.twitchId && a.streamer?.login === b.streamer?.login &&
    a.streamer?.displayName === b.streamer?.displayName;
}


export function getTwitchPageState ( resolveIdentity = true ) : TwitchPageState {
  const type = getPageType();
  if ( type !== 'channel' ) return { type, streamer: null, isLive: false, isBuffering: false, isPlaying: false, video: null };

  const login = location.pathname.split( '/' ).filter( Boolean )[ 0 ]?.toLowerCase();
  if ( ! login ) return { type: 'other', streamer: null, isLive: false, isBuffering: false, isPlaying: false, video: null };

  const video = document.querySelector( PLAYER_SELECTOR )?.querySelector( 'video' ) ?? null;
  const isBuffering = !! video && ! video.paused && ! video.ended && video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA;

  return {
    type, video, isBuffering,
    streamer: getStreamerIdentity( login, resolveIdentity ),
    isLive: !! document.querySelector( LIVE_SELECTOR ),
    isPlaying: !! video && ! video.paused && ! video.ended && ! isBuffering
  };
}


export function observeTwitchPageState ( callback: TwitchPageStateListener ) : () => void {
  let state = getTwitchPageState(), video = state.video, buffering = state.isBuffering;
  let frame = 0, resolveIdentity = true, forceUpdate = false, stopped = false;
  let playerParent: HTMLElement | null = null, channelInfo: HTMLElement | null = null;
  let liveObserverTarget: HTMLElement | null = null;

  const observer = new MutationObserver( () => scheduleRefresh( false ) );
  const liveObserver = new MutationObserver( () => scheduleRefresh( false ) );

  function onVideoChange ( event: Event ) : void {
    if ( event.type === 'playing' ) buffering = false;
    else if ( event.type === 'play' || event.type === 'waiting' || event.type === 'seeking' ) buffering = true;
    else if ( event.type === 'seeked' ) buffering = !! video && video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA;
    else buffering = false;

    scheduleRefresh( false );
  }

  function bindVideo ( next: HTMLVideoElement | null ) : void {
    if ( video === next ) return;
    if ( video ) for ( const event of VIDEO_EVENTS ) video.removeEventListener( event, onVideoChange );
    if ( video = next ) for ( const event of VIDEO_EVENTS ) video.addEventListener( event, onVideoChange );
  }

  function observeTargets () : void {
    const nextPlayerParent = document.querySelector( PLAYER_SELECTOR )?.parentElement ?? null;
    const nextChannelInfo = document.querySelector< HTMLElement >( '[data-a-target="channel-info-content"]' );
    if ( playerParent === nextPlayerParent && channelInfo === nextChannelInfo ) return;

    observer.disconnect();
    playerParent = nextPlayerParent;
    channelInfo = nextChannelInfo;

    if ( playerParent ) observer.observe( playerParent, { childList: true } );
    if ( channelInfo ) observer.observe( channelInfo, {
      childList: true, subtree: true, attributes: true, attributeFilter: [ 'data-a-target' ]
    } );
  }

  function observeLiveIndicator () : void {
    const indicator = document.querySelector< HTMLElement >( LIVE_SELECTOR );
    const target = indicator?.parentElement?.parentElement ?? document.body;

    if ( liveObserverTarget === target ) return;

    liveObserver.disconnect();
    liveObserverTarget = target;
    liveObserver.observe( target, { childList: true, subtree: true } );
  }

  function refresh () : void {
    frame = 0;
    const next = getTwitchPageState( resolveIdentity );
    resolveIdentity = false;

    if ( video !== next.video ) bindVideo( next.video ), buffering = next.isBuffering;

    next.isBuffering = buffering;
    next.isPlaying = !! next.video && ! next.video.paused && ! next.video.ended && ! buffering;

    observeTargets();
    observeLiveIndicator();

    if ( ! forceUpdate && sameState( state, next ) ) return;

    forceUpdate = false, state = next;
    callback( state );
  }

  function scheduleRefresh ( findIdentity = true, force = false ) : void {
    if ( stopped ) return;

    resolveIdentity ||= findIdentity;
    forceUpdate ||= force;

    if ( frame ) return;
    frame = requestAnimationFrame( refresh );
  }

  function onMessage ( message: unknown ) : void {
    if ( typeof message !== 'object' || message === null || ! ( 'type' in message ) ) return;
    if ( message.type === 'twitch-navigation' ) scheduleRefresh();
    if ( message.type === 'twitch-sync' ) scheduleRefresh( true, true );
  }

  observeTargets();
  observeLiveIndicator();
  bindVideo( video );

  browser.runtime.onMessage.addListener( onMessage );
  callback( state );

  return () => {
    stopped = true;
    observer.disconnect();
    liveObserver.disconnect();
    browser.runtime.onMessage.removeListener( onMessage );

    if ( frame ) cancelAnimationFrame( frame );
    if ( video ) for ( const event of VIDEO_EVENTS ) video.removeEventListener( event, onVideoChange );
  };
}
