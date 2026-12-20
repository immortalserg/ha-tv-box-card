import {test} from 'node:test';
import assert from 'node:assert/strict';
globalThis.HTMLElement=class{};globalThis.customElements={get:()=>null,define:()=>{}};globalThis.window={};
const {parseM3U,channelCountry,countryOptions,mergeChannels,CATALOG_SOURCES,mediaURL}=await import('../ha-tv-box-card.js');
const sample=`\uFEFF#EXTM3U x-tvg-url="https://example.com/guide.xml"\r
#EXTINF:-1 tvg-id="Example.uk@HD" tvg-logo="https://example.com/logo.png" group-title="News, weather",Example TV (720p)\r
https://example.com/one.m3u8\r
#EXTINF:-1 tvg-id="Shared.lu" tvg-country="LU" group-title="Luxembourg",My Channel 1\r
https://example.com/lu1.m3u8\r
#EXTINF:-1 tvg-id="Shared.lu" tvg-country="LU" group-title="Luxembourg",My Channel 2\r
https://example.com/lu2.m3u8\r
#EXTINF:-1 tvg-id="Other.de@SD" http-user-agent="agent" group-title="General",Other, News\r
#EXTVLCOPT:http-referrer=https://example.com/\r
rtmp://example.com/live/other\r
#EXTINF:-1 group-title="General",Unknown Country\r
srt://example.com:1234\r
#EXTINF:-1 tvg-id="Bad.ru",Bad\r
javascript:alert(1)\r
`;
test('parse supplied IPTV-org and Free-TV formats, keep distinct same-EPG channels',()=>{const r=parseM3U(sample);assert.equal(r.channels.length,5);assert.equal(r.skipped,1);assert.deepEqual(r.channels.map(c=>c.country),['GB','LU','LU','DE','ZZ']);assert.equal(r.channels[0].name,'Example TV (720p)');assert.equal(r.channels[0].group,'News, weather');assert.equal(r.channels[0].logo,'https://example.com/logo.png');assert.equal(r.channels[3].name,'Other, News');assert.equal(r.channels[3].requires_headers,true);assert.equal(channelCountry({tvg_id:'Any.ua@HD'}),'UA');assert.ok(mediaURL('srt://example.com:1234'));});
test('country totals, localized names and missing country',()=>{const r=parseM3U(sample).channels;const countries=countryOptions(r,'ru',{unknownCountry:'Неизвестно'});assert.equal(countries.find(x=>x.code==='LU').count,2);assert.equal(countries.find(x=>x.code==='DE').name,'Германия');assert.equal(countries.at(-1).code,'ZZ');});
test('adding country or selected stream avoids duplicates and preserves existing custom settings',()=>{const r=parseM3U(sample).channels;const existing=[{...r[1],logo:'/local/custom.png'}];const lu=r.filter(x=>x.country==='LU');const once=mergeChannels(existing,lu);assert.equal(once.length,2);assert.equal(once[0].logo,'/local/custom.png');assert.equal(mergeChannels(once,lu).length,2);assert.equal(mergeChannels([r[0]],[{name:'Example TV Ⓢ',tvg_id:'Example.uk',url:'https://example.com/alternate'}]).length,1);assert.equal(mergeChannels([r[0]],[{name:'A new name',url:r[0].url}]).length,1);});
test('public source URLs and invalid playlist handling',()=>{assert.equal(CATALOG_SOURCES.iptv_org,'https://iptv-org.github.io/iptv/index.m3u');assert.equal(CATALOG_SOURCES.free_tv,'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8');assert.equal(parseM3U('not a playlist').channels.length,0);assert.equal(parseM3U('#EXTINF:-1,Missing URL').skipped,1);});
