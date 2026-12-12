import type {
  IdentityCandidate, ReactFiber, ReactFiberNode, StreamerIdentity,
  TwitchPageState, TwitchPageStateListener, TwitchPageType
} from '../types/twitch';


const PLAYER_SELECTOR = '[data-a-target="video-player"]';
const LIVE_SELECTOR = '[data-a-target="animated-channel-viewers-count"]';

const VIDEO_EVENTS = [ 'play', 'playing', 'pause', 'ended', 'emptied', 'waiting', 'canplay' ];

const RESERVED_ROUTES = new Set( [
  'directory', 'videos', 'clip', 'clips', 'collections', 'settings', 'downloads', 'wallet',
  'inventory', 'subscriptions', 'turbo', 'search', 'jobs', 'p', 'moderator', 'popout', 'embed',
  'drops', 'friends', 'messages', 'user', 'prime', 'bits', 'store'
] );

const identities = new Map< string, StreamerIdentity >();


function getPageType () : TwitchPageType {
  if ( ! /^(www\.)?twitch\.tv$/i.test( location.hostname ) ) return 'other';

  const segments = location.pathname.split( '/' ).filter( Boolean );
  if ( segments.length === 0 ) return 'other';
  if ( segments[ 0 ].toLowerCase() === 'videos' ) return 'vod';
  if ( segments.length !== 1 ) return 'other';

  const login = segments[ 0 ].toLowerCase();
  if ( RESERVED_ROUTES.has( login ) || ! /^[a-zA-Z0-9_]{1,25}$/.test( login ) ) return 'other';

  return 'channel';
}


function findIdentity ( value: unknown, login: string, depth = 0, seen = new WeakSet< object >() ) : StreamerIdentity | null {
  if ( ! value || typeof value !== 'object' || depth > 20 || seen.has( value ) ) return null;

  seen.add( value );

  if ( Array.isArray( value ) ) {
    for ( const item of value ) {
      const result = findIdentity( item, login, depth + 1, seen );
      if ( result ) return result;
    }

    return null;
  }

  const candidate = value as IdentityCandidate;
  const candidateLogin = ( candidate.userLogin ?? candidate.channelLogin ?? candidate.login )?.toLowerCase();

  if ( candidateLogin === login ) {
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
  const visited = new WeakSet< object >(), elements = document.querySelectorAll( '*' );
  let inspected = 0;

  for ( const element of elements ) for ( const key of Object.keys( element ) ) {
    if ( ! /^__react(?:Fiber|Props)\$/.test( key ) ) continue;

    const root = ( element as unknown as Record< string, unknown > )[ key ];
    if ( ! root || typeof root !== 'object' ) continue;

    const directResult = findIdentity( root, login );
    if ( directResult ) return directResult;

    if ( key.startsWith( '__reactProps' ) ) continue;

    const stack: ReactFiberNode[] = [ { fiber: root as ReactFiber, depth: 0 } ];

    while ( stack.length > 0 && inspected < 10000 ) {
      const current = stack.pop()!;
      const fiber = current.fiber;

      if ( visited.has( fiber ) ) continue;
      visited.add( fiber );
      inspected++;

      const result = findIdentity( fiber.pendingProps, login ) ?? findIdentity( fiber.memoizedProps, login ) ?? findIdentity( fiber.stateNode, login );
      if ( result ) return result;

      if ( current.depth < 12 ) {
        if ( fiber.sibling ) stack.push( { fiber: fiber.sibling, depth: current.depth } );
        if ( fiber.child ) stack.push( { fiber: fiber.child, depth: current.depth + 1 } );
        if ( fiber.return ) stack.push( { fiber: fiber.return, depth: current.depth + 1 } );
      }
    }

    if ( inspected >= 10000 ) return null;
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


export function getTwitchPageState ( resolveIdentity = true ) : TwitchPageState {
  const type = getPageType();
  if ( type !== 'channel' ) return { type, streamer: null, isLive: false, isPlaying: false, video: null };

  const login = location.pathname.split( '/' ).filter( Boolean )[ 0 ]?.toLowerCase();
  if ( ! login ) return { type: 'other', streamer: null, isLive: false, isPlaying: false, video: null };

  const video = document.querySelector( PLAYER_SELECTOR )?.querySelector( 'video' ) ?? null;

  return {
    type, video,
    streamer: getStreamerIdentity( login, resolveIdentity ),
    isLive: !! document.querySelector( LIVE_SELECTOR ),
    isPlaying: !! video && ! video.paused && ! video.ended
  };
}


function sameState ( a: TwitchPageState, b: TwitchPageState ) : boolean {
  return a.type === b.type && a.isLive === b.isLive && a.isPlaying === b.isPlaying && a.video === b.video &&
    a.streamer?.twitchId === b.streamer?.twitchId && a.streamer?.login === b.streamer?.login &&
    a.streamer?.displayName === b.streamer?.displayName;
}


export function observeTwitchPageState ( callback: TwitchPageStateListener ) : () => void {
  let state = getTwitchPageState(), video = state.video, frame = 0, resolveIdentity = true, stopped = false;
  const onNavigation = () => scheduleRefresh(), onVideoChange = () => scheduleRefresh( false );

  function bindVideo ( next: HTMLVideoElement | null ) : void {
    if ( video === next ) return;
    if ( video ) for ( const event of VIDEO_EVENTS ) video.removeEventListener( event, onVideoChange );
    if ( video = next ) for ( const event of VIDEO_EVENTS ) video.addEventListener( event, onVideoChange );
  }

  function refresh () : void {
    frame = 0;

    const next = getTwitchPageState( resolveIdentity );
    resolveIdentity = false;
    bindVideo( next.video );

    if ( sameState( state, next ) ) return;

    state = next;
    callback( state );
  }

  function scheduleRefresh ( findIdentity = true ) : void {
    if ( stopped ) return;

    resolveIdentity ||= findIdentity;
    if ( frame ) return;

    frame = requestAnimationFrame( refresh );
  }

  const observer = new MutationObserver( () => scheduleRefresh() );
  observer.observe( document.documentElement, {
    childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [ 'data-a-target' ]
  } );

  window.addEventListener( 'popstate', onNavigation );
  window.addEventListener( 'hashchange', onNavigation );

  callback( state );

  return () => {
    stopped = true;
    observer.disconnect();
    window.removeEventListener( 'popstate', onNavigation );
    window.removeEventListener( 'hashchange', onNavigation );

    if ( frame ) cancelAnimationFrame( frame );
    if ( video ) for ( const event of VIDEO_EVENTS ) video.removeEventListener( event, onVideoChange );
  };
}
