import { PrepDisclosure } from './prep-disclosure';
import { bindChartArt, chartBackdrop, chartStop } from './chart';
import { startCrewFromPack } from './preset';
import { CampaignCloud } from '../campaigns/client';
import { cloudPanel } from '../campaigns/panel';
import { surfaceNavigation, isSitesBuild } from '../site-navigation';
import { MapViewState } from './view-state';
import '../style.css';
import './galaxy.css';
import { activeMap, switchMap, advance, challengeLink, demoCampaign, endJourney, insertEncounter, resolveEncounter, routeBetween, routeFor, scheduleEncounter, startJourney, type Archive, type Campaign, type Destination, type Route } from './model';
import { importCampaigns, exportCampaign, parseArchive, readArchive, validateArchive, writeArchive } from './storage';

const root = document.querySelector<HTMLDivElement>('#app')!;
document.title = 'Galaxy Grown · Galaxy Map';
let archive: Archive;
let storageProblem = '';
let recovery = false;
try { archive = readArchive(localStorage) ?? initial(); }
catch (e) { archive = initial(); storageProblem = `Saved data could not be loaded: ${message(e)}. Existing storage has been preserved. Import a backup or explicitly replace it under Manage crew.`; recovery = true; }
function initial(): Archive { const c = demoCampaign(); return { version: 2, selected: c.id, campaigns: [c] }; }
const viewState = new MapViewState();
const prep = new PrepDisclosure();
root.addEventListener('toggle', () => prep.capture(root), true);
window.addEventListener('pagehide', () => prep.capture(root));
const cloud = new CampaignCloud();
const failedArt = new Set<string>();
const failedBackgrounds = new Set<string>();
const visibleBackground = () => { const image = activeMap(campaign()).backgroundImage; return image && !failedBackgrounds.has(image) ? image : ''; };
let selected = '';
let destinationListOpen = false;
let plotting = false;
let plotted: string[] = [];
let status = '';
const campaign = () => archive.campaigns.find(c => c.id === archive.selected)!;
const escape = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
function message(e: unknown) { return e instanceof Error ? e.message : String(e); }
const nameOf = (id: string) => activeMap(campaign()).destinations.find(d => d.id === id)?.name ?? 'Unknown';
const option = (value: string, label: string, current = '') => `<option value="${escape(value)}" ${value === current ? 'selected' : ''}>${escape(label)}</option>`;
const encounterOptions = (current = '') => campaign().encounters.map(e => option(e.id, e.title, current)).join('');
function resetSelection() { plotting = false; selected = ''; plotted = []; }
function browseMap(id: string) { change(c => { switchMap(c, id); resetSelection(); }); }
function persist() {
  if (recovery) return;
  try { writeArchive(localStorage, archive); storageProblem = ''; }
  catch (e) { storageProblem = `Changes are in memory only: ${message(e)}. Export a backup before leaving this page.`; }
}
function change(action: (c: Campaign) => void) {
  const previous = structuredClone(archive);
  try { action(campaign()); archive = validateArchive(archive); persist(); status = ''; }
  catch (e) { archive = previous; status = message(e); }
  render();
}
function field(name: string, label: string, value = '', type = 'text', extra = '') { return `<label>${label}<input name="${name}" type="${type}" value="${escape(value)}" ${extra}></label>`; }
function select(name: string, label: string, options: string) { return `<label>${label}<select name="${name}">${options}</select></label>`; }
function area(name: string, label: string, value = '') { return `<label>${label}<textarea name="${name}" rows="3">${escape(value)}</textarea></label>`; }
function form(id: string, content: string, button: string) { return `<form id="${id}" class="map-form">${content}<button class="primary">${button}</button></form>`; }
function activeTravel() { return !!activeMap(campaign()).journey && !activeMap(campaign()).journey!.arrived; }
function availableStop(d: Destination) {
  const last = plotted.at(-1);
  return d.navigable !== false && (!last || Boolean(routeBetween(campaign(), last, d.id)));
}
function mapSvg() {
  const c = campaign(), j = activeMap(c).journey;
  const background = visibleBackground();
  const path = activeTravel() ? j!.stops : plotted.length ? plotted : j?.stops ?? [];
  const routeIsPlotted = (r: Route) => path.slice(1).some((s, i) => routeBetween(c, path[i], s)?.id === r.id);
  let marker = '';
  if (j && !j.arrived) {
    const a = activeMap(c).destinations.find(d => d.id === j.stops[j.leg])!, b = activeMap(c).destinations.find(d => d.id === j.stops[j.leg + 1])!;
    const t = j.step / routeFor(c).steps;
    marker = `<circle cx="${a.x + (b.x-a.x)*t}" cy="${a.y + (b.y-a.y)*t}" r="12" class="ship-marker"/><text x="${a.x + (b.x-a.x)*t}" y="${a.y + (b.y-a.y)*t-22}" class="ship-label">YOU</text>`;
  } else if (activeMap(c).location) {
    const d = activeMap(c).destinations.find(d => d.id === activeMap(c).location)!; marker = `<circle cx="${d.x}" cy="${d.y}" r="31" class="ship-marker"/>`;
  }
  return `<svg id="sector" class="${plotting ? 'plotting' : ''} ${background?'illustrated-map':''}" viewBox="0 0 900 500" aria-label="${escape(activeMap(c).name)} destinations and travel routes" role="group">${chartBackdrop(background, failedArt)}${activeMap(c).decoration === 'orbits' ? '<g class="orbit-decoration" aria-hidden="true"><ellipse cx="450" cy="220" rx="330" ry="100"/><ellipse cx="450" cy="220" rx="390" ry="150"/></g>' : ''}
  ${activeMap(c).routes.map(r => { const a = activeMap(c).destinations.find(d => d.id === r.from)!, b = activeMap(c).destinations.find(d => d.id === r.to)!; return `<g><line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${routeIsPlotted(r) ? 'plotted' : 'connection'}"/><text x="${(a.x+b.x)/2}" y="${(a.y+b.y)/2-9}" class="route-label">${r.steps} · ${r.risk}${r.provisional?' · proposal':''}</text></g>`; }).join('')}
    ${activeMap(c).destinations.map(d => chartStop(d, {
    illustrated: Boolean(background), failed: failedArt, selected: d.id === selected,
    actionable: !plotting || availableStop(d), reference: d.navigable === false, current: d.id === activeMap(c).location,
  })).join('')}${marker}</svg>`;
}
function journeyPanel() {
  const c = campaign(), j = activeMap(c).journey;
  const e = c.encounters.find(e => e.id === j?.active);
  const progress = j ? `<p class="journey-progress">${j.arrived ? 'Arrived · ' : j.active ? 'Paused · ' : ''}Leg ${j.leg+1} of ${j.stops.length-1} · Step ${j.step} of ${routeFor(c).steps}</p>` : '';
  if (e) return `<section class="panel encounter-card" aria-labelledby="encounter-title"><p class="eyebrow">TRAVEL PAUSED · ${escape(e.type.toUpperCase())}</p><h2 id="encounter-title">${escape(e.title)}</h2>${progress}<p class="prompt">${escape(e.prompt)}</p>${e.notes ? `<h3>DM notes</h3><p class="prompt">${escape(e.notes)}</p>` : ''}${e.type === 'VTT' ? '<p>Continue in your already-open Maps VTT session.</p>' : ''}${e.type === 'minigame' ? `<p>Players: open the challenge, choose your station and enter the GM-requested roll. Report your results to the GM.</p><label>Player challenge link<input id="challenge-link" readonly value="${escape(challengeLink(location.href, e.situation))}"></label><button id="copy-link">Copy challenge link</button>` : ''}${form('resolve', area('note','Outcome note (optional)'), 'Resolve and resume')}<p class="help">The GM decides all consequences. Resuming does not advance another step.</p></section>`;
  if (j && !j.arrived) return `<section class="panel"><p class="eyebrow">JOURNEY UNDERWAY</p><h2>${escape(nameOf(j.stops[j.leg]))} → ${escape(nameOf(j.stops[j.leg+1]))}</h2>${progress}<p>${routeFor(c).risk} risk</p><button id="advance" class="primary">Advance one step</button>${activeMap(c).location ? '<button id="end">End journey / replan here</button>' : ''}<p class="help">One encounter check per step. Travel waits for the GM.</p></section>`;
  if (!plotting) {
    const location = activeMap(c).location;
    return `<section class="panel"><h2>${location ? (j?.arrived ? 'Arrived at ' : 'Current location · ') + escape(nameOf(location)) : 'Choose a starting location'}</h2><button id="plot-course" class="primary">Plot course</button></section>`;
  }
  return `<section class="panel"><p class="eyebrow">PLOT YOUR COURSE</p><h2>Where to next?</h2><p>${activeMap(c).location ? `Current destination: ${escape(nameOf(activeMap(c).location!))}.` : 'Select your starting destination.'} Select a highlighted stop to add it.</p><ol>${plotted.map((s, i) => `<li>${escape(nameOf(s))}${i ? ` · ${routeBetween(c, plotted[i-1],s)!.steps} steps · ${routeBetween(c,plotted[i-1],s)!.risk} risk` : ''}</li>`).join('')}</ol><p>${plotted.slice(1).reduce((n,s,i) => n+routeBetween(c,plotted[i],s)!.steps,0)} total travel steps</p><div class="map-actions"><button id="confirm-course" class="primary" ${plotted.length<2 ? 'disabled' : ''}>Confirm course</button><button id="undo-stop" ${plotted.length <= (activeMap(c).location ? 1 : 0) ? 'disabled' : ''}>Undo last stop</button><button id="clear-course">Cancel plotting</button></div></section>`;
}
function destinationPanel() {
  const d = activeMap(campaign()).destinations.find(d => d.id === selected);
  if (!d) return '<p class="help">Select a destination on the map or from the accessible list below.</p>';
  return `<section class="destination-detail"><p class="eyebrow">${escape(d.type)}</p><h2>${escape(d.name)}</h2><p>${escape(d.description)}</p><p class="help">Connections: ${activeMap(campaign()).routes.filter(r => r.from === d.id || r.to === d.id).map(r => `${escape(nameOf(r.from===d.id?r.to:r.from))} (${r.steps} steps, ${r.risk})`).join(' · ') || 'None'}</p>${d.navigable === false ? '<p class="help">Reference marker · unavailable for travel</p>' : ''}${d.detailMapId ? `<button id="open-detail">Open detail map</button>` : ''}</section>`;
}
function prepPanel() {
  const c = campaign(), j = activeMap(c).journey;
  const warnings = activeMap(c).routes.filter(r=>!c.tables.find(t=>t.id===r.table)?.entries.length);
  return `<section class="prep-area" id="crew-controls"><div class="prep-grid">${prep.section('campaigns', 'Manage crew', `<label>Resume crew<select id="campaign-select">${archive.campaigns.map(c=>option(c.id,c.name,archive.selected)).join('')}</select></label>
    ${form('start-pack', '<label>Map pack<input type="file" name="pack" accept=".json,application/json" required></label>' + field('name','Crew name','','text','required maxlength="100"'), 'Start crew from pack')}
    <button id="export">Export crew backup</button><label>Restore backup as a separate crew<input id="import" type="file" accept=".json,application/json"></label>
    ${form('rename',field('name','Crew name',c.name,'text','required maxlength="100"'),'Rename crew')}
    <button id="delete-campaign">Delete this crew</button>${recovery?'<button id="recover">Replace unreadable browser save with current crews</button>':''}`)}
  ${isSitesBuild ? prep.section('cloud', 'Private cloud saves', '<div class="cloud-saves" id="cloud-saves"></div>') : ''}
  ${prep.section('encounters', 'Encounter control', `${j && !j.arrived ? `<fieldset ${j.active?'disabled':''}>${form('insert',select('encounter','Insert now',encounterOptions()),'Insert encounter now')}</fieldset><p class="help">Only available when no encounter is active. Scheduling targets this confirmed course, including repeated route occurrences.</p>${form('schedule',select('encounter','Scheduled encounter',encounterOptions())+select('leg','Course leg',j.stops.slice(1).map((s,i)=>option(String(i),`${i+1}: ${nameOf(j.stops[i])} → ${nameOf(s)}`)).join(''))+field('step','Step within leg','1','number','min="1" required'),'Schedule encounter')}<ul>${activeMap(c).schedules.map(s=>`<li>Leg ${s.leg+1}, step ${s.step}: ${escape(c.encounters.find(e=>e.id===s.encounter)!.title)} ${s.consumed?'(revealed)':`<button data-remove-schedule="${escape(s.id)}">Remove</button>`}</li>`).join('')}</ul>` : '<p>Confirm a course to insert or schedule encounters.</p>'}
  <h3>Route warnings</h3><p class="help">${warnings.length ? warnings.map(r=>`${escape(nameOf(r.from))} ↔ ${escape(nameOf(r.to))}: no usable encounter table`).join('<br>') : 'All routes have usable tables.'}</p><p class="help">Provisional risk per step: Low 10%, Medium 25%, High 50%. Scheduled encounters replace the random check.</p>`)}
  ${prep.section('log', 'Journey log', `<ol>${activeMap(c).log.map(line=>`<li>${escape(line)}</li>`).join('')}</ol>`)}</div></section>`;
}
function mapNavigation() {
  const c = campaign(), m = activeMap(c);
  const parents = c.maps.filter(parent => parent.destinations.some(d => d.detailMapId === m.id));
  return `<nav class="map-navigation" aria-label="Campaign maps"><label>Viewing map<select id="map-select">${c.maps.map(map=>option(map.id,map.name,c.activeMap)).join('')}</select></label>${parents.map(parent=>`<button data-open-map="${escape(parent.id)}">Back to ${escape(parent.name)}</button>`).join('')}<p class="help">Browsing changes the view only. Each map keeps its own travel state.</p></nav>`;
}
function render() {
  prep.capture(root);
  const focus = viewState.capture(root);
  const c = campaign();
  root.innerHTML = `<header><a href="./" class="brand">✦ <span>GALAXY GROWN</span></a><span class="tag">GALAXY MAP · PROTOTYPE</span></header>${surfaceNavigation('Galaxy Map')}<main class="galaxy-main"><div class="map-heading"><div><p class="eyebrow">DM TRAVEL CONSOLE</p><h1 id="map-title" tabindex="-1">${escape(c.name)}</h1></div><a href="#crew-controls" id="manage-crew">Manage crew</a></div><p class="help">Keep this console on your screen. Show the separate map image to players.</p>${mapNavigation()}<p class="prompt map-description">${escape(activeMap(c).description)}</p><p id="map-status" role="status" aria-live="polite">${escape(status)}</p>${storageProblem?`<p class="storage-error" role="alert">${escape(storageProblem)}</p>`:''}<div class="map-layout"><section class="map-board"><div class="map-canvas">${mapSvg()}</div><p class="map-legend"><span>⌜ ⌟ Selected</span><span>○ Current location / travel position</span><span>◌ Reference only</span><span>━ Plotted course</span></p><p class="help map-pan-hint">Swipe the map sideways, or choose a stop from the destination list.</p><details id="destination-picker" ${destinationListOpen?'open':''}><summary>Destination list</summary><div class="destination-list">${activeMap(c).destinations.map(d=>`<button data-destination="${escape(d.id)}" ${plotting && !availableStop(d) ? 'disabled' : ''} aria-pressed="${d.id === selected}">${escape(d.name)}${d.id === activeMap(c).location ? ' · Here' : ''}${d.navigable === false ? ' · Reference' : ''}</button>`).join('') || '<p>This map pack has no destinations.</p>'}</div></details>${destinationPanel()}</section><aside data-focus-region="journey">${journeyPanel()}</aside></div>${prepPanel()}</main><footer>One crew. A galaxy of possibilities.<span>Layouts are schematic. Travel risk and minigame scoring are provisional.</span></footer>`;
  bind();
  const cloudHost = root.querySelector<HTMLElement>('#cloud-saves');
  if (cloudHost) cloudPanel(cloud, cloudHost, campaign, incoming => {
    const restored = importCampaigns(archive, incoming);
    change(() => { archive = restored; resetSelection(); });
  }, download);
  viewState.restore(root, c.id, c.activeMap, focus);
}
function on(id: string, fn: () => void) { document.getElementById(id)?.addEventListener('click', fn); }
function submit(id: string, fn: (f: FormData) => void) { document.getElementById(id)?.addEventListener('submit', e => { e.preventDefault(); try { fn(new FormData(e.currentTarget as HTMLFormElement)); } catch(e) { status=message(e);render(); } }); }
function download(text: string, filename: string) { const url=URL.createObjectURL(new Blob([text],{type:'application/json'})); const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); }
function bind() {
  document.getElementById('manage-crew')?.addEventListener('click', event => {
    event.preventDefault();
    const panel = root.querySelector<HTMLDetailsElement>('[data-prep="campaigns"]')!;
    panel.open = true;
    panel.querySelector('summary')!.focus();
    panel.scrollIntoView({ block: 'start' });
  });
  bindChartArt(root, failedArt);
  document.getElementById('map-background')?.addEventListener('error',e=>{
    const image=(e.currentTarget as SVGImageElement).getAttribute('href');
    if(!image)return;
    failedBackgrounds.add(image);
    if(activeMap(campaign()).backgroundImage!==image)return;
    status='Background could not be displayed. The schematic map remains usable; check the artwork in the map pack.';
    render();
  });
  document.getElementById('destination-picker')?.addEventListener('toggle',e=>{destinationListOpen=(e.currentTarget as HTMLDetailsElement).open;});
  document.getElementById('map-select')?.addEventListener('change',e=>browseMap((e.target as HTMLSelectElement).value));
  document.querySelectorAll<HTMLElement>('[data-open-map]').forEach(el=>el.addEventListener('click',()=>browseMap(el.dataset.openMap!)));
  on('open-detail',()=>{const d=activeMap(campaign()).destinations.find(d=>d.id===selected);if(d?.detailMapId)browseMap(d.detailMapId);});
  document.querySelectorAll<HTMLElement>('[data-destination]').forEach(el=>{
    const choose = () => {
      const stop = activeMap(campaign()).destinations.find(d => d.id === el.dataset.destination);
      if (!stop || (plotting && !availableStop(stop))) return;
      selected = stop.id;
      if (plotting) plotted.push(stop.id);
      status = '';
      render();
    }; el.addEventListener('click',choose); el.addEventListener('keydown',e=>{if(el.tagName.toLowerCase() !== 'button' && (e.key==='Enter'||e.key===' ')){e.preventDefault();choose();}});
  });
  on('plot-course', () => {
    const here = activeMap(campaign()).location;
    plotted = here ? [here] : [];
    plotting = true;
    render();
  });
  on('clear-course',()=>{plotting=false;plotted=[];render();});on('undo-stop',()=>{plotted.pop();render();});
  on('confirm-course',()=>change(c=>{startJourney(c,plotted);plotting=false;plotted=[];}));on('advance',()=>change(advance));on('end',()=>change(c=>{endJourney(c);plotted=[];}));
  submit('resolve',f=>change(c=>resolveEncounter(c,String(f.get('note')??''))));
  on('copy-link',async()=>{const input=document.getElementById('challenge-link') as HTMLInputElement;try{await navigator.clipboard.writeText(input.value);document.getElementById('map-status')!.textContent='Challenge link copied.';}catch{input.focus();input.select();document.getElementById('map-status')!.textContent='Select and copy the challenge link manually.';}});
  document.getElementById('campaign-select')?.addEventListener('change',e=>{archive.selected=(e.target as HTMLSelectElement).value;resetSelection();persist();render();});
  submit('rename',f=>change(c=>{c.name=String(f.get('name')).trim();}));
  document.getElementById('start-pack')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const fields = new FormData(form);
    const file = fields.get('pack');
    const name = String(fields.get('name')).trim();
    try {
      if (!(file instanceof File) || !file.size || !name) throw Error('Choose a pack and enter a crew name.');
      if (file.size > 10_000_000) throw Error('Pack exceeds 10 MB.');
      const raw = await file.text();
      if (!form.isConnected) return;
      const crew = startCrewFromPack(raw, name);
      change(() => {
        archive.campaigns.push(crew);
        archive.selected = crew.id;
        resetSelection();
      });
    } catch (cause) {
      if (form.isConnected) { status = 'Could not start crew: ' + message(cause); render(); }
    }
  });
  on('delete-campaign',()=>{if(!confirm('Delete this campaign and its journey? Export a backup first.'))return;change(c=>{archive.campaigns=archive.campaigns.filter(x=>x.id!==c.id);if(!archive.campaigns.length)archive.campaigns.push(demoCampaign());archive.selected=archive.campaigns[0].id;resetSelection();});});
  on('export',()=>download(exportCampaign(campaign()),'galaxy-campaign.json'));
  document.getElementById('import')?.addEventListener('change',async e=>{try{const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;if(file.size>10000000)throw Error('Save is too large (10 MB maximum).');const imported=parseArchive(await file.text());change(()=>{archive=importCampaigns(archive,imported);resetSelection();});}catch(e){status=`Import failed: ${message(e)} Existing saves were preserved.`;render();}});
  on('recover',()=>{if(confirm('Replace the unreadable browser save? Your in-memory campaigns will be saved.')){recovery=false;persist();render();}});
  submit('insert',f=>change(c=>insertEncounter(c,String(f.get('encounter')))));
  submit('schedule',f=>change(c=>scheduleEncounter(c,Number(f.get('leg')),Number(f.get('step')),String(f.get('encounter')))));
  document.querySelectorAll<HTMLElement>('[data-remove-schedule]').forEach(el=>el.addEventListener('click',()=>change(c=>{activeMap(c).schedules=activeMap(c).schedules.filter(s=>s.id!==el.dataset.removeSchedule || s.consumed);} )));
}
export function showGalaxyMap() {
  render();
}
