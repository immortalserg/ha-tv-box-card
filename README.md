# TV Box & IPTV Card

Three independent Lovelace cards for controlling a compatible TV box, launching online TV streams and controlling audio devices with internet radio. One JavaScript resource, no third-party Lovelace card dependencies. Works with Home Assistant's Android TV Remote integration and any other remote/media-player integration supporting the configured actions.

## Installation

**HACS (custom repository)**: Add `immortalserg/ha-tv-box-card` as a custom repository, category **Dashboard**. Download TV Box & IPTV Card and reload the dashboard. If needed, add the JavaScript resource `/hacsfiles/ha-tv-box-card/ha-tv-box-card.js` as a JavaScript module.

**Manual**: Copy `ha-tv-box-card.js` to `config/www/ha-tv-box-card.js`, add `/local/ha-tv-box-card.js` as a JavaScript module under Settings → Dashboards → Resources and refresh the browser.

## Add the cards

In the dashboard card picker, select **TV Box Remote**, **IPTV Channels** or **Online Radio**. The visual editor supports devices, channel names/logos/URLs, app shortcuts, language and display options. Advanced options can be set using the YAML editor.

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

### Import channels by country

Open the **IPTV Channels** card editor and find **Channel catalog**. Select a source:

- **IPTV-org** — its live public [worldwide M3U playlist](https://github.com/iptv-org/iptv).
- **Free-TV / IPTV** — the generated M3U playlist from [Free-TV/IPTV](https://github.com/Free-TV/IPTV/tree/master/lists), including its country-specific lists. No fork or copied stream collection is needed.
- **Custom playlist** — paste an HTTP(S) URL or a Home Assistant local resource path, then click **Load catalog**. Or use **Import M3U file** to read an existing `.m3u` / `.m3u8` file directly from your computer.

Choose a country, optionally search by channel name, then click **Add** on an individual channel or **Add all channels from country** to add the whole selected country (the search does not limit this bulk action). The catalog detects already-added streams by URL and channel ID/name and leaves existing settings intact. Logo URLs are imported from `tvg-logo`. The saved channels and catalog are paginated; the card itself also supports country filtering and paging.

Country codes come from `tvg-country` or the two-letter suffix of `tvg-id`, such as `ExampleTV.us@HD`. Channels without a country appear under **Unknown country**. Country names are translated according to the card language. The public catalogs are downloaded on demand; the browser needs internet access and the source must permit cross-origin requests. If loading fails, download the file yourself and import it locally. Catalog URLs and logo URLs are not copied into a bundled public database.

To keep a private playlist available between editing sessions, copy it to `config/www/tv-box-card/canal.m3u` and enter `/local/tv-box-card/canal.m3u` as the custom playlist address. Note that files in Home Assistant's `www` directory may be accessible to unauthenticated visitors; do not place credential-bearing playlists there if your instance is publicly accessible. For such playlists, use the local file import instead and keep dashboard access restricted. Only the chosen channels are stored in the dashboard YAML, not the entire imported catalog. File imports are kept in memory while the editor is open. Do not share a dashboard YAML containing private stream URLs.

```yaml
# Optional settings for the IPTV card
catalog_source: free_tv  # iptv_org, free_tv, or custom
show_country_filter: true
# playlist_url: /local/tv-box-card/canal.m3u  # custom source only
```

Each imported channel can include `country`, `tvg_id`, `group`, and `logo`. RTMP, RTSP and SRT URLs are retained in addition to HTTP(S), but actual playback depends on the selected media player or script. Some streams require custom headers; these are marked in the catalog, but headers are not passed to the existing playback actions. Channel availability, rights and playback compatibility vary; use only streams you are entitled to watch.

### Online Radio / audio devices

Add **Online Radio** (`custom:online-radio-card`) to control speakers, receivers and other Home Assistant media players, even if you do not use radio.

```yaml
type: custom:online-radio-card
title: Online Radio
columns: 4
devices:
  - name: Living room Wi-Fi speaker
    media_player: media_player.living_room_speaker
  - name: LAN receiver
    media_player: media_player.receiver
  - name: Bluetooth speaker (via HA bridge)
    media_player: media_player.bluetooth_speaker
channels: []
```

Replace the example entity IDs with existing entities from your Home Assistant installation. Wi-Fi and Ethernet speakers (Cast, Sonos, DLNA, Music Assistant, etc.) work through their respective media-player integrations. A Bluetooth speaker needs a compatible host or bridge exposing a `media_player` entity; this card does not pair speakers or implement Bluetooth audio transport. Supported controls depend on the integration and its reported `supported_features`.

The card displays the selected device's state, media title and artist when available, and provides power, play, pause, stop, mute, volume up/down and an adjustable volume slider. It sends streams to the selected device, not to the dashboard's browser. The direct audio media type defaults to `audio/mpeg` (or an inferred audio MIME type for a catalog entry with codec metadata). Override it with `media_type` for the device or `type` for an individual station if needed.

**Radio station catalog:** in the visual editor select a source and click **Load catalog**.

- [Radio Playlists](https://github.com/AlonDrilich/radio-playlists): choose a country or genre playlist.
- [Verified Radio Streams](https://github.com/eyalev/verified-radio-streams): choose a country from its JSON index.
- [Radio Browser](https://www.radio-browser.info/): choose a country and load stations directly from its public API.
- Custom playlist: enter an M3U/M3U8 URL or import a local file.

Choose a list and click **Load stations**; add individual streams or all stations in the selected list/country/genre. Search does not restrict bulk import. Country and genre filters use whatever metadata the source provides: not every source supplies both, and logos are displayed when provided. Mark saved stations as favorites in the editor and use **Favorites only** in the card. Only selected stations are saved in your dashboard. Sources are fetched on demand; if an external API is down or blocks CORS, import a local M3U instead. No external stream is guaranteed to work on every audio device.

```yaml
# Optional radio settings
catalog_source: radio_playlists # verified_radio, radio_browser, or custom
show_controls: true
show_genre_filter: true
show_country_filter: true
show_url: true
# Example of adding a station manually
channels:
  - name: My favorite station
    url: https://example.com/radio.mp3
    country: LU
    genre: Jazz
    favorite: true
```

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

## Languages

All three cards and their visual editors support 16 languages offline. Select **Language → Automatic** (the default) to follow Home Assistant, or choose a language independently for each card.

| Code | Language | Code | Language |
|---|---|---|---|
| `en` | English | `ar` | العربية |
| `de` | Deutsch | `zh` | 简体中文 |
| `es` | Español | `ja` | 日本語 |
| `fr` | Français | `ko` | 한국어 |
| `it` | Italiano | `lb` | Lëtzebuergesch |
| `nl` | Nederlands | `pt` | Português |
| `pl` | Polski | `tr` | Türkçe |
| `ru` | Русский | `uk` | Українська |

Regional variants such as `pt-BR` or `es-MX` use the matching base language. Unsupported languages fall back to English. Arabic uses right-to-left layout, while the TV remote directional buttons retain their physical positions. Device and station names and imported genre names remain unchanged; country names are localized using the browser's locale data. The card-picker names are stable English names.

## Configuration

| Option | Default | Description |
|---|---|---|
| `title` | localized title | Heading |
| `language` | `auto` | Automatically follow Home Assistant or select one of the 16 supported languages |
| `devices` | `[]` | Named list of `remote`, `media_player`, optional `status_entity` entities |
| `selector` | none | Optional shared `input_select.*` |
| `show_selector` | `true` | Device selector |
| `show_status` | `true` | Player status based on status entity, remote or media player |
| `playback` | `direct` | `direct` or `script` |
| `script` | none | Script entity ID for script playback |
| `media_type` | `url` | Default media content type |
| `show_url` | `true` | Remote and radio: show URL field |
| `hold_mode` | `hold` | Remote only: `hold` (hold_secs=.6) or `repeat` (3 repetitions) |
| `keys` | built-in Android commands | Remote only: YAML mapping of individual button commands |
| `apps` | `[]` | Remote only: list of `name`, `activity` |
| `columns` | `5` | IPTV and radio: 1–10 |
| `channels` | `[]` | IPTV and radio: list of `name`, `url`, optional `logo`, `type`, `show_name` |
| `show_names` | `true` | IPTV and radio: show titles under logos; text-only channels always show titles |
| `show_search` | `true` | IPTV and radio: search names |
| `show_country_filter` | `true` | IPTV and radio: filter saved channels by country |
| `catalog_source` | `iptv_org` / `radio_playlists` | IPTV: `iptv_org`, `free_tv`, `custom`; radio: `radio_playlists`, `verified_radio`, `radio_browser`, `custom` |
| `show_controls` | `true` | Radio only: audio device controls |
| `show_genre_filter` | `true` | Radio only: show genre filter when metadata is present |
| `playlist_url` | none | Custom playlist URL or local path |

Each device can override `power_command`, `keys` and `media_type` (direct playback only). Key IDs are `power`, `play`, `mute`, `menu`, `back`, `up`, `home`, `left`, `ok`, `right`, `volume_down`, `down`, `volume_up`.

## Development

```sh
npm test
npm run check
```

The project includes parser and simulated Home Assistant action/editor tests. Hardware integration validation is still required. See [HA custom cards](https://contributors.home-assistant.io/frontend/custom-ui/card/) and [Android TV Remote](https://www.home-assistant.io/integrations/androidtv_remote/) for integration details.
