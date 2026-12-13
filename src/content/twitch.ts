import type {
  ChannelStatus, ConnectionStatus, PlayerStatus, ReactFiber, StreamerIdentity,
  TwitchElement, TwitchPageState, TwitchPageStateListener, TwitchPageType, TwitchUserState
} from '../types/twitch';


const PLAYER_SELECTOR = '[data-a-target="video-player"]';

const VIDEO_EVENTS = [
  'play', 'playing', 'pause', 'ended', 'emptied', 'waiting', 'seeking', 'seeked',
  'stalled', 'error', 'abort', 'loadeddata', 'canplay'
];

const RESERVED_ROUTES = new Set( [
  'directory', 'videos', 'clip', 'clips', 'collections', 'settings', 'downloads', 'wallet',
  'inventory', 'subscriptions', 'turbo', 'search', 'jobs', 'p', 'moderator', 'popout', 'embed',
  'drops', 'friends', 'messages', 'user', 'prime', 'bits', 'store'
] );


function getPageInfo () : { type: TwitchPageType; login: string | null } {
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
