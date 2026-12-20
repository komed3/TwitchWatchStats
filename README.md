# Twitch Watch Stats

**Twitch Watch Stats (TWS) is a Firefox extension that tracks livestream watch time and provides detailed statistics about viewing activity on Twitch.**

It records watched channels across multiple tabs, stores viewing intervals locally and provides an interactive dashboard for analysing the collected data.

![Timeline in Light and Dark Mode](screenshots/timeline.png)


## Features

- Tracks live channel playback across multiple Twitch tabs.
- Records individual viewing intervals with timestamps.
- Identifies streamers by their Twitch user ID and keeps track of previous login names.
- Tracks multiple streamers concurrently.
- Provides aggregated statistics by day, week, month and year.
- Displays watch time, activity and streamer statistics.
- Includes yearly activity calendars and daily charts.
- Provides a timeline showing when individual streamers were watched, including overlapping sessions.
- Supports database import and export.


## Tracking

**TWS** uses a content script on Twitch pages to observe the player and extract the current channel state.

The extension does not use the Twitch API. Instead, it reads information available in the Twitch page, including streamer identity and channel status, and observes the HTML video element.

The observer reacts to player events and relevant DOM changes. It also performs periodic checkpoints to detect changes that might otherwise go unnoticed.

A channel is considered active when:

- The current page represents a channel.
- The channel is live.
- The player is playing, waiting or seeking.
- A valid streamer identity is available.

Paused, ended or offline playback is not counted as active watch time.

### Viewing intervals

Each tracked session is stored as a viewing interval containing:

- Streamer ID
- Start timestamp
- End timestamp, if closed
- Last checkpoint timestamp

Intervals are maintained independently for each streamer. Watching multiple channels in separate tabs therefore records overlapping intervals.

Short interruptions can be merged into an existing interval. This avoids unnecessary fragmentation when playback briefly stops or the player changes state.

If a checkpoint is missed for too long, the interval is closed at the last known checkpoint rather than assuming that playback continued.

The background script also handles tab removal and navigation. A periodic cleanup checks active tabs against their current Twitch URLs and closes stale intervals.


## Data storage

All tracking data is stored locally in the browser using IndexedDB. No external database or server is involved.

The database contains the following object stores:

| Store | Contents |
| --- | --- |
| `streamers` | Streamer identities and metadata |
| `intervals` | Individual viewing intervals |
| `activeTabs` | Currently tracked browser tabs |
| `dailyStats` | Aggregated daily watch time |
| `meta` | Extension settings and metadata |

Streamer records use the Twitch user ID as their identity. Login names are stored separately, with previous names retained as aliases when a streamer changes their login.

### Daily aggregation

Raw intervals are aggregated into daily statistics. Intervals spanning multiple calendar days are split at local midnight.

Each daily record contains the date, streamer ID, total watch time and interval count.

Dashboard statistics are calculated from these daily records. This keeps the original interval data separate from the aggregated data used for reporting.

### Import and export

The persistent database data can be exported as a JSON file and imported again later.

An export includes the database schema version, export timestamp, streamers, intervals, daily statistics and metadata.

Runtime state such as currently tracked browser tabs is not included.

Importing a backup replaces the existing database contents. The extension validates the data and schema version before importing it.


## Dashboard

The dashboard is opened through the browser toolbar button.

### Overview

The overview displays the statistics for a selected year:

- Total watch time
- Active days
- Average watch time per active day
- Number of tracked streamers

A daily chart can display watch time, streamer count or average watch time per streamer.

A table lists the five most-watched streamers for the selected year.

### Live streams

The live view displays currently tracked streamers, their active tabs and the current duration of their open viewing intervals.

It also indicates whether tracking updates are current, delayed or stale.

### Periods

The periods view groups daily statistics by:

- Day
- Calendar week
- Month
- Year

A date range can be used to limit the displayed results.

The table includes total watch time, active days, daily averages, maximum daily watch time, streamer count and average watch time per streamer.

### Streamers

The streamer view lists all recorded streamers and their aggregated statistics.

