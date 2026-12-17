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


export class Twitch {
  private player: HTMLElement | null = null;
  private video: HTMLVideoElement | null = null;
  private root: HTMLElement | null = null;
  private state: TwitchPageState | null = null;
  private frame: number = 0;
  private timer: number = 0;
  private stopped: boolean = false;
  private playerObserver: MutationObserver | null = null;
  private parentObserver: MutationObserver | null = null;

  private findPlayer () : HTMLElement | null {
    return document.querySelector< HTMLElement >( PLAYER_SELECTOR );
  }

  private getPageInfo () : TwitchPageInfo {
    if ( ! /^(www\.)?twitch\.tv$/i.test( location.hostname ) ) return { type: 'other', login: null };

    const segments = location.pathname.split( '/' ).filter( Boolean );
    if ( ! segments.length ) return { type: 'other', login: null };

    const login = segments[ 0 ].toLowerCase();
    if ( login === 'videos' ) return { type: 'vod', login: null };

    if ( segments.length !== 1 || RESERVED_ROUTES.has( login ) || ! /^[a-zA-Z0-9_]{1,25}$/.test( login ) )
      return { type: 'other', login: null };

    return { type: 'channel', login };
  }

  private readUserState ( value: unknown, login: string ) : TwitchUserState | null {
    try {
      if ( ! value || typeof value !== 'object' ) return null;

      const props = value as Record< string, unknown >;
      const data = ( props.value as Record< string, unknown > | undefined )?.data as Record< string, unknown > | undefined;
      const user = data?.user as Record< string, unknown > | undefined;
      if ( ! user || typeof user !== 'object' ) return null;

      const { login: userLogin, id, displayName } = user;
      if ( typeof userLogin !== 'string' || userLogin.toLowerCase() !== login ) return null;
      if ( id == null || ! /^\d+$/.test( String( id ) ) ) return null;
      if ( typeof displayName !== 'string' || ! displayName.trim() ) return null;

      const identity: StreamerIdentity = { twitchId: String( id ), login: userLogin, displayName };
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

  private getChannelState ( player: HTMLElement, login: string ) : TwitchChannelState {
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
          const candidate = this.readUserState( root, login );
          if ( candidate ) candidates.push( candidate );
          continue;
        }

        let fiber = root as ReactFiber | null;

        for ( let depth = 0; fiber && depth < 12; depth++, fiber = fiber.return ?? null ) {
          if ( visited.has( fiber ) ) continue;
          visited.add( fiber );

          const pending = this.readUserState( fiber.pendingProps, login );
          if ( pending ) candidates.push( pending );

          const memoized = this.readUserState( fiber.memoizedProps, login );
          if ( memoized ) candidates.push( memoized );
        }
      }
    }

    if ( ! candidates.length ) return { streamer: null, channelStatus: 'unknown', streamId: null };

    const identities = new Set( candidates.map( ( { identity } ) =>
      `${ identity.twitchId }\0${ identity.login.toLowerCase() }\0${ identity.displayName }`
    ) );

    if ( identities.size !== 1 ) return { streamer: null, channelStatus: 'unknown', streamId: null };

    const streamer = candidates[ 0 ].identity, knownStates = new Set( candidates
      .filter( ( { channelStatus } ) => channelStatus !== 'unknown' )
      .map( ( { channelStatus, streamId } ) => `${ channelStatus }\0${ streamId ?? '' }` ) );

    if ( knownStates.size !== 1 ) return { streamer, channelStatus: 'unknown', streamId: null };

