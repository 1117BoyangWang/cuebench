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
const LABEL = {verified:'旧池专家资格通过',expert_success:'开发专家成功 · 待验收',
  execution_complete:'执行完成 · 待质量审查',failed:'执行失败',pending:'尚未执行'};
const batches = {'2026-11-09':'11月9日冻结批次','2026-11-11':'11月11日批次','2026-11-12':'11月12日批次'};
const batchName = k => batches[k] || k;
const splitName = k => k === 'train' ? '训练' : '评测';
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
  const resp = await fetch('data/' + name + '.json?v=overall2');
  if (!resp.ok) throw new Error('读取清单失败 HTTP ' + resp.status);
  return resp.json();
}
function options(id, items) {
  $(id).replaceChildren(...items.map(([value,title])=>new Option(title,value)));
}
function setVariants() {
  const variants = [...new Set(familyRows().map(r=>r.variant))];
  options('variant',[['','全部子类型'],...variants.map(v=>[v,v])]);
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
function updateScrollMargin() {
  const bar=document.querySelector('.toolbar');
  const height=getComputedStyle(bar).position==='sticky' ? bar.offsetHeight : 0;
  document.documentElement.style.setProperty('--toolbar-height',(height+10)+'px');
}
function goToView() {
  updateScrollMargin();
  $(mode+'-view').scrollIntoView({block:'start'});
}
function selectFamily(code,scroll) {
  family=code;
  page=0;
  category=sample='';
  setVariants();
  render();
  if (scroll) document.getElementById('families').scrollIntoView({block:'start'});
}
function active(b,on) {
  b.classList.toggle('active',on);
  b.setAttribute('aria-pressed',String(on));
  return b;
}
function familyNav() {
  $('families').replaceChildren(...meta.families.map(f=>active(
    button(f.id+' '+f.name,()=>selectFamily(f.id,false)),f.id===family)));
}
function makeTable(labels, cls) {
  const table=E('table',cls), tr=table.createTHead().insertRow();
  labels.forEach(text=>tr.append(E('th','',text)));
  table.createTBody();
  return table;
}
function summary(scope) {
  const table=makeTable(['家族','训练 · 世界 / 条件 / 视频','评测 · 世界 / 条件 / 视频','当前状态']);
  for (const f of meta.families) {
    const tr=table.tBodies[0].insertRow(), subset=scope.filter(r=>r.family===f.id);
    if (family===f.id) tr.className='selected';
    tr.insertCell().append(button(f.id+' '+f.name,()=>selectFamily(f.id,true),'category-button'));
    for (const s of ['train','eval']) tr.append(E('td','number',stats(subset.filter(r=>r.split===s)).join(' / ')));
    const all=rows.filter(r=>r.family===f.id), n=countVideo(all);
    const note=!all.length?'此审核版未收录':!n?'清单有 '+all.length+' 条条件，本版未恢复视频':
      !countVideo(subset)?'本版有 '+n+' 条录像，当前筛选下无视频':
      '按执行结果、媒体与训练全程倾角统计';
    tr.append(E('td','muted',note));
  }
  $('summary-content').replaceChildren(table);
  $('snapshot').textContent=review.label+' · 当前范围 '+totalWorlds(scope)+' 世界 / '+scope.length+
    ' 条条件 · 清单含 '+totalWorlds(rows)+' 个世界 / '+rows.length+' 条条件，含未完成项。';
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
  document.querySelector('.filters').hidden=!videos;
  active($('tab-videos'),videos);
  active($('tab-distribution'),!videos);
  $('tab-review').textContent=family+' '+famName()+' · '+review.label;
  $('scope').replaceChildren();
  if (videos && (category || sample)) {
    const name=sample?'单条记录':categories.get(category)?.category || '类别不在本版清单中';
    $('scope').append(E('span','',name),button('返回本家族',()=>{resetFilters();render();}));
  }
  familyNav();
  const scope=rows.filter(inScope);
  summary(videos?scope:rows);
  if (videos) {
    filtered=scope.filter(matches);
    page=Math.max(0,Math.min(page,Math.ceil(filtered.length/groupSize)-1));
    renderVideos();
  } else renderDistribution();
  syncURL();
  updateScrollMargin();
  if (firstRender) {
    document.body.removeAttribute('aria-busy');
    firstRender=false;
  }
}
function showEmpty() {
  const r=familyRows(), n=countVideo(r);
  const info=E('div','empty');
  let text='当前筛选下没有记录。';
  if (sample) text='当前筛选下找不到这条记录。请核对审核版与记录 ID。';
  else if (!r.length) text='当前审核版未收录 '+family+' '+famName()+'。';
  else if (!n) text=family+' '+famName()+' 在本版有 '+r.length+' 条条件，快照中没有对应录像。';
  else if (!r.some(x=>x.video && result(x)==='success')) text='本版有 '+n+' 条已执行、待质量审查的录像。';
  info.append(E('p','',text));
  if (r.length) {
    if (n) info.append(button('看本版有视频的记录',()=>{resetFilters(true);$('media').value='video';render();}));
    info.append(button('查看本版全部条件',()=>{resetFilters(true);render();}));
  }
  $('cards').append(info);
}
function originalLink(text,sha) {
  const a=E('a','',text);
  a.href=mediaURL(sha); a.target='_blank'; a.rel='noopener';
  return a;
}
async function copyURL(b,url,title) {
  try {
    await navigator.clipboard.writeText(url);
    b.textContent='已复制';
    setTimeout(()=>{b.textContent=title;},1600);
  } catch {
    window.prompt('复制链接',url);
  }
}
function setSpeed(v) {
  const rate=Number($('speed').value);
  try { v.defaultPlaybackRate=rate; v.playbackRate=rate; }
  catch { v.defaultPlaybackRate=1; v.playbackRate=1; }
}
function makePlayer(r,screen,head) {
  let wrist=false;
  const state=E('span','state','正在加载原视频…');
  const swap=button('看腕部',()=>{
    const old=screen.querySelector('video');
    const playing=!old.paused;
    const t=old.currentTime;
    old.pause();
    old.removeAttribute('src');
    old.load();
    wrist=!wrist;
    mount(t,playing);
  });
  function mount(t,play) {
    const v=E('video');
    const view=wrist?'腕部视角':'主视角';
    const hash=wrist?r.wrist:r.video;
    v.controls=true; v.playsInline=true; v.loop=true; v.muted=true; v.preload='auto';
    v.setAttribute('aria-label',r.world+' '+r.goal+' '+view);
    v.dataset.id=r.id;
    swap.textContent=wrist?'回主视角':'看腕部';
    state.hidden=false;
    state.textContent='正在加载'+view+'…';
    screen.replaceChildren(v,state);
    const current=()=>v.parentElement===screen && v.isConnected;
    v.onloadedmetadata=()=>{
      if (!current()) return;
      setSpeed(v);
      if (t>0) v.currentTime=Math.min(t,v.duration);
    };
    v.onloadeddata=()=>{
      if (!current()) return;
      state.hidden=!wrist;
      if (wrist) state.textContent='腕部视角 · 提示标记见主视角';
    };
    v.onerror=()=>{
      if (!current()) return;
      state.hidden=false;
      state.textContent='当前录像未能加载，请重试或在详情中打开原片。';
    };
    // Use only the actual video frame. Scene posters can omit the goal markings.
    v.src=mediaURL(hash);
    if (play) v.play().catch(()=>{});
  }
  if (r.wrist) head.append(swap);
  mount(0,false);
}
function cardFor(r) {
  const card=E('article','card'), head=E('div','card-head'), left=E('div'), badges=E('div','badges');
  card.dataset.id=r.id;
  card.dataset.world=r.world_key;
  left.append(E('div','title',r.world+' / '+r.goal),badges);
  const badge=(text,tone='')=>badges.append(E('span','badge '+tone,text));
  badge(splitName(r.split));
  badge(LABEL[r.status]||r.status,r.status==='verified'?'good':result(r)!=='success'?'warn':'');
  badge(r.batch_ids.map(batchName).join(' / '));
  if (r.stability) badge('初态稳定性可疑 · '+(r.stability==='sustained_motion_review'?'持续运动':'短暂速度峰值'),'warn');
  if (r.tilt!=null) badge('旧角度记录 '+r.tilt.toFixed(1)+'°');
  if (r.full!=null) badge('全程峰值 '+r.full.toFixed(2)+'°',r.full>=7?'warn':'');
  const shared=sameMovie.get(r.video)?.filter(x=>x.id!==r.id);
  if (shared?.length) badge('与 '+shared.map(x=>x.goal).join(' / ')+' 共用主视角录像','warn');
  head.append(left);
  const screen=E('div','screen');
  if (r.video) makePlayer(r,screen,head);
  else screen.append(E('div','empty','本版此条件未恢复视频。'));
  const body=E('div','card-body');
  body.append(E('div','line',r.category));
  if (r.instruction) body.append(E('div','line instruction',r.instruction));
  if (r.coverage!=null) body.append(E('div','line','圈内覆盖 '+(r.coverage*100).toFixed(1)+'% · 圈外擦除 '+(r.outside_cm2||0).toFixed(2)+' cm²'));
  if (r.expert_success!=null) body.append(E('div','line','专家物理结果 · '+(r.expert_success?'成功':'未成功')));
  if (r.full>=7 && r.peak!=null && r.over!=null) body.append(E('div','line','原速峰值时刻 '+r.peak.toFixed(2)+'s · ≥7° 累计 '+r.over.toFixed(2)+'s · 待审'));
  const details=E('details');
  details.append(E('summary','','版本、资产与说明'));
  if (r.note) details.append(E('p','',r.note));
  if (r.assets.length) details.append(E('p','asset','资产 · '+r.assets.join('、')));
  details.append(E('p','','审核版 · '+review.label+'　采集来源 · '+r.version));
  if (r.source_world) details.append(E('p','asset','源世界 '+r.source_world+'　清单世界 '+r.release_world+'　目标 '+r.goal));
  details.append(E('p','asset','记录 ID　'+r.id));
  if (r.video) details.append(originalLink('打开主视角原视频',r.video));
  if (r.wrist) details.append(originalLink('打开腕部原视频',r.wrist));
  details.append(button('复制本条链接',e=>copyURL(e.currentTarget,linkTo(r),'复制本条链接')));
  body.append(details);
  card.append(head,screen,body);
  return card;
}
function renderVideos() {
  const count=filtered.length, pages=Math.ceil(count/groupSize);
  const msg=count?'第 '+(page+1)+' / '+pages+' 组 · '+totalWorlds(filtered)+' 世界 / '+count+' 条件':'当前筛选没有记录';
  $('page-info').textContent=$('page-bottom').textContent=msg;
  for (const id of ['prev','prev-bottom']) $(id).disabled=page===0;
  for (const id of ['next','next-bottom']) $(id).disabled=page+1>=pages;
  $('copy').textContent='复制本组链接';
  $('copy').hidden=!count;
  const visible=filtered.slice(page*groupSize,(page+1)*groupSize);
  $('player-info').textContent=count ? '当前组 '+countVideo(visible)+' 条原视频 · '+visible.filter(r=>r.wrist).length+' 条可切换腕部视角' : '';
  if (!count) {showEmpty();return;}
  $('cards').replaceChildren(...visible.map(cardFor));
  // Begin playback when the first card enters view. Do not restart manually paused clips.
  if (players().length) {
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
  for (const [label,n] of [['类别',distributionRows.length],['训练条件',subset.filter(r=>r.split==='train').length],
    ['评测条件',subset.filter(r=>r.split==='eval').length],['已有视频',countVideo(subset)]]) {
    const d=E('div','stat');
    d.append(E('span','muted',label),E('strong','',n));metaBox.append(d);
  }
  $('export').disabled=!subset.length;
  if (!subset.length) {
    $('distribution').append(E('div','empty','当前审核版未收录本家族。'));
    return;
  }
  const table=makeTable(['类别 / 配置','训练 世界 / 条件 / 视频','评测 世界 / 条件 / 视频','实际资产（去重）','示例'],'category-table');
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
      b.append(frame,E('span','',splitName(split)+'示例'));
      examples.append(b);
    }
    const assets=[...new Set(g.rows.flatMap(r=>r.assets))], td=tr.insertCell();
    td.append(E('span','',assets.length+' 种资产 ID'));
    if (assets.length) {
      const details=E('details');
      details.append(E('summary','muted','查看资产'),E('p','asset',assets.join('、')));
      td.append(details);
    }
    tr.append(examples);
  }
  $('distribution').append(table);
}
function exportCSV() {
  const quote=x=>'"'+String(x).replaceAll('"','""')+'"';
  const values=[['审核版本','家族','类别 ID','类别','训练世界','训练条件','训练视频','评测世界','评测条件','评测视频'],
    ...distributionRows.map(g=>[review.id,family,g.id,g.category,...g.train,...g.eval])];
  const u=URL.createObjectURL(new Blob(['\ufeff'+values.map(r=>r.map(quote).join(',')).join('\n')],{type:'text/csv;charset=utf-8'}));
  const a=E('a');a.href=u;a.download=review.id+'-'+family+'-类别分布.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(u),1000);
}
function bindControls() {
  $('review-version').onchange=()=>{
    const next=$('review-version').value;
    if (next===review.id) return;
    stopMedia();
    document.body.setAttribute('aria-busy','true');
    $('snapshot').textContent='正在切换审核清单…';
    location.assign('?review='+next+'#'+(next.startsWith('f07-')?'F07':family)+'/'+mode);
  };
  window.addEventListener('pageshow',e=>{if (e.persisted) location.reload();});
  $('toggle-summary').onclick=()=>{
    const hidden=$('summary-content').hidden=!$('summary-content').hidden;
    $('toggle-summary').textContent=hidden?'展开概览':'收起概览';
    $('toggle-summary').setAttribute('aria-expanded',String(!hidden));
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
  $('copy').onclick=()=>copyURL($('copy'),linkTo(null,true),'复制本组链接');
  $('prev').onclick=()=>move(-1);
  $('prev-bottom').onclick=()=>move(-1,true);
  $('next').onclick=()=>move(1);
  $('next-bottom').onclick=()=>move(1,true);
  $('export').onclick=exportCSV;
  window.addEventListener('resize',updateScrollMargin);
  document.addEventListener('keydown',e=>{
    if (mode!=='videos' || e.target.matches('input,select,textarea,video') || e.altKey || e.metaKey || e.ctrlKey) return;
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
  meta=await read('index');
  const key=params.get('review');
  const legacy=!key || key==='all' || key==='initial-stability';
  review=meta.versions.find(v=>v.id===(legacy?meta.default:key));
  if (!review) throw new Error('此审核版不在快照中，未加载其他版本。');
  $('snapshot').textContent='正在加载'+review.label+'…';
  const data=await read(review.id);
  if (data.review!==review.id) throw new Error('审核版与清单不符，已停止加载。');
  rows=data.rows;
  byID=new Map(rows.map(r=>[r.id,r]));
  if (byID.size!==rows.length) throw new Error('记录 ID 重复。');
  for (const r of rows) {
    r.assets??=[];
    if (!r.video) continue;
    if (!sameMovie.has(r.video)) sameMovie.set(r.video,[]);
    sameMovie.get(r.video).push(r);
  }
  categories=new Map();
  for (const g of data.categories) {
    g.rows=g.sample_ids.map(id=>byID.get(id));
    if (g.rows.some(r=>!r || r.category_id!==g.id || r.family!==g.family)) throw new Error('类别与记录不一致。');
    categories.set(g.id,g);
  }
  const special=review.id.startsWith('f07-');
  const [code,view]=initialHash;
  family=meta.families.some(f=>f.id===code) ? code : special?'F07':'F01';
  mode=view==='distribution'?'distribution':'videos';
  options('review-version',meta.versions.map(v=>[v.id,v.label]));
  $('review-version').value=review.id;
  const batches=[...new Set(rows.flatMap(r=>r.batch_ids))].sort();
  options('batch-filter',[['','全部批次'],...batches.map(b=>[b,batchName(b)])]);
  options('status',[['','全部状态'],...[...new Set(rows.map(r=>r.status))].map(k=>[k,LABEL[k]||k])]);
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
      if (!r || code && code!==r.family) throw new Error('这条记录不属于所选审核版或家族。');
      family=r.family;mode='videos';setVariants();resetFilters(true);sample=id;
    } else if (params.has('category')) {
      const g=categories.get(params.get('category'));
      if (!g || g.family!==family) throw new Error('当前审核版与家族中没有这个类别。');
      category=g.id;
    }
    const n=Number(params.get('page'));
    if (Number.isSafeInteger(n) && n>0) page=n-1;
  }
  bindControls();
  render();
  if (sample || view==='distribution' || params.has('page') || params.has('category') || params.get('view')==='videos') goToView();
}
start().catch(error=>{
  document.body.setAttribute('aria-busy','true');
  $('snapshot').textContent=error.message+' ';
  const home=E('a','','打开默认审核版');
  home.href=location.pathname;
  $('snapshot').append(home);
});
