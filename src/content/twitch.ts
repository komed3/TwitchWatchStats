import type {
  ChannelStatus, ConnectionStatus, PlayerStatus, ReactFiber, StreamerIdentity, TwitchChannelState,
  TwitchElement, TwitchPageInfo, TwitchPageState, TwitchPageStateListener, TwitchUserState
} from '../types/twitch';


const PLAYER_SELECTOR = '[data-a-target="video-player"]';
const OFFLINE_SELECTOR = '.offline-recommendations-video-card';
const LIVE_SELECTOR = '.tw-channel-status-text-indicator';

const VIDEO_EVENTS = [
  'play', 'playing', 'pause', 'ended', 'emptied', 'waiting', 'seeking', 'seeked',
  'stalled', 'error', 'abort', 'loadeddata', 'canplay'
];

const RESERVED_ROUTES = new Set( [
  'directory', 'videos', 'clip', 'clips', 'collections', 'settings', 'downloads', 'wallet',
  'inventory', 'subscriptions', 'turbo', 'search', 'jobs', 'p', 'moderator', 'popout', 'embed',
  'drops', 'friends', 'messages', 'user', 'prime', 'bits', 'store'
] );


function getPageInfo () : TwitchPageInfo {
  if ( ! /^(www\.)?twitch\.tv$/i.test( location.hostname ) ) return { type: 'other', login: null };

  const segments = location.pathname.split( '/' ).filter( Boolean );
  if ( ! segments.length ) return { type: 'other', login: null };

  const login = segments[ 0 ].toLowerCase();
  if ( login === 'videos' ) return { type: 'vod', login: null };

  if ( segments.length !== 1 || RESERVED_ROUTES.has( login ) || ! /^[a-zA-Z0-9_]{1,25}$/.test( login ) )
    return { type: 'other', login: null };

  return { type: 'channel', login };
}


function readUserState ( value: unknown, login: string ) : TwitchUserState | null {
  try {
    if ( ! value || typeof value !== 'object' ) return null;

    const props = value as Record< string, unknown >;
    const valueProps = props.value as Record< string, unknown > | undefined;
    const data = valueProps?.data as Record< string, unknown > | undefined;

    const user = data?.user as Record< string, unknown > | undefined;
    if ( ! user || typeof user !== 'object' ) return null;

    const userLogin = user.login, twitchId = user.id, displayName = user.displayName;
    if ( typeof userLogin !== 'string' || userLogin.toLowerCase() !== login ) return null;
    if ( twitchId == null || ! /^\d+$/.test( String( twitchId ) ) ) return null;
    if ( typeof displayName !== 'string' || ! displayName.trim() ) return null;

    const identity: StreamerIdentity = { twitchId: String( twitchId ), login: userLogin, displayName };
    let channelStatus: ChannelStatus = 'unknown', streamId: string | null = null;

    if ( Object.prototype.hasOwnProperty.call( user, 'stream' ) ) {
      const stream = user.stream;

      if ( stream === null ) channelStatus = 'offline';
      else if ( stream && typeof stream === 'object' ) {
        const id = ( stream as Record< string, unknown > ).id;
        if ( id != null && /^\d+$/.test( String( id ) ) ) channelStatus = 'live', streamId = String( id );
      }
    }

    return { identity, channelStatus, streamId };
  } catch {
    return null;
  }
}