Selecting a streamer opens a detail view containing:

- Total watch time
- Active days
- Average watch time per day
- Maximum daily watch time
- Yearly activity calendars

### Timeline

The timeline visualises recorded viewing intervals on a shared time axis.

It provides two display modes:

- **Compact:** Intervals are arranged in rows to show viewing activity across all selected streamers.
- **Streamers:** Each streamer has a dedicated row.

Each streamer is assigned a consistent colour. Intervals can be displayed with streamer names when sufficient space is available.

The timeline supports:

- Horizontal and vertical panning by dragging
- Horizontal zooming with the mouse wheel
- Keyboard navigation using the arrow keys or WASD
- Zooming with `+` and `-`
- Streamer selection
- Resetting the current view
- Fullscreen mode

The timeline uses the original interval timestamps rather than daily aggregates. This allows individual viewing sessions and overlapping streams to be inspected at their recorded time resolution.

### Import / Export

The database can be backed up to a JSON file or restored from an existing backup.

### Settings

The following tracking options can be configured:

| Option | Default | Description |
| --- | ---: | --- |
| Checkpoint interval | 5 minutes | Time between periodic tracking updates |
| Checkpoint tolerance | 5 minutes | Additional time before a missed checkpoint is considered stale |
| Interval reuse window | 30 seconds | Maximum interruption that can be merged into an existing interval |
| Cleanup interval | 1 hour | Time between background cleanup runs |


## Technical structure

The extension is implemented in TypeScript without a frontend framework.

It uses native browser APIs, IndexedDB and template-based HTML rendering. Tailwind CSS is used for dashboard styling, and Lucide provides the icons.

### Main components

| Path | Responsibility |
| --- | --- |
| `src/scripts/content.ts` | Starts the Twitch page observer |
| `src/scripts/background.ts` | Handles messages, tab events and cleanup |
| `src/core/Twitch.ts` | Reads Twitch page and player state |
| `src/core/Tracker.ts` | Maintains streamers, tabs and viewing intervals |
| `src/core/Database.ts` | IndexedDB access, validation and backup operations |
| `src/core/Aggregator.ts` | Converts viewing intervals into daily statistics |
| `src/core/Options.ts` | Loads and stores tracking options |
| `src/dashboard/` | Dashboard application and views |
| `src/dashboard/hooks/useDashboard.ts` | Loads dashboard data and coordinates updates |
| `src/dashboard/hooks/useStats.ts` | Calculates dashboard statistics |
| `src/types/` | Shared TypeScript definitions |
| `locales/` | English and German translations |
| `scripts/build.mjs` | Builds the extension |


## Development

### Build environment

The release build uses the following environment:

- Ubuntu 24.04 LTS (x86_64)
- Node.js 24.14.0
- npm 11.9.0
- Firefox 140 or later as the target platform

### Requirements

- [Node.js 24.14.0](https://nodejs.org/)
- npm 11.9.0

### Install dependencies

```bash
npm ci
```

### Type checking

```bash
npm run check
```

### Build

```bash
npm run build
```

The build output is written to the `dist/` directory.

It contains the bundled JavaScript, compiled CSS, manifest, dashboard HTML, icons and generated browser locale files.

For automated Mozilla Add-ons source code builds, the following command is provided:

```bash
npm run build-for-amo
```

It runs the same build process as `npm run build`.

### Temporary installation

1. Build the extension.
2. Open `about:debugging` in Firefox.
3. Select **This Firefox**.
4. Choose **Load Temporary Add-on**.
5. Select `dist/manifest.json`.


## Browser compatibility

**Twitch Watch Stats** is developed for Firefox and requires Firefox 140 or later.

The extension uses Firefox WebExtension APIs and is not currently designed for Chromium-based browsers.


## Privacy

Tracking data is stored locally in the browser profile.

The extension does not use the Twitch API, send viewing data to an external service or require an account.

The declared WebExtension data collection permissions specify that no data collection is required.


## License

**Twitch Watch Stats** is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.  
© Copyright 2026 Paul Köhler (komed3).
