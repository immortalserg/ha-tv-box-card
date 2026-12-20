# TV Box & IPTV Card

Two independent Lovelace cards for controlling a compatible TV box and launching your own online TV streams. One JavaScript resource, no third-party Lovelace card dependencies. Works with Home Assistant's Android TV Remote integration and any other remote/media-player integration supporting the configured actions.

## Installation

**HACS (custom repository)**: Add `immortalserg/ha-tv-box-card` as a custom repository, category **Dashboard**. Download TV Box & IPTV Card and reload the dashboard. If needed, add the JavaScript resource `/hacsfiles/ha-tv-box-card/ha-tv-box-card.js` as a JavaScript module.

**Manual**: Copy `ha-tv-box-card.js` to `config/www/ha-tv-box-card.js`, add `/local/ha-tv-box-card.js` as a JavaScript module under Settings → Dashboards → Resources and refresh the browser.

## Add the cards

In the dashboard card picker, select **TV Box Remote** or **IPTV Channels**. The visual editor supports devices, channel names/logos/URLs, app shortcuts, language and display options. Advanced options can be set using the YAML editor.

### TV Box Remote

```yaml
type: custom:tv-box-remote-card
devices:
  - name: Living room
    remote: remote.living_room_tv
    media_player: media_player.living_room_cast
    status_entity: media_player.living_room_tv
  - name: Bedroom
    remote: remote.bedroom_tv
    media_player: media_player.bedroom_cast
apps:
  - name: YouTube
    activity: https://www.youtube.com
  - name: Plex
    activity: plex://
```

Control power, play/pause, mute, back, home, menu, navigation and volume. A 500 ms or longer press sends a long press on release. The URL field sends a configured media URL to the selected playback device. App shortcuts invoke `remote.turn_on` with `activity` (the remote must support launching activities).

### IPTV Channels

```yaml
type: custom:iptv-channels-card
columns: 5
devices:
  - name: Living room
    remote: remote.living_room_tv
    media_player: media_player.living_room_cast
channels:
  - name: My channel
    url: https://example.com/live.m3u8
    logo: /local/icons/my-channel.png
    type: application/x-mpegURL
  - name: News
    url: https://example.com/news.m3u8
```

The URLs above are placeholders; supply streams you have permission to use. The project does not include IPTV subscriptions, playlists, or channel logos. Selecting a channel starts playback **on the configured media player**, not in the dashboard browser. HLS, DASH and other formats depend on that player's integration and capabilities. The `type` value is integration-dependent. For Android TV Remote use supported types such as `url`; Cast devices may need an appropriate MIME type. Some Android TV boxes require a separate Cast entity or a custom playback script to play stream URLs.

### Synchronize the device selector

For independent cards without a helper, each retains its own selection while mounted. To synchronize them, create an input select helper with options exactly matching the `devices[].name` values (for example `Living room` and `Bedroom`). Configure the **same** selector and devices list on both cards:

```yaml
selector: input_select.tv_player
```

Optionally set `show_selector: false` on the IPTV card, so the remote card becomes the common selector. A missing or unmatched helper value never silently redirects commands to a default device.

### Existing playback script

The cards can call an existing Home Assistant script rather than playing via `media_player.play_media`. This preserves compatibility with installations that already have customized playback logic:

```yaml
playback: script
script: script.play
```

The call provides `url`, `player` (the selected device's configured `media_player` entity), and `type` (channel-specific, then card `media_type`, otherwise `url`). The script must exist and support those parameters. No script is created automatically.

## Configuration

| Option | Default | Description |
|---|---|---|
| `title` | localized title | Heading |
| `language` | `auto` | `auto`, `en`, `ru`, `fr`, `de` |
| `devices` | `[]` | Named list of `remote`, `media_player`, optional `status_entity` entities |
| `selector` | none | Optional shared `input_select.*` |
| `show_selector` | `true` | Device selector |
| `show_status` | `true` | Player status based on status entity, remote or media player |
| `playback` | `direct` | `direct` or `script` |
| `script` | none | Script entity ID for script playback |
| `media_type` | `url` | Default media content type |
| `show_url` | `true` | Remote only: show URL field |
| `hold_mode` | `hold` | Remote only: `hold` (hold_secs=.6) or `repeat` (3 repetitions) |
| `keys` | built-in Android commands | Remote only: YAML mapping of individual button commands |
| `apps` | `[]` | Remote only: list of `name`, `activity` |
| `columns` | `5` | IPTV only: 1–10 |
| `channels` | `[]` | IPTV only: list of `name`, `url`, optional `logo`, `type`, `show_name` |
| `show_names` | `true` | IPTV only: show titles under logos; text-only channels always show titles |
| `show_search` | `true` | IPTV only: search channel names |

Each device can override `power_command`, `keys` and `media_type` (direct playback only). Key IDs are `power`, `play`, `mute`, `menu`, `back`, `up`, `home`, `left`, `ok`, `right`, `volume_down`, `down`, `volume_up`.

## Development

```sh
npm test
npm run check
```

This initial version has simulated Home Assistant action tests, but still needs hardware integration validation. See [HA custom cards](https://contributors.home-assistant.io/frontend/custom-ui/card/) and [Android TV Remote](https://www.home-assistant.io/integrations/androidtv_remote/) for integration details.
