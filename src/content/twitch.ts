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
