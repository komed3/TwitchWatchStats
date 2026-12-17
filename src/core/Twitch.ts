import { CHECKPOINT_INTERVAL } from './const';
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
  private rootParent: HTMLElement | null = null;
  private state: TwitchPageState | null = null;
  private frame = 0;
  private timer = 0;
  private stopped = false;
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

  public constructor ( private readonly action: TwitchPageStateListener ) {}
}
