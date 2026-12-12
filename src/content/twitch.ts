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