function getChannelState ( player: HTMLElement, login: string ) : TwitchChannelState {
  const candidates: TwitchUserState[] = [], visited = new WeakSet< object >();
  let element: HTMLElement | null = player;

  for ( let level = 0; element && level <= 10; level++, element = element.parentElement ) {
    let pageElement: HTMLElement;
    try { pageElement = ( element as TwitchElement ).wrappedJSObject ?? element }
    catch { continue }

    let keys: string[];
    try { keys = Object.keys( pageElement ) }
    catch { continue }

    for ( const key of keys ) {
      if ( ! key.startsWith( '__reactFiber$' ) && ! key.startsWith( '__reactProps$' ) ) continue;

      let root: unknown;
      try { root = ( pageElement as unknown as Record< string, unknown > )[ key ] }
      catch { continue }

      if ( ! root || typeof root !== 'object' ) continue;

      if ( key.startsWith( '__reactProps$' ) ) {
        const candidate = readUserState( root, login );
        if ( candidate ) candidates.push( candidate );
        continue;
      }

      let fiber = root as ReactFiber | null;

      for ( let depth = 0; fiber && depth < 12; depth++, fiber = fiber.return ?? null ) {
        if ( visited.has( fiber ) ) continue;
        visited.add( fiber );

        const pending = readUserState( fiber.pendingProps, login );
        const memoized = readUserState( fiber.memoizedProps, login );

        if ( pending ) candidates.push( pending );
        if ( memoized ) candidates.push( memoized );
      }
    }
  }

  if ( ! candidates.length ) return { streamer: null, channelStatus: 'unknown', streamId: null };

  const identities = new Set( candidates.map( ( { identity: { twitchId, login, displayName } } ) =>
    `${ twitchId }\0${ login.toLowerCase() }\0${ displayName }`
  ) );

  if ( identities.size !== 1 ) return { streamer: null, channelStatus: 'unknown', streamId: null };

  const streamer = candidates[ 0 ].identity, knownStates = new Set( candidates
    .filter( ( { channelStatus } ) => channelStatus !== 'unknown' )
    .map( ( { channelStatus, streamId } ) => `${ channelStatus }\0${ streamId ?? '' }` ) );

  if ( knownStates.size !== 1 ) return { streamer, channelStatus: 'unknown', streamId: null };
  if ( ! knownStates.size ) return { streamer, channelStatus: 'unknown', streamId: null };

  const { channelStatus, streamId } = candidates.find( ( { channelStatus } ) => channelStatus !== 'unknown' )!;
  return { streamer, channelStatus, streamId };
}


function getDomChannelStatus ( player: HTMLElement, channelStatus: ChannelStatus ) : ChannelStatus {
  const isOffline = !! player.querySelector( OFFLINE_SELECTOR );
  const isLive = !! player.querySelector( LIVE_SELECTOR );

  const container = player.closest( '.persistent-player' );
  const statuses = container ? new Set( [ ...container.querySelectorAll( '*' ) ]
    .filter( el => el.children.length === 0 ).map( el => el.textContent?.trim().toUpperCase() )
    .filter( ( v ): v is string => v === 'OFFLINE' || v === 'LIVE' ) ) : new Set< string >();

  const hasOfflineText = statuses.has( 'OFFLINE' );
  const hasLiveText = statuses.has( 'LIVE' );

  if ( ( isOffline || hasOfflineText ) && ( isLive || hasLiveText ) ) return 'unknown';
  if ( isOffline || hasOfflineText ) return 'offline';
  if ( isLive || hasLiveText ) return channelStatus === 'offline' ? 'unknown' : 'live';

  return channelStatus;
}


function getPlayerStatus ( video: HTMLVideoElement | null ) : PlayerStatus {
  if ( ! video ) return 'absent';
  if ( video.ended ) return 'ended';
  if ( video.paused ) return 'paused';
  if ( video.seeking ) return 'seeking';
  if ( video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA ) return 'waiting';

  return 'playing';
}


function getConnectionStatus ( video: HTMLVideoElement | null, playerStatus: PlayerStatus ) : ConnectionStatus {
  if ( ! video ) return 'unknown';
  if ( video.error ) return 'disrupted';
  if ( playerStatus === 'playing' ) return 'stable';

  return 'unknown';
}


function getTwitchPageState ( player: HTMLElement | null, video: HTMLVideoElement | null ) : TwitchPageState {
  const { type, login } = getPageInfo();
  let channel: TwitchChannelState = { streamer: null, channelStatus: 'unknown', streamId: null };

  if ( type === 'channel' && login && player ) channel = getChannelState( player, login );

  const channelStatus = type === 'channel' && player ? getDomChannelStatus( player, channel.channelStatus ) : channel.channelStatus;
  const playerStatus = getPlayerStatus( video );

  return {
    type, login, streamer: channel.streamer, channelStatus, hasPlayer: !! player,
    streamId: channelStatus === 'live' ? channel.streamId : null,
    playerStatus, connectionStatus: getConnectionStatus( video, playerStatus )
  };
}


