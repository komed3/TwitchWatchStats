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
