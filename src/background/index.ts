import type { TwitchStateMessage } from '../types/tracking';
import { initializeDatabase } from '../database';
import { recordTwitchState, recoverTracking } from './tracker';


let queue: Promise< void > = Promise.resolve();
