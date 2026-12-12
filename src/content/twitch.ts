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
