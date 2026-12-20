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
