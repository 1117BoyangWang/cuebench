'use strict';
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
function button(label, action, cls) {
  const b = el('button', label, cls);
  b.onclick = action;
  return b;
}
const host = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? './' : 'https://cuebench-media.boyangwang1117.chatgpt.site/';
const url = key => host + 'v/' + key + '.mp4';
const statuses = {verified:'旧池资格通过', expert_success:'开发专家成功', execution_complete:'执行完成待审', failed:'执行失败', pending:'尚未执行'};
const result = {verified:'success',expert_success:'success',execution_complete:'complete',failed:'failed',pending:'pending'};
const advanced = ['batch','status','result','stability','tilt','full'];
const controls = ['split','variant','media','search', ...advanced];
const num = n => n.toLocaleString('en-US');
let index, family, section, dataset, rows, filtered, group, page, categories, generation=0, paused=false;
const loaded = new Map();
const players = () => Array.from(document.querySelectorAll('#cards video'));
const selected = (b, on) => b.setAttribute('aria-pressed', String(on));
function expand(id, target, open) {
  $(id).setAttribute('aria-expanded', String(open));
  $(target).hidden = !open;
}
function clearPlayers() {
  for (const v of players()) {
    v.onloadedmetadata = v.onplaying = v.onerror = null;
    v.pause();
    v.removeAttribute('src');
    v.load();
  }
  $('cards').replaceChildren();
}
async function read(path) {
  const res = await fetch('data/' + path + '.json');
  if (!res.ok) throw Error('HTTP ' + res.status);
  return res.json();
}
function failure() {
  $('notice').hidden=false;
  $('notice').replaceChildren(el('p','清单暂时无法读取，请检查网络后重试。'),button('重试',()=>location.reload()));
}
function choices(id, label, items, current='') {
  const options = items.map(([k, v])=>new Option(v, k));
  if (label) options.unshift(new Option(label, ''));
  $(id).replaceChildren(...options);
  $(id).value = current;
  if ($(id).selectedIndex < 0) $(id).selectedIndex = 0;
}
function fillTable(target, headings, values) {
  const table=el('table'),head=table.createTHead().insertRow(),body=table.createTBody();
  for (const h of headings) head.append(el('th',h));
  for (const row of values) {
    const tr=body.insertRow();
    for (const x of row) tr.insertCell().append(x instanceof Node ? x : String(x));
  }
  $(target).replaceChildren(table);
}
function overview() {
  const stats=index.families.map(f=>{
    const s=f.stats[$('version').value];
    const go=button(f.id+' '+f.name,()=>selectFamily(f.id),'link');
    return [go,s.train.join(' / '),s.eval.join(' / ')];
  });
  fillTable('summary',['家族','训练 · 世界 / 条件 / 主视角 / 腕部','评测 · 世界 / 条件 / 主视角 / 腕部'],stats);
}
function refreshRows() {
  const version=$('version').value;
  rows=dataset.rows.filter(r=>version==='all'||r.review_versions?.includes(version));
  const variants=[...new Set(rows.map(r=>r.variant))].sort();
  choices('variant','全部',variants.map(v=>[v,v]));
  const batches=[...new Set(rows.flatMap(r=>r.batch_ids||[]))].sort();
  choices('batch','全部',batches.map(v=>[v,v]));
  choices('status','全部',Object.entries(statuses).filter(([k])=>rows.some(r=>r.status===k)));
  const set=new Set(rows);
  categories=dataset.groups.map(g=>({name:g.name,records:g.members.map(i=>dataset.rows[i]).filter(r=>set.has(r))})).filter(g=>g.records.length);
  $('scope').textContent=family+' · '+num(rows.length)+' 条记录 · '+num(rows.filter(r=>r.video).length)+' 段主视角';
  overview();
}
function resetFilters(media='video') {
  for (const c of controls) $(c).value = c==='media' ? media : '';
  group=null;
  page=0;
}
async function selectFamily(code, saved=null) {
  const ticket=++generation;
  family=code;
  clearPlayers();
  $('notice').hidden=true;
  $('scope').textContent='正在读取 '+code+'…';
  $('gallery').hidden=$('stats').hidden=true;
  for (const b of $('families').children) {
    selected(b,b.dataset.code===code);
    if (b.dataset.code===code && $('families').scrollWidth>$('families').clientWidth)
      $('families').scrollLeft=b.offsetLeft-$('families').offsetLeft-8;
  }
  try {
    if (!loaded.has(code)) loaded.set(code, read(code));
    const data=await loaded.get(code);
    if (ticket!==generation) return;
    dataset=data;
    refreshRows();
    resetFilters();
    if (saved) {
      for (const k of controls) if(saved.has(k)) {
        const original=$(k).value;
        $(k).value=saved.get(k);
        if ($(k).tagName==='SELECT' && $(k).selectedIndex<0) $(k).value=original;
      }
      const i=Number(saved.get('group'));
      if(saved.has('group') && Number.isInteger(i) && categories[i]) group=categories[i];
      page=Math.max(0,(parseInt(saved.get('page'),10)||1)-1);
    }
    expand('more','advanced',advanced.some(k=>$(k).value));
    render();
  } catch (e) { console.error(e); failure(); }
}
function matches(r,q) {
  const is=k=>!$(k).value||$(k).value===r[k];
  const t=$('tilt').value, f=$('full').value, st=$('stability').value;
  const media=$('media').value;
  return is('split') && is('variant') && is('status')
    && (!$('batch').value||r.batch_ids?.includes($('batch').value))
    && (!$('result').value||result[r.status]===$('result').value)
    && (!media || (media==='missing' ? !r.video : media==='both' ? !!r.wrist : !!r.video))
    && (!st || (st==='any' ? !!r.stability : r.stability===st))
    && (!t || t===(r.tilt==null ? 'unknown' : r.tilt<5 ? 'low' : r.tilt<=10 ? 'mid' : 'high'))
    && (!f || (r.split==='train' && f===(r.full==null ? 'unknown' : r.full<7 ? 'low':'high')))
    && (!q || [r.world,r.goal,r.variant,r.category,r.instruction,r.id,...(r.assets||[])].join(' ').toLowerCase().includes(q));
}
function remember() {
  const p=new URLSearchParams();
  if ($('version').value!==index.default) p.set('review',$('version').value);
  for (const k of controls) if ($(k).value!==(k==='media'?'video':'')) p.set(k,$(k).value);
  if (group) p.set('group',categories.indexOf(group));
  if (page) p.set('page',page+1);
  history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+'#'+family+(section==='stats'?'/distribution':''));
}
function details(r) {
  const d=el('details'),list=el('dl');
  d.append(el('summary','样本详情'),list);
  const field=(label,value)=>{
    if(value!=null&&value!=='') list.append(el('dt',label),el('dd',value));
  };
  field('类别',r.category);
  field('目标',r.goal);
  field('批次',r.batch_ids?.join('、'));
  field('资产',r.assets?.join('、'));
  field('提示',r.cue);
  if (r.tilt!=null) field('原倾角峰值',r.tilt.toFixed(2)+'°');
  if (r.full!=null) field('全程峰值',r.full.toFixed(2)+'°'+(r.peak!=null?' · '+r.peak.toFixed(2)+' 秒':''));
  if (r.over!=null) field('达到 7°',r.over.toFixed(2)+' 秒');
  if (r.stability) field('初态复核',r.stability==='sustained_motion_review'?'持续运动':'短暂速度峰值');
  if (typeof r.coverage==='number') field('覆盖率',(r.coverage*100).toFixed(1)+'%');
  if (typeof r.outside_cm2==='number') field('越界面积',r.outside_cm2.toFixed(2)+' cm²');
  field('快照备注',r.note);
  return d;
}
function card(r) {
  const article=el('article',null,'card'),head=el('div',null,'card-head'),left=el('div');
  const tags=el('div',null,'tags');
  tags.append(el('span',r.split==='train'?'训练':'评测'),el('span',r.variant),
    el('span',statuses[r.status],result[r.status]==='success'?'good':'warn'));
  left.append(el('h2',r.world+' / '+r.goal),tags);
  head.append(left);
  const screen=el('div',null,'screen'),body=el('div',null,'card-body'),meta=el('div',null,'meta-row');
  body.append(el('p',r.instruction||r.category||r.variant),meta);
  meta.append(details(r));
  article.append(head,screen,body);
  if (!r.video) {
    if (r.poster) {
      const img=el('img'); img.src='posters/'+r.poster; img.alt=r.world+' 静态预览'; screen.append(img);
    }
    screen.append(el('span',r.poster?'仅有静态预览':'此记录暂无视频','hint'));
    return article;
  }
  const v=el('video'),hint=el('span','正在加载视频…','hint'),open=el('a','打开原视频');
  v.muted=v.defaultMuted=v.playsInline=v.loop=v.controls=true;
  v.preload='metadata';
  open.target='_blank';open.rel='noopener';
  screen.append(v,hint);meta.append(open);
  const cam=el('div',null,'cam');
  const main=button('主视角',()=>swap(false)),wrist=button('腕部',()=>swap(true));
  if(r.wrist){cam.append(main,wrist);head.append(cam);}
  let chosen=null;
  function swap(second, force=false) {
    if (second===chosen&&!force) return;
    const keep=chosen===null||force ? !paused : !v.paused;
    const time=v.currentTime||0;
    chosen=second;
    selected(main,!second);selected(wrist,second);
    v.setAttribute('aria-label',r.world+' '+r.goal+(second?' 腕部':' 主视角'));
    if(!second&&r.poster)v.poster='posters/'+r.poster;
    else v.removeAttribute('poster');
    hint.hidden=false; hint.textContent='正在加载视频…';
    v.onloadedmetadata=()=>{
      if(time && v.duration>0) v.currentTime=Math.min(time,v.duration-.01);
      v.playbackRate=Number($('speed').value);
    };
    v.onloadeddata=v.onplaying=()=>{hint.hidden=true;};
    v.onerror=()=>{
      hint.hidden=false;
      hint.replaceChildren(button('视频加载失败，点此重试',()=>swap(chosen,true)));
    };
    open.href=v.src=url(second?r.wrist:r.video);
    v.defaultPlaybackRate=v.playbackRate=Number($('speed').value);
    if (keep) v.play().catch(()=>{if(!v.error)hint.hidden=true;});
  }
  swap(false);
  return article;
}
function noMatches() {
  const empty=el('div',null,'empty'),available=dataset.rows.filter(r=>r.video);
  const missing=!rows.some(r=>r.video);
  const help=missing
    ? (available.length?'其他历史版本中有录像，可切换版本查看。':'本次综合快照没有关联该家族的录像，可查看任务记录和类别分布。')
    : '可以清空搜索词，或调整划分、子类型和媒体条件。';
  empty.append(el('h2',!rows.length?'该版本未收录此家族':missing?'该版本没有可播放的录像':'没有符合筛选条件的记录'),el('p',help));
  if(missing&&available.length) empty.append(button('查看所有版本的视频',()=>switchVersion('all')));
  if(rows.length) empty.append(button('查看本版本全部记录',()=>{resetFilters('');render();}));
  else if(!available.length) empty.append(button('查看全部版本',()=>{switchVersion('all');resetFilters('');render();}));
  return empty;
}
function drawVideos() {
  clearPlayers();
  const q=$('search').value.trim().toLowerCase();
  filtered=(group?group.records:rows).filter(r=>matches(r,q));
  const pages=Math.ceil(filtered.length/4);
  page=Math.max(0,Math.min(page,pages-1));
  $('page').value=pages?page+1:'';
  $('page').max=Math.max(1,pages);
  $('page').disabled=!pages;
  $('page-count').textContent='/ '+pages+' 组';
  $('bottom-page').textContent=(pages?page+1:0)+' / '+pages;
  $('count').textContent=num(filtered.length)+' 条记录';
  for(const b of document.querySelectorAll('.prev')) b.disabled=!page;
  for(const b of document.querySelectorAll('.next')) b.disabled=page>=pages-1;
  $('active-category').hidden=!group;
  if (group) $('active-category').replaceChildren(el('span',group.name),button('清除类别',()=>{group=null;page=0;render();},'link'));
  if(!pages)$('cards').append(noMatches());
  else for (const r of filtered.slice(page*4,page*4+4)) $('cards').append(card(r));
  $('pause').disabled=$('play').disabled=$('speed').disabled=!players().length;
  const count=advanced.filter(k=>$(k).value).length;
  $('more').textContent=count?'更多筛选 · '+count:'更多筛选';
}
const columns=['类别','世界','条件','训练','评测','主视角','腕部'];
function counts(g) {
  const rr=g.records;
  return [g.name,new Set(rr.map(r=>r.world)).size,rr.length,...['train','eval'].map(k=>rr.filter(r=>r.split===k).length),
    rr.filter(r=>r.video).length,rr.filter(r=>r.wrist).length];
}
function drawStats() {
  const values=categories.map(g=>{
    const [, ...values]=counts(g);
    const b=button(g.name,()=>{resetFilters('');group=g;section='videos';render();},'link');
    return [b,...values];
  });
  fillTable('stat-table',columns,values);
  $('csv').disabled=!values.length;
  if(!values.length)$('stat-table').append(el('p','当前版本没有该家族的记录，请切换版本。'));
}
function render() {
  const stats=section==='stats';
  selected($('videos'),!stats);selected($('distribution'),stats);
  $('stats').hidden=!stats;$('gallery').hidden=stats;
  if(stats){clearPlayers();drawStats();}else drawVideos();
  remember();
}
function switchVersion(v) {
  $('version').value=v;
  if(v==='f07-single-hold-20261113')return selectFamily('F07',new URLSearchParams('media='));
  refreshRows();resetFilters();render();
}
function go(target,top=false) {
  page=target;
  render();
  if(top)document.querySelector('.controls').scrollIntoView({block:'start'});
}
function fromLocation() {
  const p=new URLSearchParams(location.search);
  const [code,mode]=location.hash.slice(1).split('/');
  section=mode==='distribution'?'stats':'videos';
  const v=p.get('review');
  $('version').value=[...$('version').options].some(o=>o.value===v)?v:index.default;
  const single=v==='f07-single-hold-20261113';
  if(single&&!p.has('media'))p.set('media','');
  return selectFamily(index.families.some(f=>f.id===code)?code:single?'F07':'F01',p);
}
async function init(){
  index=await read('index');
  $('totals').textContent='全部版本共 '+num(index.records)+' 条记录 · '+num(index.primary)+' 段主视角 · '+num(index.wrist)+' 段腕部视角';
  choices('version',null,[...index.versions.map(v=>[v.id,v.label]),['all','全部版本（合并记录）']],index.default);
  for (const f of index.families) {
    const b=button(f.name,()=>selectFamily(f.id));
    b.dataset.code=f.id;b.prepend(el('span',f.id));$('families').append(b);
  }
  $('overview').onclick=()=>expand('overview','overview-body',$('overview-body').hidden);
  $('more').onclick=()=>expand('more','advanced',$('advanced').hidden);
  $('version').onchange=()=>switchVersion($('version').value);
  $('videos').onclick=()=>{section='videos';render();};
  $('distribution').onclick=()=>{section='stats';render();};
  $('csv').onclick=()=>{
    const data=[columns,...categories.map(counts)].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
    const link=el('a');
    link.href=URL.createObjectURL(new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'}));
    link.download=family+'-'+$('version').value+'.csv';link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1500);
  };
  $('play').onclick=()=>{paused=false;players().forEach(v=>v.play().catch(()=>{}));};
  $('pause').onclick=()=>{paused=true;players().forEach(v=>v.pause());};
  $('speed').onchange=()=>players().forEach(v=>{v.defaultPlaybackRate=v.playbackRate=Number($('speed').value);});
  for (const k of controls) if(k!=='search') $(k).onchange=()=>go(0);
  let debounce;
  $('search').oninput=()=>{clearTimeout(debounce);debounce=setTimeout(()=>go(0),220);};
  $('reset').onclick=()=>{resetFilters();render();};
  for (const b of document.querySelectorAll('.prev,.next'))
    b.onclick=()=>go(page+(b.classList.contains('prev')?-1:1),!!b.closest('.bottom'));
  $('page').onchange=()=>go((parseInt($('page').value,10)||1)-1);
  $('page').onkeydown=e=>{if(e.key==='Enter')e.currentTarget.blur();};
  window.addEventListener('hashchange',fromLocation);
  await fromLocation();
}
init().catch(e=>{console.error(e);failure();});