    const { channelStatus, streamId } = candidates.find( ( { channelStatus } ) => channelStatus !== 'unknown' )!;
    return { streamer, channelStatus, streamId };
  }

  private getDomChannelStatus ( player: HTMLElement, channelStatus: ChannelStatus ) : ChannelStatus {
    const isOffline = !! player.querySelector( OFFLINE_SELECTOR ), isLive = !! player.querySelector( LIVE_SELECTOR );
    const container = player.closest( '.persistent-player' ), statuses = container ? new Set(
      [ ...container.querySelectorAll( '*' ) ].filter( ( { children } ) => children.length === 0 )
      .map( ( { textContent } ) => textContent?.trim().toUpperCase() )
      .filter( ( value ): value is string => value === 'OFFLINE' || value === 'LIVE' ) ) : new Set< string >();

    const hasOfflineText = statuses.has( 'OFFLINE' );
    const hasLiveText = statuses.has( 'LIVE' );

    if ( ( isOffline || hasOfflineText ) && ( isLive || hasLiveText ) ) return 'unknown';
    if ( isOffline || hasOfflineText ) return 'offline';
    if ( isLive || hasLiveText ) return channelStatus === 'offline' ? 'unknown' : 'live';

    return channelStatus;
  }

  private getPlayerStatus ( video: HTMLVideoElement | null ) : PlayerStatus {
    return video ? video.ended ? 'ended' : video.paused ? 'paused' : video.seeking ? 'seeking' :
      video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA ? 'waiting' : 'playing' : 'absent';
  }

  private getConnectionStatus ( video: HTMLVideoElement | null, playerStatus: PlayerStatus ) : ConnectionStatus {
    return video ? video.error ? 'disrupted' : playerStatus === 'playing' ? 'stable' : 'unknown' : 'unknown';
  }

  private getPageState () : TwitchPageState {
    const { type, login } = this.getPageInfo();
    const playerStatus = this.getPlayerStatus( this.video );

    const channel = type === 'channel' && login && this.player
      ? this.getChannelState( this.player, login )
      : { streamer: null, channelStatus: 'unknown' as ChannelStatus, streamId: null };

    const channelStatus = type === 'channel' && this.player
      ? this.getDomChannelStatus( this.player, channel.channelStatus )
      : channel.channelStatus;

    return {
      type, login, streamer: channel.streamer, channelStatus, hasPlayer: !! this.player,
      streamId: channelStatus === 'live' ? channel.streamId : null,
      playerStatus, connectionStatus: this.getConnectionStatus( this.video, playerStatus )
    };
  }

  private sameState ( a: TwitchPageState, b: TwitchPageState ) : boolean {
    return a.type === b.type && a.login === b.login && a.channelStatus === b.channelStatus &&
      a.streamId === b.streamId && a.playerStatus === b.playerStatus && a.connectionStatus === b.connectionStatus &&
      a.hasPlayer === b.hasPlayer && a.streamer?.twitchId === b.streamer?.twitchId &&
      a.streamer?.login === b.streamer?.login && a.streamer?.displayName === b.streamer?.displayName;
  }

  private refresh ( force: boolean = false ) : void {
    if ( this.stopped ) return;

    const nextPlayer = this.findPlayer();

    if ( this.player !== nextPlayer ) {
      this.player = nextPlayer;
      this.bindVideo( this.player?.querySelector< HTMLVideoElement >( 'video' ) ?? null );
      this.bindObservers();
    }

    this.bindVideo( this.player?.querySelector< HTMLVideoElement >( 'video' ) ?? null );

    const next = this.getPageState();
    if ( this.state && this.sameState( this.state, next ) && ! force ) return;

    this.state = next;
    try { this.action( next ) }
    catch ( err ) { console.error( 'Twitch Watch Stats: Observer action failed', err ) }
  }

  private scheduleRefresh = () : void => {
    if ( this.stopped || this.frame ) return;
    this.frame = requestAnimationFrame( () => { this.frame = 0; this.refresh() } );
  };

  private onVideoChange = () : void => this.scheduleRefresh();

  private bindVideo ( next: HTMLVideoElement | null ) : void {
    if ( this.video === next ) return;
    if ( this.video ) for ( const event of VIDEO_EVENTS ) this.video.removeEventListener( event, this.onVideoChange );
    if ( this.video = next ) for ( const event of VIDEO_EVENTS ) this.video.addEventListener( event, this.onVideoChange );
  }

  private getObserverRoot ( element: HTMLElement | null ) : HTMLElement | null {
    for ( let level = 0; element?.parentElement && level < 5; level++ ) element = element.parentElement;
    return element;
  }

  private bindObservers () : void {
    const nextRoot = this.getObserverRoot( this.player );
    if ( this.root === nextRoot && this.parentObserver ) return;

    this.playerObserver?.disconnect();
    this.parentObserver?.disconnect();
    this.root = nextRoot;
    this.parentObserver = new MutationObserver( this.scheduleRefresh );

    if ( ! this.root ) {
      this.parentObserver.observe( document.body ?? document.documentElement, { childList: true, subtree: true } );
      return;
    }

    this.playerObserver = new MutationObserver( this.scheduleRefresh );
    this.playerObserver.observe( this.root, {
      childList: true, subtree: true, attributes: true, characterData: true,
      attributeFilter: [ 'data-a-target', 'class' ]
    } );

    for ( let element = this.root.parentElement; element; element = element.parentElement )
      this.parentObserver.observe( element, { childList: true } );
  }

  public constructor (
    private readonly action: TwitchPageStateListener,
    private readonly checkpointInterval: number
  ) {}

  public start () : void {
    if ( this.stopped || this.timer ) return;

    this.player = this.findPlayer();
    this.bindVideo( this.player?.querySelector< HTMLVideoElement >( 'video' ) ?? null );
    this.bindObservers();
    this.refresh();

    this.timer = window.setInterval( () => this.refresh( true ), this.checkpointInterval );
  }

  public stop () : void {
    if ( this.stopped ) return;

    this.stopped = true;
    if ( this.timer ) window.clearInterval( this.timer );
    if ( this.frame ) cancelAnimationFrame( this.frame );

    this.timer = this.frame = 0;
    this.playerObserver?.disconnect();
    this.parentObserver?.disconnect();
    this.bindVideo( null );
  }
}


export const observe = ( action: TwitchPageStateListener, checkpointInterval: number ) => {
  const twitch = new Twitch( action, checkpointInterval );
  twitch.start();

  return () => twitch.stop();
};
