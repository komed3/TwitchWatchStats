# Twitch Watch Stats

Twitch Watch Stats (TWS) is a Firefox extension that tracks livestream watch time and provides detailed statistics about viewing activity on Twitch.

It records watched channels across multiple tabs, stores viewing intervals locally and provides an interactive dashboard for analysing the collected data.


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

TWS uses a content script on Twitch pages to observe the player and extract the current channel state.

The extension does not use the Twitch API. Instead, it reads information available in the Twitch page, including streamer identity and channel status, and observes the HTML video element.

The observer reacts to player events and relevant DOM changes. It also performs periodic checkpoints to detect changes that might otherwise go unnoticed.

A channel is considered active when:

- The current page represents a channel.
- The channel is live.
- The player is playing, waiting or seeking.
- A valid streamer identity is available.

Paused, ended or offline playback is not counted as active watch time.
