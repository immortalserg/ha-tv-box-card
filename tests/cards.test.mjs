import {test} from 'node:test';
import assert from 'node:assert/strict';
// Minimal DOM double for element rendering/event routing. This isn't a browser layout test.
class Node {
  constructor(tag='host'){this.tagName=tag;this.children=[];this.events={};this.style={setProperty(){}};this.classList={add:(name)=>{this.className=(this.className||'')+' '+name;}};}
  attachShadow(){return this.shadowRoot=new Node('shadow');}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node);}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  setAttribute(name,value){this[name]=value;}
  addEventListener(name,fn){(this.events[name]??=[]).push(fn);}
  dispatchEvent(event){for(const fn of this.events[event.type]||[])fn(event);return true;}
  fire(name,props={}){this.dispatchEvent({type:name,preventDefault(){},detail:1,...props});}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}
  find(predicate){return predicate(this)?this:this.children.map(c=>c.find(predicate)).find(Boolean);}
}
const registry=new Map();globalThis.HTMLElement=Node;globalThis.customElements={get:t=>registry.get(t),define:(t,c)=>registry.set(t,c)};globalThis.document={createElement:t=>registry.has(t)?new(registry.get(t))():new Node(t)};globalThis.window={};
await import('../ha-tv-box-card.js');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const devices=[{name:'TV',remote:'remote.tv',media_player:'media_player.tv'},{name:'Other',remote:'remote.other',media_player:'media_player.other'}];
const states={'remote.tv':{state:'on'},'remote.other':{state:'on'},'media_player.tv':{state:'playing'},'media_player.other':{state:'idle'},'input_select.tv':{state:'TV'}};
test('two cards route commands through shared helper and preserve input',async()=>{const calls=[];let hass={language:'ru',states:{...states},callService:async(...a)=>calls.push(a)};const r=document.createElement('tv-box-remote-card'), i=document.createElement('iptv-channels-card');r.setConfig({devices,selector:'input_select.tv'});i.setConfig({devices,selector:'input_select.tv',channels:[{name:'News',url:'https://example.com/news.m3u8'}]});r.hass=hass;i.hass=hass;
  const up=r.shadowRoot.find(n=>n['aria-label']==='Вверх');assert.equal(up.disabled,false);up.fire('click');await tick();assert.equal(calls[0][2].entity_id,'remote.tv');
  const input=r.shadowRoot.find(n=>n.id==='media-url');input.value='https://example.com/test.m3u8';input.fire('input');r._select.value='Other';r._select.fire('change');await tick();assert.equal(calls[1][2].option,'Other');
  hass={...hass,states:{...states,'input_select.tv':{state:'Other'}}};r.hass=hass;i.hass=hass;assert.equal(r.shadowRoot.find(n=>n.id==='media-url'),input);assert.equal(input.value,'https://example.com/test.m3u8');i.shadowRoot.find(n=>n['aria-label']==='News').fire('click');await tick();assert.equal(calls[2][2].entity_id,'media_player.other');
  i.shadowRoot.find(n=>n.type==='search').value='missing';i.shadowRoot.find(n=>n.type==='search').fire('input');assert.ok(i.shadowRoot.find(n=>n.textContent==='Каналы не найдены.'));
  r.hass={...hass,states:{...states,'input_select.tv':{state:'unknown'}}};assert.equal(up.disabled,true);
});
test('visual editor emits config changes when adding channels',()=>{const e=document.createElement('ha-tv-box-card-editor');e.setConfig({type:'custom:iptv-channels-card',devices,channels:[]});e.hass={language:'en',states};let config;e.addEventListener('config-changed',ev=>{config=ev.detail.config;});const section=e.shadowRoot.find(n=>n.tagName==='section'&&n.children[0].textContent==='Channels');section.find(n=>n.className==='add').fire('click');assert.equal(config.channels.length,1);assert.equal(config.channels[0].name,'Channel 1');});