function sameState ( a: TwitchPageState, b: TwitchPageState ) : boolean {
  return a.type === b.type && a.login === b.login && a.channelStatus === b.channelStatus &&
    a.streamId === b.streamId && a.playerStatus === b.playerStatus && a.connectionStatus === b.connectionStatus &&
    a.hasPlayer === b.hasPlayer && a.streamer?.twitchId === b.streamer?.twitchId &&
    a.streamer?.login === b.streamer?.login && a.streamer?.displayName === b.streamer?.displayName;
}


export function observeTwitchPageState ( callback: TwitchPageStateListener ) : () => void {
  let player: HTMLElement | null = null, video: HTMLVideoElement | null = null;
  let root: HTMLElement | null = null, rootParent: HTMLElement | null = null;
  let state: TwitchPageState, frame = 0, stopped = false, forceRefresh = false;
  let playerObserver: MutationObserver | null = null, parentObserver: MutationObserver | null = null;

  const findPlayer = () => document.querySelector< HTMLElement >( PLAYER_SELECTOR );
  const scheduleRefresh = () => { if ( stopped || frame ) return; frame = requestAnimationFrame( refresh ) };
  const onVideoChange = () => scheduleRefresh();

  const bindVideo = ( next: HTMLVideoElement | null ) => {
    if ( video === next ) return;
    if ( video ) for ( const event of VIDEO_EVENTS ) video.removeEventListener( event, onVideoChange );
    if ( video = next ) for ( const event of VIDEO_EVENTS ) video.addEventListener( event, onVideoChange );
  };

  const getObserverRoot = ( element: HTMLElement | null ) => {
    for ( let level = 0; element?.parentElement && level < 5; level++ ) element = element.parentElement;
    return element;
  };

  const bindObservers = () => {
    const nextRoot = getObserverRoot( player );
    if ( root === nextRoot ) return;

    playerObserver?.disconnect();
    parentObserver?.disconnect();

    root = nextRoot;
    rootParent = root?.parentElement ?? null;

    if ( root ) {
      playerObserver = new MutationObserver( scheduleRefresh );
      playerObserver.observe( root, {
        childList: true, subtree: true, attributes: true, characterData: true,
        attributeFilter: [ 'data-a-target', 'class' ]
      } );

      if ( rootParent ) {
        parentObserver = new MutationObserver( scheduleRefresh );
        parentObserver.observe( rootParent, { childList: true });
      }
    }
  };

  const refresh = () => {
    frame = 0;
    const nextPlayer = findPlayer();

    if ( player !== nextPlayer ) {
      bindVideo( ( player = nextPlayer )?.querySelector< HTMLVideoElement >( 'video' ) ?? null );
      bindObservers();
    }

    const nextVideo = player?.querySelector< HTMLVideoElement >( 'video' ) ?? null;
    bindVideo( nextVideo );

    const next = getTwitchPageState( player, video );
    if ( sameState( state, next ) && ! forceRefresh ) return;

    forceRefresh = false, state = next;
    try { callback( state ) } catch ( err ) { console.error( 'Twitch Watch Stats: Observer callback failed', err ) }
  };

  const onMessage = ( message: unknown ) => {
    if ( ! message || typeof message !== 'object' ) return;

    const type = ( message as { type?: unknown } ).type;
    if ( type === 'twitch-sync' ) forceRefresh = true;
    if ( type === 'twitch-navigation' || type === 'twitch-sync' ) scheduleRefresh();
  }

  player = findPlayer();
  bindVideo( player?.querySelector< HTMLVideoElement >( 'video' ) ?? null );
  bindObservers();

  state = getTwitchPageState( player, video );
  callback( state );

  browser.runtime.onMessage.addListener( onMessage );

  return () => {
    stopped = true;
    browser.runtime.onMessage.removeListener( onMessage );
    playerObserver?.disconnect();
    parentObserver?.disconnect();

    if ( frame ) cancelAnimationFrame( frame );
    if ( video ) for ( const event of VIDEO_EVENTS ) video.removeEventListener( event, onVideoChange );
  };
}
