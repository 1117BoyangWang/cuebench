(() => {
'use strict';

// One document, one review manifest. Moving to another review starts a clean page.
const $ = id => document.getElementById(id);
function E(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function button(text, action, cls) {
  const b = E('button', cls, text);
  b.onclick = action;
  return b;
}
const base = ['127.0.0.1','localhost'].includes(location.hostname)
  ? './v/' : 'https://cuebench-media.boyangwang1117.chatgpt.site/v/';
const mediaURL = sha => base + sha + '.mp4';
const {t,zh}=window.VCB;
const workspace=document.querySelector('.workspace');
const LABEL={
  verified:t('Verified','旧池专家资格通过'),
  expert_success:t('Expert success · awaiting review','开发专家成功 · 待验收'),
  execution_complete:t('Completed · awaiting review','执行完成 · 待质量审查'),
  failed:t('Failed','执行失败'),pending:t('Pending','尚未执行')
};
const nameEN={
  F01:'Object Selection',F02:'Source–Target Binding',F03:'Position & Orientation',
  F04:'Paths & Avoidance',F05:'Set Operations',F06:'Sequential Execution',
  F07:'Motion Extent',F08:'Region Interaction',F10:'Multi-Constraint Tasks'
};
const versionEN={
  'accepted-complete-20261113-v2':'Nov 13 · Completed v2',
  'current-complete-20261113':'Nov 13 · Complete',
  'training-release-20261112':'Nov 12 · Training',
  'f07-single-hold-20261113':'Nov 13 · F07 single hold'
};
const batches={
  '2026-11-09':t('Nov 9 · Frozen','11月9日冻结批次'),
  '2026-11-11':t('Nov 11','11月11日批次'),
  '2026-11-12':t('Nov 12','11月12日批次'),
  '最新补采（7°复核）':'7° review',
  'F07 单次持握重采 · 11月13日':'Nov 13 · F07 single hold',
  'F07仅5条替换 · 单次持握':'F07 · Five replacements',
  '最新验收补齐':'Acceptance additions',
  '最新补采（11月13日）':'Nov 13 · Additional collection'
};
const batchName=k=>zh && /[一-龥]/.test(k)? k : batches[k] || k;
const splitName=k=>k==='train'?t('Training','训练'):t('Evaluation','评测');
const num=n=>n.toLocaleString('en-US');
const quantity=(n,word,cn)=>zh?num(n)+' '+cn:num(n)+' '+word+(n===1?'':'s');
const icons={
 video:'M4 5h10q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM16 10l6-4v12l-6-4',
 chart:'M3 3v18h18M8 16v-5M13 16V5M18 16V8',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
 filters:'M3 6h18M3 12h18M3 18h18M8 4v4M16 10v4M10 16v4',
 close:'M6 6l12 12M18 6 6 18',back:'M15 5l-7 7 7 7',forward:'M9 5l7 7-7 7',
 play:'M6 4v16l13-8Z',pause:'M8 4v16M16 4v16',refresh:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
 link:'M10 14l4-4M9 9l-4 4a4.25 4.25 0 0 0 6 6l4-4M9 9l4-4a4.25 4.25 0 0 1 6 6l-4 4',
 download:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
 camera:'M4 6h4l2-3h4l2 3h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z'
};
function addIcon(node,name) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[name]);
  svg.append(path);
  node.prepend(svg);
}
function initLabels() {
  if (zh) workspace.querySelectorAll('[data-zh]').forEach(el=>el.textContent=el.dataset.zh);
  workspace.querySelectorAll('[data-icon]').forEach(el=>addIcon(el,el.dataset.icon));
  $('search').placeholder=t('Search worlds, assets or instructions','查找世界、资产或指令');
  const labels={
    prev:t('Previous group','上一组'),next:t('Next group','下一组'),dismiss:t('Close','关闭'),
    refresh:t('Reload videos','重新加载视频'),speed:t('Playback speed','播放速度'),
    split:t('Split','数据划分'),variant:t('Subtype','子类型'),search:t('Search','查找')
  };
  for (const [id,label] of Object.entries(labels)) {
    $(id).title=label; $(id).setAttribute('aria-label',label);
  }
  options('split',[['',t('Both splits','训练＋评测')],['train',splitName('train')],['eval',splitName('eval')]]);
  options('result-filter',[['',t('All results','全部结果')],['success',t('Successful','执行成功')],['failed',t('Failed or error','执行失败或运行错误')],['complete',t('Awaiting review','执行完成，质量待判')],['pending',t('Pending','待执行或待修')]]);
  options('media',[['',t('All records','包含缺视频条目')],['video',t('With video','仅有视频')],['both',t('Both cameras','主视角＋腕部')],['missing',t('Missing video','仅缺视频')]]);
  options('stability-filter',[['',t('All records','全部记录')],['suspect',t('Flagged worlds','本轮可疑世界')],['sustained_motion_review',t('Sustained motion','持续运动优先复核')],['brief_speed_spike_review',t('Brief speed spike','短暂速度峰值复核')]]);
  options('full-tilt-filter',[['',t('Any tilt','不限定')],['below7','< 7°'],['above7','≥ 7°'],['unknown',t('Unchecked','未检查或缺记录')]]);
  options('tilt-filter',[['',t('Any tilt','全部角度')],['below','< 5°'],['middle','5°–10°'],['above','> 10°'],['unknown',t('Unmeasured','未测量')]]);
}
const totalWorlds = rows => new Set(rows.map(r=>r.world)).size;
const countVideo = rows => rows.filter(r=>r.video).length;
const stats = rows => [totalWorlds(rows),rows.length,countVideo(rows)];
const ids = {result:'result-filter',media:'media',batch:'batch-filter',variant:'variant',split:'split',
  status:'status',q:'search',full:'full-tilt-filter',tilt:'tilt-filter',stability:'stability-filter'};
const defaults = {result:'success',media:'video'};
const params = new URLSearchParams(location.search);
const initialHash = location.hash.slice(1).split('/');
const groupSize = 4;
let meta, review, rows, byID, categories, family, mode, category='', sample='', page=0, filtered=[];
let observer, searchTimer, distributionRows, firstRender=true;
const sameMovie = new Map();
const familyRows = () => rows.filter(r => r.family === family);
const famName = () => meta.families.find(f=>f.id===family).name;
const players = () => [...document.querySelectorAll('#cards video')];

async function read(name) {
  const url='data/'+name+'.json?v=rv3';
  let failure;
  for (let i=0;i<3;i++) {
    try {
      const response=await fetch(url);
      if (response.ok) return await response.json();
      failure=new Error('HTTP '+response.status);
      if (response.status===404) break;
    } catch (err) {failure=err;}
    if (i<2) await new Promise(resolve=>setTimeout(resolve,450*(i+1)));
  }
  throw new Error(t('Could not load this review. ','无法加载这份清单。')+failure.message);
}
function options(id, items) {
  $(id).replaceChildren(...items.map(([value,title])=>new Option(title,value)));
}
function setVariants() {
  const variants = [...new Set(familyRows().map(r=>r.variant))];
  options('variant',[['',t('All subtypes','全部子类型')],...variants.map(v=>[v,v])]);
}
function resetFilters(all=false) {
  for (const [key,id] of Object.entries(ids)) $(id).value = all ? '' : defaults[key] || '';
  category = sample = '';
  page = 0;
}
function result(r) {
  return ({expert_success:'success',verified:'success',failed:'failed',execution_complete:'complete'})[r.status] || 'pending';
}
function inScope(r) {
  const execution = $('result-filter').value, media = $('media').value, full = $('full-tilt-filter').value;
  if (execution && result(r)!==execution) return false;
  if (media==='video' && !r.video || media==='both' && !r.wrist || media==='missing' && r.video) return false;
  if (!full) return true;
  return r.split==='train' && (full==='unknown' ? r.full==null : r.full!=null && (full==='below7' ? r.full<7 : r.full>=7));
}
function matches(r) {
  if (r.family!==family || (sample && r.id!==sample) || (category && r.category_id!==category)) return false;
  for (const key of ['split','variant','status']) if ($(key).value && r[key]!==$(key).value) return false;
  const batch=$('batch-filter').value, stability=$('stability-filter').value, tilt=$('tilt-filter').value;
  if (batch && !r.batch_ids.includes(batch)) return false;
  if (stability && (stability==='suspect' ? !r.stability : stability!==r.stability)) return false;
  if (tilt && !(tilt==='unknown' ? r.tilt==null : r.tilt!=null &&
    (tilt==='below' ? r.tilt<5 : tilt==='middle' ? r.tilt>=5 && r.tilt<=10 : r.tilt>10))) return false;
  const q=$('search').value.trim().toLowerCase();
  return !q || [r.world,r.goal,r.id,r.source_world,r.category,r.instruction,...r.assets].join(' ').toLowerCase().includes(q);
}
function linkTo(record, jump=false) {
  const p = new URLSearchParams({review:review.id});
  if (record) p.set('sample',record.id);
  else if (mode==='videos') {
    if (jump || params.get('view')==='videos') p.set('view','videos');
    if (sample) p.set('sample',sample);
    if (category) p.set('category',category);
    for (const [key,id] of Object.entries(ids)) if ($(id).value!==(defaults[key]||'')) p.set(key,$(id).value);
    if (page) p.set('page',page+1);
    if ($('speed').value!=='1') p.set('speed',$('speed').value);
  }
  return location.origin+location.pathname+'?'+p+'#'+family+'/'+(record ? 'videos' : mode);
}
function syncURL() {
  history.replaceState(null,'',linkTo());
}
function goToView() {
  const target=sample?$('cards'):$(mode+'-view');
  target.scrollIntoView({block:'start'});
}
function selectFamily(code,scroll=true) {
  family=code;
  page=0;
  if (sample || category) resetFilters();
  setVariants();
  render();
  if (scroll) window.scrollTo({top:0,behavior:'instant'});
}
function active(b,on) {
  b.classList.toggle('active',on);
  b.setAttribute('aria-pressed',String(on));
  return b;
}
function familyNav() {
  const nav=$('families');
  if (!nav.children.length) {
    for (const f of meta.families) {
      const b=button('',()=>selectFamily(f.id));
      b.dataset.family=f.id;
      b.append(E('span','fid',f.id),E('span','fname',f.name));
      nav.append(b);
    }
    options('mobile-family',meta.families.map(f=>[f.id,f.id+' · '+f.name]));
  }
  for (const b of nav.children) active(b,b.dataset.family===family);
  $('mobile-family').value=family;
}
function makeTable(labels, cls) {
  const table=E('table',cls), tr=table.createTHead().insertRow();
  labels.forEach(text=>tr.append(E('th','',text)));
  table.createTBody();
  return table;
}
function summary(scope) {
  const table=makeTable([t('Family','家族'),t('Training','训练'),t('Evaluation','评测'),t('In this review','本版录像')]);
  for (const f of meta.families) {
    const tr=table.tBodies[0].insertRow(), subset=scope.filter(r=>r.family===f.id);
    if (family===f.id) tr.className='selected';
    tr.insertCell().append(button(f.id+'  '+f.name,()=>{$('coverage').close();selectFamily(f.id);},'category-button'));
    for (const s of ['train','eval']) tr.append(E('td','number',stats(subset.filter(r=>r.split===s)).join(' / ')));
    const all=rows.filter(r=>r.family===f.id), n=countVideo(all);
    const note=!all.length?t('Not included','未收录'):n?quantity(n,'video','条录像'):t('No videos','未恢复视频');
    tr.append(E('td','muted',note));
  }
  $('summary-content').replaceChildren(table);
  $('count').textContent=quantity(totalWorlds(scope),'world','个世界')+' · '+quantity(scope.length,'record','条条件');
  $('snapshot').textContent=review.label+' · '+quantity(totalWorlds(rows),'world','个世界')+' · '+quantity(rows.length,'record','条条件');
  $('summary-note').textContent=t('Training and evaluation columns show worlds / records / videos. ','训练与评测列依次显示世界数 / 条件数 / 视频数。')+
    (mode==='videos'?t('Counts reflect execution, media and training tilt filters.','按执行结果、媒体和训练全程倾角统计。'):t('All conditions in this review are included.','包括本版所有条件。'));
}
function stopMedia() {
  observer?.disconnect();
  for (const v of document.querySelectorAll('main video')) {
    v.pause();
    v.removeAttribute('src');
    v.load();
  }
  $('cards').replaceChildren();
  $('distribution').replaceChildren();
}
function render() {
  clearTimeout(searchTimer);
  stopMedia();
  const videos=mode==='videos';
  $('videos-view').hidden=!videos;
  $('distribution-view').hidden=videos;
  const single=videos && !!sample;
  workspace.classList.toggle('single',single);
  workspace.querySelector('.filters').hidden=!videos || single;
  active($('tab-videos'),videos);
  active($('tab-distribution'),!videos);
  $('tab-review').textContent=t('Explorer','任务浏览')+'   /   '+family;
  $('family-name').textContent=famName();
  document.title=famName()+' · VisualCueBench';
  $('scope').replaceChildren();
  if (single) $('player-controls').before($('scope'));
  else $('videos-view').before($('scope'));
  if (videos && (category || sample)) {
    const name=sample?t('Single record','单条记录'):categories.get(category).category;
    $('scope').append(E('span','',name),button(t('Browse family','返回本家族'),()=>{resetFilters();render();},'plain-btn'));
  }
  const changes=['result','media','batch','status','stability','tilt','full'].filter(k=>$(ids[k]).value!==(defaults[k]||'')).length;
  $('filter-count').textContent=changes;
  $('filter-count').hidden=!changes;
  familyNav();
  const scope=rows.filter(inScope);
  summary(videos?scope:rows);
  if (videos) {
    filtered=scope.filter(matches);
    page=Math.max(0,Math.min(page,Math.ceil(filtered.length/groupSize)-1));
    renderVideos();
  } else renderDistribution();
  syncURL();
  if (firstRender) {
    workspace.removeAttribute('aria-busy');
    $('loading').hidden=true;
    firstRender=false;
  }
}
function showEmpty() {
  const r=familyRows(), n=countVideo(r);
  const info=E('div','empty');
  let text=t('No records match these filters.','当前筛选下没有记录。');
  if (!r.length) text=t('This review does not include this family.','本版未收录这个家族。');
  else if (!n) text=t('This review contains '+num(r.length)+' records for '+family+', with no videos available.','本版中 '+family+' 共 '+r.length+' 条条件，尚无对应录像。');
  else if (!r.some(x=>x.video && result(x)==='success')) text=t('All '+n+' videos are awaiting quality review.','本版有 '+n+' 条已执行、待质量审查的录像。');
  addIcon(info,'video');
  info.append(E('p','',text));
  if (r.length) {
    if (n) info.append(button(t('Show all videos','查看本版有视频的记录'),()=>{resetFilters(true);$('media').value='video';render();},'line-btn'));
    info.append(button(t('Show all records','查看本版全部条件'),()=>{resetFilters(true);render();},'line-btn'));
  }
  $('cards').append(info);
}
function originalLink(text,sha) {
  const a=E('a','',text);
  a.href=mediaURL(sha); a.target='_blank'; a.rel='noopener';
  return a;
}
async function copyURL(b,url) {
  try {
    await navigator.clipboard.writeText(url);
    const label=b.querySelector('span');
    if (!label.dataset.original) label.dataset.original=label.textContent;
    label.textContent=t('Copied','已复制');
    clearTimeout(b.resetTimer);
    b.resetTimer=setTimeout(()=>{label.textContent=label.dataset.original;},1600);
  } catch {window.prompt(t('Copy link','复制链接'),url);}
}
function setSpeed(v) {
  const rate=Number($('speed').value);
  try { v.defaultPlaybackRate=rate; v.playbackRate=rate; }
  catch { v.defaultPlaybackRate=1; v.playbackRate=1; }
}
function makePlayer(r,screen,controls) {
  let wrist=false;
  const state=E('span','state');
  const swap=button('',()=>{
    const old=screen.querySelector('video');
    const playing=!old.paused;
    const time=old.currentTime;
    old.pause();
    old.removeAttribute('src');
    old.load();
    wrist=!wrist;
    mount(time,playing);
  },'camera');
  function mount(time,play) {
    const v=E('video');
    const view=wrist?t('Wrist view','腕部视角'):t('Main view','主视角');
    const hash=wrist?r.wrist:r.video;
    v.controls=true; v.playsInline=true; v.loop=true; v.muted=true; v.preload='auto';
    v.setAttribute('aria-label',r.world+' '+r.goal+' '+view);
    v.dataset.id=r.id;
    swap.textContent=wrist?t('Main view','回主视角'):t('Wrist view','看腕部');
    addIcon(swap,'camera');
    state.hidden=false;
    state.textContent=t('Loading…','正在加载…');
    screen.replaceChildren(v,state);
    const current=()=>v.parentElement===screen && v.isConnected;
    v.onloadedmetadata=()=>{
      if (!current()) return;
      setSpeed(v);
      if (time>0) v.currentTime=Math.min(time,v.duration);
    };
    v.onloadeddata=()=>{
      if (!current()) return;
      state.hidden=!wrist;
      if (wrist) state.textContent=t('Wrist view · Cues appear in the main view','腕部视角 · 提示标记见主视角');
    };
    v.onerror=()=>{
      if (!current()) return;
      state.hidden=false;
      state.textContent=t('Video unavailable. ','暂时无法加载。');
      state.append(button(t('Retry','重试'),()=>mount(time,true)));
    };
    // Use the actual recorded frame. Shared scene posters may omit the goal.
    v.src=mediaURL(hash);
    if (play) v.play().catch(()=>{});
  }
  if (r.wrist) controls.append(swap);
  mount(0,false);
}
function cardFor(r) {
  const card=E('article','card'), head=E('div','card-head'), controls=E('div','controls');
  card.dataset.id=r.id;
  card.dataset.world=r.world_key;
  const identity=E('div','identity');
  identity.append(E('span','split '+r.split,splitName(r.split)),E('span','world',r.world+' / '+r.goal));
  head.append(identity,controls);
  const screen=E('div','screen');
  if (r.video) makePlayer(r,screen,controls);
  else screen.append(E('div','missing',t('No video in this review','本版此条件未恢复视频')));
  const body=E('div','card-body'), badges=E('div','badges');
  const instruction=E('h2','instruction',r.instruction || r.category);
  if (r.instruction) instruction.lang='en';
  const shared=sameMovie.get(r.video)?.filter(x=>x.id!==r.id);
  if (shared?.length) {
    const goals=shared.map(x=>x.goal).join(' / ');
    badges.append(E('span','warn',t('Main video shared with '+goals,'与 '+goals+' 共用主视角录像')));
  }
  if (r.stability) badges.append(E('span','warn',r.stability==='sustained_motion_review'?t('Sustained motion','初态持续运动'):t('Brief speed spike','初态短暂速度峰值')));
  const status=E('span',result(r)==='success'?'':'warn',LABEL[r.status] || r.status);
  const details=E('details');
  const description=E('dl');
  const field=(label,value)=>{
    description.append(E('dt','',label),E('dd','',value));
  };
  field(t('Category','类别'),r.category);
  field(t('Status','状态'),status.textContent);
  if (r.expert_success!=null) field(t('Expert run','专家物理结果'),r.expert_success?t('Successful','成功'):t('Unsuccessful','未成功'));
  if (r.tilt!=null) field(t('Legacy tilt','旧角度记录'),r.tilt.toFixed(1)+'°');
  if (r.full!=null) field(t('Peak tilt','全程峰值'),r.full.toFixed(2)+'°');
  if (r.full>=7 && r.peak!=null && r.over!=null) field(t('Peak time','原速峰值时刻'),r.peak.toFixed(2)+' s · ≥7° '+r.over.toFixed(2)+' s');
  if (r.coverage!=null) {
    field(t('Coverage','圈内覆盖'),(r.coverage*100).toFixed(1)+'%');
    field(t('Outside','圈外擦除'),(r.outside_cm2||0).toFixed(2)+' cm²');
  }
  if (r.assets.length) field(t('Assets','资产'),r.assets.join(', '));
  field(t('Review','审核版'),review.label);
  field(t('Source','采集来源'),r.version);
  if (r.source_world) field(t('Source world','源世界'),r.source_world);
  if (r.release_world) field(t('Release world','清单世界'),r.release_world);
  field(t('Record ID','记录 ID'),r.id);
  if (r.note) field(t('Source note','原始说明'),r.note);
  details.append(E('summary','',t('Record details','版本、资产与说明')),description);
  if (sample) details.open=true;
  if (r.video) details.append(originalLink(t('Main video ↗','打开主视角 ↗'),r.video));
  if (r.wrist) details.append(originalLink(t('Wrist video ↗','打开腕部 ↗'),r.wrist));
  const copy=button('',e=>copyURL(e.currentTarget,linkTo(r)),'plain-btn');
  copy.append(E('span','',t('Copy record link','复制本条链接')));
  addIcon(copy,'link');
  const line=E('div','meta');
  line.append(E('span','',r.batch_ids.map(batchName).join(' / ')),status);
  const tail=E('div','tail');
  tail.append(details,copy);
  body.append(line,badges,tail);
  card.append(head,instruction,screen,body);
  return card;
}
function renderVideos() {
  const count=filtered.length, pages=Math.ceil(count/groupSize);
  const msg=count? (page+1)+' / '+pages+'　·　'+quantity(count,'record','条条件'):t('No matches','当前筛选没有记录');
  $('page-info').textContent=msg;
  $('page-bottom').textContent=msg+' · '+quantity(totalWorlds(filtered),'world','个世界');
  for (const id of ['prev','prev-bottom']) $(id).disabled=page===0;
  for (const id of ['next','next-bottom']) $(id).disabled=page+1>=pages;
  const visible=filtered.slice(page*groupSize,(page+1)*groupSize);
  $('player-controls').hidden=!countVideo(visible);
  workspace.querySelector('.bottom').hidden=pages<=1;
  if (!count) {showEmpty();return;}
  $('cards').replaceChildren(...visible.map(cardFor));
  if (players().length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io=new IntersectionObserver(entries=>{
      if (!entries.some(e=>e.isIntersecting) || io!==observer) return;
      io.disconnect();
      for (const v of players()) v.play().catch(()=>{});
    });
    observer=io;
    io.observe(players()[0]);
  }
}
function move(delta,scroll=false) {
  if (page+delta<0 || (page+delta)*groupSize>=filtered.length) return;
  page+=delta;
  stopMedia();
  renderVideos();
  syncURL();
  if (scroll) goToView();
}
function openCategory(id,record) {
  resetFilters(true);
  mode='videos';
  if (record) sample=record.id;
  else category=id;
  render();
  goToView();
}
function renderDistribution() {
  const subset=familyRows();
  const metaBox=$('distribution-meta');
  metaBox.replaceChildren();
  distributionRows=[...categories.values()].filter(g=>g.family===family);
  for (const [label,n] of [[t('Categories','类别'),distributionRows.length],[t('Training records','训练条件'),subset.filter(r=>r.split==='train').length],
    [t('Evaluation records','评测条件'),subset.filter(r=>r.split==='eval').length],[t('With video','已有视频'),countVideo(subset)]]) {
    const d=E('div','stat');
    d.append(E('span','muted',label),E('strong','',n));metaBox.append(d);
  }
  $('export').disabled=!subset.length;
  if (!subset.length) {
    $('distribution').append(E('div','empty',t('No records for this family in this review.','当前审核版未收录本家族。')));
    return;
  }
  const table=makeTable([t('Category','类别 / 配置'),t('Training','训练'),t('Evaluation','评测'),t('Unique assets','实际资产（去重）'),t('Examples','示例')],'category-table');
  const cols=table.querySelectorAll('th');
  for (const i of [1,2]) cols[i].append(E('span','hint',t('Worlds / Records / Videos','世界 / 条件 / 视频')));
  const preview=new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) if (isIntersecting && target.isConnected) {
      preview.unobserve(target);
      target.src=mediaURL(target.dataset.sha)+'#t=0.001';
    }
  },{rootMargin:'120px'});
  observer=preview;
  for (const g of distributionRows) {
    const tr=table.tBodies[0].insertRow(), name=tr.insertCell();
    name.append(button(g.category,()=>openCategory(g.id),'category-button'));
    if (distributionRows.some(other=>other!==g && other.category===g.category)) {
      name.append(E('div','muted',[...new Set(g.rows.flatMap(r=>r.batch_ids))].map(batchName).join(' / ')+' · '+g.id.slice(0,6)));
    }
    const examples=E('td','examples');
    for (const split of ['train','eval']) {
      const group=g.rows.filter(r=>r.split===split);
      g[split]=stats(group);
      tr.append(E('td','number',g[split].join(' / ')));
      const r=group.find(r=>r.video);
      if (!r) continue;
      const b=button('',()=>openCategory(g.id,r));
      b.title=r.world+' / '+r.goal;
      b.dataset.id=r.id;
      const frame=E('video');
      frame.muted=true;frame.playsInline=true;frame.preload='metadata';frame.dataset.sha=r.video;
      frame.setAttribute('aria-hidden','true');
      frame.onerror=()=>{frame.hidden=true;};
      preview.observe(frame);
      b.append(frame,E('span','',splitName(split)+t('','示例')));
      examples.append(b);
    }
    const assets=[...new Set(g.rows.flatMap(r=>r.assets))], td=tr.insertCell();
    td.append(E('span','',quantity(assets.length,'asset','种资产 ID')));
    if (assets.length) {
      const details=E('details');
      details.append(E('summary','muted',t('View IDs','查看资产')),E('p','asset',assets.join('、')));
      td.append(details);
    }
    tr.append(examples);
  }
  $('distribution').append(table);
}
function exportCSV() {
  const quote=x=>'"'+String(x).replaceAll('"','""')+'"';
  const values=[zh?['审核版本','家族','类别 ID','类别','训练世界','训练条件','训练视频','评测世界','评测条件','评测视频']:['Review','Family','Category ID','Category','Training worlds','Training records','Training videos','Evaluation worlds','Evaluation records','Evaluation videos'],
    ...distributionRows.map(g=>[review.id,family,g.id,g.category,...g.train,...g.eval])];
  const u=URL.createObjectURL(new Blob(['\ufeff'+values.map(r=>r.map(quote).join(',')).join('\n')],{type:'text/csv;charset=utf-8'}));
  const a=E('a');a.href=u;a.download=review.id+'-'+family+t('-distribution.csv','-类别分布.csv');a.click();
  setTimeout(()=>URL.revokeObjectURL(u),1000);
}
function bindControls() {
  $('review-version').onchange=()=>{
    const next=$('review-version').value;
    if (next===review.id) return;
    stopMedia();
    workspace.setAttribute('aria-busy','true');
    $('loading').hidden=false;
    $('loading').textContent=t('Switching review…','正在切换审核清单…');
    location.assign('?review='+next+'#'+(next.startsWith('f07-')?'F07':family)+'/'+mode);
  };
  window.addEventListener('pageshow',e=>{if (e.persisted) location.reload();});
  $('toggle-summary').onclick=()=>$('coverage').showModal();
  $('dismiss').onclick=()=>$('coverage').close();
  $('coverage').onclick=e=>{
    const box=e.currentTarget.getBoundingClientRect();
    if (e.target===e.currentTarget && (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom)) $('coverage').close();
  };
  $('mobile-family').onchange=()=>selectFamily($('mobile-family').value);
  $('more').onclick=()=>{
    $('advanced').hidden=!$('advanced').hidden;
    $('more').setAttribute('aria-expanded',String(!$('advanced').hidden));
  };
  for (const m of ['videos','distribution']) $('tab-'+m).onclick=()=>{
    mode=m;render();
  };
  for (const id of Object.values(ids)) if (id!=='search') $(id).onchange=()=>{
    page=0;
    if (id==='full-tilt-filter' && $(id).value) {
      const v=$(id).value;
      resetFilters(true);
      $(id).value=v;$('split').value='train';
    }
    if (id==='stability-filter' && $(id).value) {
      const v=$(id).value;
      family='F02';setVariants();resetFilters(true);
      $(id).value=v;$('split').value='train';
    }
    render();
  };
  $('reset').onclick=()=>{resetFilters();render();};
  $('search').oninput=()=>{
    clearTimeout(searchTimer);
    searchTimer=setTimeout(()=>{page=0;render();},180);
  };
  $('speed').onchange=()=>{players().forEach(setSpeed);syncURL();};
  $('play').onclick=()=>{observer?.disconnect();players().forEach(v=>v.play().catch(()=>{}));};
  $('pause').onclick=()=>{observer?.disconnect();players().forEach(v=>v.pause());};
  $('refresh').onclick=render;
  $('copy').onclick=()=>copyURL($('copy'),linkTo(null,true));
  $('prev').onclick=()=>move(-1);
  $('prev-bottom').onclick=()=>move(-1,true);
  $('next').onclick=()=>move(1);
  $('next-bottom').onclick=()=>move(1,true);
  $('export').onclick=exportCSV;
  document.addEventListener('keydown',e=>{
    if ($('coverage').open || mode!=='videos' || e.target.matches('input,select,textarea,video') || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();move(e.key==='ArrowRight'?1:-1,true);
    }
  });
  window.addEventListener('hashchange',()=>{
    const [code,view]=location.hash.slice(1).split('/');
    if (!meta.families.some(f=>f.id===code)) return;
    mode=view==='distribution'?'distribution':'videos';
    selectFamily(code,true);
  });
}
async function start() {
  initLabels();
  meta=await read('index');
  if (!zh) {
    for (const f of meta.families) f.name=nameEN[f.id]||f.name;
    for (const v of meta.versions) v.label=versionEN[v.id]||v.label;
  }
  const key=params.get('review');
  const legacy=!key || key==='all' || key==='initial-stability';
  review=meta.versions.find(v=>v.id===(legacy?meta.default:key));
  if (!review) throw new Error(t('This review is unavailable in the snapshot.','此审核版不在快照中，未加载其他版本。'));
  $('loading').textContent=t('Loading ','正在加载')+review.label+'…';
  const data=await read(review.id);
  if (data.review!==review.id) throw new Error(t('The selected review does not match its manifest.','审核版与清单不符，已停止加载。'));
  rows=data.rows;
  byID=new Map(rows.map(r=>[r.id,r]));
  if (byID.size!==rows.length) throw new Error(t('Duplicate record ID.','记录 ID 重复。'));
  for (const r of rows) {
    r.assets??=[];
    if (!r.video) continue;
    if (!sameMovie.has(r.video)) sameMovie.set(r.video,[]);
    sameMovie.get(r.video).push(r);
  }
  categories=new Map();
  for (const g of data.categories) {
    g.rows=g.sample_ids.map(id=>byID.get(id));
    if (g.rows.some(r=>!r || r.category_id!==g.id || r.family!==g.family)) throw new Error(t('Category and record do not match.','类别与记录不一致。'));
    categories.set(g.id,g);
  }
  const special=review.id.startsWith('f07-');
  const [code,view]=initialHash;
  family=meta.families.some(f=>f.id===code) ? code : special?'F07':'F01';
  mode=view==='distribution'?'distribution':'videos';
  options('review-version',meta.versions.map(v=>[v.id,v.label]));
  $('review-version').value=review.id;
  const batches=[...new Set(rows.flatMap(r=>r.batch_ids))].sort();
  options('batch-filter',[['',t('All batches','全部批次')],...batches.map(b=>[b,batchName(b)])]);
  options('status',[['',t('All statuses','全部状态')],...[...new Set(rows.map(r=>r.status))].map(k=>[k,LABEL[k]||k])]);
  setVariants();
  resetFilters(special);
  if (key!=='all') {
    for (const [k,id] of Object.entries({...ids,speed:'speed'})) {
      const value=params.get(k);
      if (value==null) continue;
      if (id==='search' || [...$(id).options].some(o=>o.value===value)) $(id).value=value;
    }
    if (key==='initial-stability') {
      family='F02';setVariants();resetFilters(true);$('stability-filter').value='suspect';$('split').value='train';
    }
    if (params.has('sample')) {
      const id=params.get('sample'), r=byID.get(id);
      if (!r || code && code!==r.family) throw new Error(t('The record is not in this review or family.','这条记录不属于所选审核版或家族。'));
      family=r.family;mode='videos';setVariants();resetFilters(true);sample=id;
    } else if (params.has('category')) {
      const g=categories.get(params.get('category'));
      if (!g || g.family!==family) throw new Error(t('This category is unavailable in this review or family.','当前审核版与家族中没有这个类别。'));
      category=g.id;
    }
    const n=Number(params.get('page'));
    if (Number.isSafeInteger(n) && n>0) page=n-1;
  }
  bindControls();
  render();
  if (params.has('page') || params.has('category')) goToView();
}
start().catch(error=>{
  workspace.setAttribute('aria-busy','true');
  $('loading').hidden=false;
  $('loading').textContent=error.message+' ';
  const home=E('a','',t('Open default review','打开默认审核版'));
  home.href=location.pathname;
  $('loading').append(home);
});
})();