test('catalog UI adds one then all channels of the chosen country, even with search active',()=>{const e=document.createElement('ha-tv-box-card-editor');e.setConfig({type:'custom:iptv-channels-card',devices,channels:[]});e.hass={language:'ru',states};let saved;e.addEventListener('config-changed',ev=>{saved=ev.detail.config;});e._setCatalogText('#EXTM3U\n#EXTINF:-1 tvg-id="A.lu",Alpha\nhttps://example.com/a\n#EXTINF:-1 tvg-id="B.lu",Beta\nhttps://example.com/b\n#EXTINF:-1 tvg-id="C.fr",Other\nhttps://example.com/c');e._draw();let country=e.shadowRoot.find(n=>n['aria-label']==='Страна');country.value='LU';country.fire('change');const search=e.shadowRoot.find(n=>n['aria-label']==='Поиск каналов');search.value='Alpha';search.fire('input');e.shadowRoot.find(n=>n.className==='add-channel').fire('click');assert.equal(saved.channels.length,1);const all=e.shadowRoot.find(n=>n.className==='add-country');assert.equal(all.disabled,false);all.fire('click');assert.deepEqual(saved.channels.map(c=>c.name),['Alpha','Beta']);assert.equal(e.shadowRoot.find(n=>n.className==='add-country').disabled,true);});
test('loads Free-TV source and a local M3U via the editor',async()=>{const e=document.createElement('ha-tv-box-card-editor');e.setConfig({type:'custom:iptv-channels-card',devices,channels:[]});e.hass={language:'en',states};const m3u='#EXTM3U\n#EXTINF:-1 tvg-country="FR",Example\nhttps://example.com/fr';const previousFetch=globalThis.fetch;let requested;globalThis.fetch=async(url)=>{requested=url;return {ok:true,headers:{get:()=>null},text:async()=>m3u};};try{const select=e.shadowRoot.find(n=>n['aria-label']==='Catalog source');select.value='free_tv';select.fire('change');e.shadowRoot.find(n=>n.className==='load-playlist').fire('click');await tick();assert.equal(requested,'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8');assert.equal(e._catalog[0].country,'FR');await e._loadCatalog({name:'local.m3u',size:m3u.length,text:async()=>m3u.replace('FR','LU')});assert.equal(e._catalog[0].country,'LU');assert.equal(e._catalogLabel,'local.m3u');}finally{globalThis.fetch=previousFetch;}});
test('large card limits displayed tiles and supports country filtering',()=>{const card=document.createElement('iptv-channels-card');const channels=Array.from({length:140},(_,i)=>({name:`Channel ${i}`,url:`https://example.com/${i}`,country:i<100?'US':'LU'}));card.setConfig({devices,channels});card.hass={language:'en',states};assert.equal(card._channelButtons.length,60);card._pager.find(n=>n.textContent==='Next').fire('click');assert.equal(card._channelButtons.length,60);const country=card.shadowRoot.find(n=>n['aria-label']==='Country');country.value='LU';country.fire('change');assert.equal(card._channelButtons.length,40);assert.ok(card._channelButtons.every(b=>Number(b.title.split(' ')[1])>=100));});

