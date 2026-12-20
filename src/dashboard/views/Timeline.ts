import { ArrowLeftRight, ArrowUpDown, createElement, Home, Keyboard, Maximize, Minimize, Mouse, ZoomIn, ZoomOut } from 'lucide';

import type { ViewContext } from '../../types/dashboard';
import type { Streamer } from '../../types/database';
import { Empty } from '../components/Empty';
import { Heading } from '../components/Heading';
import { t } from '../utils';


type TimelineMode = 'compact' | 'streamers';

interface TimelineEntry {
  streamer: Streamer;
  start: number;
  end: number;
  row: number;
  color: string;
}


export const Timeline = () => {
  return ``;
};