test('radio card selects audio devices, controls playback and volume, filters by genre and favorites',async()=>{
 const calls=[];const speakers=[{name:'Wi-Fi speaker',media_player:'media_player.wifi'},{name:'Bluetooth bridge',media_player:'media_player.bt',media_type:'music'}];
 const radio=document.createElement('online-radio-card');radio.setConfig({devices:speakers,channels:[{name:'Rock',url:'https://example.com/rock',country:'LU',genre:'Rock',favorite:true},{name:'Jazz',url:'https://example.com/jazz',country:'FR',genre:'Jazz'}]});
 const state={state:'playing',attributes:{supported_features:1|4|8|128|256|512|1024|4096|16384,volume_level:.4,media_title:'Current station'}};
 radio.hass={language:'en',states:{'media_player.wifi':state,'media_player.bt':{state:'idle',attributes:{supported_features:4|512|4096,volume_level:.2}}},callService:async(...a)=>calls.push(a)};
 assert.equal(radio._audioTitle.textContent,'Current station');assert.equal(radio._volume.value,40);
 radio.shadowRoot.find(n=>n['aria-label']==='Rock').fire('click');await tick();assert.deepEqual(calls[0],['media_player','play_media',{entity_id:'media_player.wifi',media_content_id:'https://example.com/rock',media_content_type:'audio/mpeg'}]);
 radio.shadowRoot.find(n=>n.className==='audio-pause').fire('click');await tick();assert.equal(calls[1][1],'media_pause');
 radio._select.value='Bluetooth bridge';radio._select.fire('change');assert.equal(radio._volume.value,20);assert.equal(radio.shadowRoot.find(n=>n.className==='audio-pause').disabled,true);
 radio._volume.value=35;radio._volume.fire('change');await tick();assert.deepEqual(calls[2],['media_player','volume_set',{entity_id:'media_player.bt',volume_level:.35}]);
 radio.shadowRoot.find(n=>n['aria-label']==='Jazz').fire('click');await tick();assert.equal(calls[3][2].entity_id,'media_player.bt');assert.equal(calls[3][2].media_content_type,'music');
 const genre=radio.shadowRoot.find(n=>n['aria-label']==='Genre');genre.value='rock';genre.fire('change');assert.equal(radio._channelButtons.length,1);assert.equal(radio._channelButtons[0].title,'Rock');
 genre.value='';genre.fire('change');const favorite=radio.shadowRoot.find(n=>n.type==='checkbox');favorite.checked=true;favorite.fire('change');assert.equal(radio._channelButtons.length,1);assert.equal(radio._channelButtons[0].title,'Rock');
 radio.hass={...radio.hass,states:{'media_player.bt':{state:'unavailable'}}};assert.equal(radio._volume.disabled,true);assert.equal(radio._channelButtons[0].disabled,true);
});

test('radio editor loads country index and M3U list, adds station and bulk adds without duplicates',async()=>{
 const e=document.createElement('ha-tv-box-card-editor');e.setConfig({type:'custom:online-radio-card',devices:[],channels:[]});e.hass={language:'en',states};let saved;e.addEventListener('config-changed',ev=>{saved=ev.detail.config;});
 const prev=globalThis.fetch;const requested=[];globalThis.fetch=async(url)=>{requested.push(url);return {ok:true,text:async()=>url.endsWith('index.json')?JSON.stringify({playlists:[{type:'country',id:'lu',name:'Luxembourg',stations:2,path:'countries/lu.m3u'},{type:'genre',id:'jazz',name:'Jazz',stations:1,path:'genres/jazz.m3u'}]}):'#EXTM3U\n#EXTINF:-1 tvg-logo="https://example.com/logo.png" radio="true",RTL\nhttps://example.com/rtl\n#EXTINF:-1 radio="true",Radio 2\nhttps://example.com/second'};};
 try{e.shadowRoot.find(n=>n.className==='load-playlist').fire('click');await tick();assert.equal(e._radioIndex.length,2);
 const group=e.shadowRoot.find(n=>n['aria-label']==='Select a country or genre');group.value='country:lu';group.fire('change');e.shadowRoot.find(n=>n.className==='load-stations').fire('click');await tick();
 assert.ok(requested[1].endsWith('/countries/lu.m3u'));assert.equal(e._catalog[0].country,'LU');
 e.shadowRoot.find(n=>n.className==='add-channel').fire('click');assert.equal(saved.channels.length,1);assert.equal(saved.channels[0].logo,'https://example.com/logo.png');
 e.shadowRoot.find(n=>n.className==='add-country').fire('click');assert.equal(saved.channels.length,2);assert.equal(e.shadowRoot.find(n=>n.className==='add-country').disabled,true);
 const station=e.shadowRoot.find(n=>n.tagName==='section'&&n.children[0].textContent==='Radio stations');const favorite=station.find(n=>n.type==='checkbox');favorite.checked=true;favorite.fire('change');assert.equal(saved.channels[0].favorite,true);
 }finally{globalThis.fetch=prev;}
});

test('all supported locales have complete dictionaries and render all three cards and their editors',async()=>{
 const {WORDS,LANGUAGES,languageFor,languageOptions}=await import('../ha-tv-box-card.js');
 const keys=Object.keys(WORDS.en).sort();
 assert.equal(Object.keys(LANGUAGES).length,16);
 assert.deepEqual(Object.keys(WORDS).sort(),Object.keys(LANGUAGES).sort());
 for(const lang of Object.keys(LANGUAGES)){
   assert.deepEqual(Object.keys(WORDS[lang]).sort(),keys,lang);
   assert.ok(keys.every(key=>typeof WORDS[lang][key]==='string'&&WORDS[lang][key].trim()),lang);
   assert.equal(languageFor({language:'auto'},{language:lang+'-XX'}),lang);
   for(const [type,title] of [['tv-box-remote-card','remote'],['iptv-channels-card','iptv'],['online-radio-card','radio']]){
     const card=document.createElement(type);
     card.setConfig({language:lang,devices,channels:[{name:'News',url:'https://example.com/news',country:'LU',genre:'Jazz'}]});
     card.hass={language:'en',states};
     assert.equal(card.shadowRoot.find(n=>n.tagName==='h2').textContent,WORDS[lang][title]);
     assert.equal(card.shadowRoot.find(n=>n.tagName==='ha-card').dir,lang==='ar'?'rtl':'ltr');
     const editor=document.createElement('ha-tv-box-card-editor');editor.setConfig({type:'custom:'+type,devices,language:lang});editor.hass={language:'en',states};
     const select=editor.shadowRoot.find(n=>n.tagName==='select'&&n.children.some(o=>o.value==='auto'));
     assert.equal(select.children.length,17);
     assert.equal(select.value,lang);
     assert.equal(editor.shadowRoot.find(n=>n.className==='editor').dir,lang==='ar'?'rtl':'ltr');
     assert.ok(editor.shadowRoot.find(n=>n.textContent===WORDS[lang].language));
   }
 }
 assert.equal(languageFor({}, {locale:{language:'pt-BR'}}),'pt');
 assert.equal(languageFor({language:'ES_mx'},{language:'en'}),'es');
 assert.equal(languageFor({language:'xx'},{language:'ru'}),'en');
 assert.equal(languageFor({language:'constructor'},{}),'en');
 assert.equal(languageOptions(WORDS.it)[0][1],'Automatica');
});

test('automatic and explicit language switching relocalizes status, catalog notices and new entry names',async()=>{
 const {WORDS}=await import('../ha-tv-box-card.js');
 const card=document.createElement('online-radio-card');
 card.setConfig({devices,language:'auto',channels:[{name:'My Radio',url:'https://example.com/radio',country:'IT'}]});
 card.hass={language:'en',states};assert.equal(card._statusText.textContent,'On');
 card.hass={language:'it-IT',states};assert.equal(card.shadowRoot.find(n=>n.tagName==='h2').textContent,WORDS.it.radio);assert.equal(card._statusText.textContent,WORDS.it.state_on);
 assert.ok(card.shadowRoot.find(n=>n['aria-label']===WORDS.it.country));
 card.setConfig({devices,language:'ar',channels:[]});
 assert.ok(card.shadowRoot.find(n=>n.textContent===WORDS.ar.noStations));
 const remote=document.createElement('tv-box-remote-card');remote.setConfig({language:'ar',devices});remote.hass={language:'en',states};
 assert.equal(remote.shadowRoot.find(n=>n.className==='keys').dir,'ltr');
 const e=document.createElement('ha-tv-box-card-editor');
 e.setConfig({type:'custom:online-radio-card',devices:[],channels:[],language:'auto'});e.hass={language:'en',states};
 e._catalogNotice='loading';e._draw();
 assert.ok(e.shadowRoot.find(n=>n.textContent===WORDS.en.loading));
 e.hass={language:'uk-UA',states};
 assert.ok(e.shadowRoot.find(n=>n.textContent===WORDS.uk.loading));
 let saved;e.addEventListener('config-changed',ev=>{saved=ev.detail.config;});
 e.shadowRoot.find(n=>n.tagName==='section'&&n.children[0].textContent===WORDS.uk.devices).find(n=>n.className==='add').fire('click');
 assert.equal(saved.devices[0].name,WORDS.uk.speaker+' 1');
 const menu=e.shadowRoot.find(n=>n.tagName==='select'&&n.children.some(o=>o.value==='auto'));
 menu.value='fr';menu.fire('change');assert.equal(saved.language,'fr');assert.ok(e.shadowRoot.find(n=>n.textContent===WORDS.fr.loading));
});
