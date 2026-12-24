(() => {
  'use strict';
  const {t,zh,icon}=window.VCB;
  const $=id=>document.getElementById(id);
  const node=(type,cls='',txt='')=>{
    const e=document.createElement(type);
    e.className=cls;e.textContent=txt;return e;
  };
  const title=(el,text)=>{el.setAttribute('aria-label',text);el.title=text;};
  const num=n=>n.toLocaleString('en-US');
  const local=['localhost','127.0.0.1'].includes(location.hostname);
  const clip=r=>(local?'./':'https://cuebench-media.boyangwang1117.chatgpt.site/')+'v/'+r.video+'.mp4';
  const still=r=>'thumbs/'+r.video+'.webp';
  const repo='https://github.com/1117BoyangWang/cuebench';
  const release='accepted-complete-20261113-v2';
  const review='./explore.html?review='+release;
  const explore=(f='F01',suffix='',view='videos')=>review+suffix+'#'+f+'/'+view;
  const record=r=>explore(r.family,'&sample='+encodeURIComponent(r.id));
  const familyNames=['Object Selection','Source–Target Binding','Position & Orientation','Paths & Avoidance','Set Operations','Sequential Execution','Motion Extent','Region Interaction','Multi-Constraint Tasks'];
  const desc=[
    ['Choose one object among similar items by its colored mark.','根据彩色标记，在相似的物体中选出目标。'],
    ['Match a marked object with its destination before moving it.','先确定两个标记分别对应的物体和目的地，再移动物体。'],
    ['Place an object at a target or align it with an outline.','将物体放到指定位置，或与画面中的轮廓对齐。'],
    ['Move to a target without crossing marked regions.','将物体送至目标位置，途中避开标出的禁区。'],
    ['Apply the same instruction to every member of a marked set.','找到标记所指的物体集合，对其中每件物体执行指令。'],
    ['Press or move objects in the order shown by their numbers.','按数字给出的顺序依次按下或移动物体。'],
    ['Adjust a dial or slider to the indicated position.','转动旋钮或移动滑杆，使其到达指定位置。'],
    ['Erase inside a marked area while preserving the surface outside it.','擦除指定区域，同时尽可能保留区域外的内容。'],
    ['Follow multiple object assignments and ordering rules in one task.','在一次任务中同时满足多个物体的配对关系和顺序要求。']
  ];
  const label=(f,i)=>t(familyNames[i],f.name);
  const names={T01:['Pick an object','选择并抓取'],T02:['Press a button','选择按钮'],T04a:['Place on target','对准目标'],T04b:['Place on an object','放到物体上'],
    T05:['Cover an object','覆盖物体'],T06a:['Match and place','配对与放置'],T06b:['Match two objects','匹配两个物体'],T07a:['Place in a container','放入容器'],T07b:['Nest objects','物体套放'],
    T08:['Stack objects','堆叠物体'],T09:['Reach the target','放到靶心'],T10:['Align with outline','对齐轮廓'],CARRY_AVOID:['Avoid red zones','避开禁区'],
    T15:['Move in order','按序移动'],T16:['Press in order','按序按键'],X01:['Sort by letter','按字母分拣']};
  const action=r=>t(...names[r.variant]);
  const splitNames={all:t('All tasks','全部任务'),train:t('Training','训练'),eval:t('Evaluation','评测')};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let data, wallPaused=reduced.matches, wallVisible=true;
  let toastTimer;
  async function copyLink(url,button) {
    try {
      await navigator.clipboard.writeText(new URL(url,location.href).href);
      if(!button.dataset.reset)button.dataset.reset=button.innerHTML;
      clearTimeout(button.indicator);
      button.innerHTML=icon('check',17)+(button===$('copy-home')?t('Copied','已复制'):'');
      if(!$('viewer').open){
        $('toast').textContent=t('Link copied','链接已复制');$('toast').hidden=false;
        clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,1800);
      }
      button.indicator=setTimeout(()=>{button.innerHTML=button.dataset.reset;},1650);
    } catch {window.prompt(t('Copy link','复制链接'),new URL(url,location.href).href);}
  }
  if(zh) {
    document.querySelectorAll('[data-zh]').forEach(el=>el.textContent=el.dataset.zh);
    document.title='VisualCueBench — 机器人操作中的视觉提示理解与执行基准';
  }
  document.querySelectorAll('.kicker').forEach(el=>el.innerHTML=icon(el.dataset.icon,16)+el.textContent);
  function link(href,s,cls=''){
    const a=node('a',cls,s);
    a.href=href;
    if(href.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer';}
    return a;
  }
  function entry(item){
    const [key,en,cn,url,color]=item;
    const a=link(url,'','entry');
    a.style.setProperty('--color',color);
    a.innerHTML=icon(key)+t(en,cn)+icon('open',13);
    if(url.endsWith('.json')){a.download=release+'.json';a.title=t('Download the review manifest (JSON)','下载当前版清单 (JSON)');}
    return a;
  }
  const actions=[
    ['overview','Overview','任务对照','#overview','#494481'],
    ['gallery','Gallery','任务画廊','#dataset','#5c67b4'],
    ['github','GitHub','GitHub',repo,'var(--ink)'],
    ['data','Dataset','下载清单','data/'+release+'.json','#276898'],
    ['chart','Statistics','数据统计','#statistics','#ac701e'],
    ['compass','Explorer','浏览视频',review,'#207661']
  ];
  $('entries').append(...actions.map(entry));
  $('resource-links').append(entry(actions[5]),entry(['book','Release notes','版本说明',repo+'#readme','#694ba8']),entry(['data','Download JSON','下载清单',actions[3][3],'#287396']));
  $('back').innerHTML=t('Back to top','返回顶部')+icon('up',16);
  $('copy-home').innerHTML=icon('link',16)+t('Copy link','复制链接');
  $('copy-home').onclick=()=>copyLink('./',$('copy-home'));
  function headline(){
    data.families.forEach((f,i)=>{
      const target=explore(f.id,!f.all.primary?'&media=&result=':f.id==='F08'?'&result=':'');
      const name=label(f,i);
      const a=link(target,name);
      a.append(node('sup','',f.id));
      $('families-home').append(a);
      const card=link(target,'','family-card');
      const color=['#3566ba','#6d53b4','#b16423','#198475','#9f496a','#405fba','#256c95','#7c54ac','#af574e'][i];
      card.style.setProperty('--color',color);
      const ind=node('div');
      ind.innerHTML=icon(['lens','link','compass','world','gallery','stack','chart','data','book'][i],24)+'<strong>'+f.id+'</strong>'+icon('open',15);
      card.append(ind,node('h3','',name),node('p','',t(...desc[i])));
      $('family-cards').append(card);
    });
    for(const [key,glyph,en,cn] of [['worlds','world','Scenes','场景'],['conditions','stack','Conditions','条件'],['primary','camera','Main views','主视角记录'],['wrist','lens','Wrist views','腕部视角记录']]){
      const metric=node('div','metric');
      metric.innerHTML=icon(glyph,29)+'<span><b>'+num(data.stats.all[key])+'</b><small>'+t(en,cn)+'</small></span>';
      $('metrics').append(metric);
    }
  }
  // Retry the same file after a transient CDN failure. Never substitute another goal.
  document.addEventListener('error',event=>{
    const img=event.target;
    if(!(img instanceof HTMLImageElement) || !img.isConnected || !img.src.includes('/thumbs/'))return;
    const tries=Number(img.dataset.tries||0);
    if(tries>=2)return;
    img.dataset.tries=String(tries+1);
    const url=new URL(img.src);
    url.searchParams.set('retry',String(tries+1));
    setTimeout(()=>{if(img.isConnected)img.src=url.href;},850*(tries+1));
  },true);
  function refreshWall(){
    $('wall').classList.toggle('still',wallPaused||!wallVisible||document.hidden);
    $('motion').innerHTML=icon(wallPaused?'play':'pause',17);
    title($('motion'),wallPaused?t('Resume background motion','继续背景滚动'):t('Pause background motion','暂停背景滚动'));
  }
  function buildWall(){
    const wall=$('wall');
    let size='';
    function fit(){
      const wide=Math.max(128,Math.min(164,innerWidth*.105));
      const high=Math.ceil($('home').offsetHeight/(wide*.625+16))+1;
      const cols=Math.max(12,Math.ceil(innerWidth/(wide+16))+1);
      const key=high+'-'+cols;
      if(size===key) return;
      size=key;
      wall.replaceChildren();
      for(let row=0;row<high;row++){
        const strip=node('div','strip'),group=node('div','strip-group');
        const time=(wide+16)*cols/[26,15,36,20][row%4];
        strip.style.setProperty('--travel',time+'s');
        strip.style.setProperty('--offset',(-time*((row*.263+.405)%1))+'s');
        strip.style.setProperty('--mobile-offset',-(row*63%140)+'px');
        for(let col=0;col<cols;col++){
          const s=data.samples[((row*cols+col)*11)%data.samples.length];
          const img=new Image();
          img.alt='';img.src=still(s);img.decoding='async';
          group.append(img);
        }
        strip.append(group,group.cloneNode(true));wall.append(strip);
      }
    }
    fit();
    new ResizeObserver(fit).observe($('home'));
    $('motion').onclick=()=>{wallPaused=!wallPaused;refreshWall();};
    new IntersectionObserver(([e])=>{wallVisible=e.isIntersecting;refreshWall();}).observe($('home'));
    document.addEventListener('visibilitychange',refreshWall);
    refreshWall();
  }
  function switches(id,items,choose){
    let selected=0;
    const box=$(id);
    const go=i=>{
      selected=(i+items.length)%items.length;
      tabs.forEach((b,k)=>b.setAttribute('aria-pressed',String(selected===k)));
      choose(items[selected][0],selected);
    };
    const tabs=items.map(([,name],i)=>{
      const b=node('button','',name);
      b.onclick=()=>go(i);return b;
    });
    const arrow=n=>{
      const b=node('button','chevron');b.innerHTML=icon(n>0?'next':'prev',18);
      title(b,n>0?t('Next','下一项'):t('Previous','上一项'));b.onclick=()=>go(selected+n);
      return b;
    };
    box.append(arrow(-1),...tabs,arrow(1));
    go(0);
  }
  function video(r,controls=false){
    const v=node('video');
    v.muted=true;v.playsInline=true;v.poster=still(r);v.controls=controls;
    v.preload='none';
    title(v,r.world+' / '+r.goal);
    v.src=clip(r);return v;
  }
  function dispose(v){
    v.pause();v.removeAttribute('src');v.load();v.remove();
  }
  let pair=[], playing=false, pairOnscreen=false, manualPause=false, ticket=0;
  const timeString=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
  const progress=()=>Math.max(0,...pair.map(v=>v.currentTime));
  const length=()=>Math.max(0,...pair.map(v=>Number.isFinite(v.duration)?v.duration:0));
  function timer(){
    const n=progress(),end=length();
    $('time').textContent=timeString(n);
    $('duration').textContent=end?timeString(end):'–:––';
    $('seek').max=end||1;$('seek').value=n;
  }
  function control(){
    $('pair-toggle').innerHTML=icon(playing?'pause':'play');
    title($('pair-toggle'),playing?t('Pause comparison','暂停对照'):t('Play comparison','播放对照'));
  }
  function pause(){
    ticket++;playing=false;pair.forEach(v=>v.pause());control();
  }
  function seek(value){
    pair.forEach(v=>{if(v.readyState>=1)v.currentTime=Math.min(value,v.duration);});timer();
  }
  async function play(){
    if(!pair.length||playing)return;
    for(const v of pair) if(v.error)v.load();
    const version=++ticket;
    if(pair.every(v=>v.ended))seek(0);
    playing=true;control();
    const rate=Number($('playback').value);
    const videos=pair;
    const outcomes=await Promise.allSettled(videos.map(async v=>{
      v.playbackRate=rate;
      if(!v.ended)await v.play();
    }));
    if(version!==ticket)return;
    if(outcomes.every(x=>x.status==='rejected')||videos.every(v=>v.paused))pause();
    if(videos.every(v=>v.readyState>=2)&&Math.abs(videos[0].currentTime-videos[1].currentTime)>.25)seek(0);
  }
  function autoplay(){
    if(pairOnscreen&&!manualPause&&!document.hidden&&!$('viewer').open)play();
    else if(playing)pause();
  }
  function compare(){
    title($('seek'),t('Playback position','播放位置'));
    title($('playback'),t('Playback speed','播放速度'));
    const byID=new Map(data.samples.map(r=>[r.id,r]));
    const labels=[t('Selection','选择'),t('Placement','放置'),t('Orientation','朝向'),t('Sequence','顺序')];
    const pairs=data.pairs.map(ids=>ids.map(id=>byID.get(id)));
    if(pairs.some(([a,b])=>!a||!b||a.world!==b.world||a.video===b.video||a.instruction!==b.instruction))throw Error('Pair mismatch');
    manualPause=reduced.matches;
    switches('pair-control',pairs.map((v,i)=>[v,labels[i]]),records=>{
      pause();
      pair.forEach(dispose);pair=[];
      $('pair').replaceChildren();
      for (const r of records) {
        const fig=node('figure');
        const v=video(r);
        const a=link(record(r),r.family+' / '+r.goal);
        a.innerHTML+=icon('open',13);
        title(a,r.world+' / '+r.goal);
        v.ontimeupdate=timer;v.onloadedmetadata=timer;
        v.onended=()=>{
          if(pair.every(v=>v.ended||v.error)){
            pause();
            if(pairOnscreen&&!manualPause&&!document.hidden&&!reduced.matches&&!pair.some(x=>x.error)){seek(0);play();}
          }
        };
        v.onerror=()=>{if(v.isConnected){fig.classList.add('offline');a.textContent=t('Open original','打开原片');a.href=clip(r);}};
        fig.append(v,a);$('pair').append(fig);pair.push(v);
      }
      $('pair-instruction').textContent='“'+records[0].instruction+'”';
      timer();autoplay();
    });
    new IntersectionObserver(([e])=>{pairOnscreen=e.intersectionRatio>=.25;autoplay();},{threshold:[0,.25,.55]}).observe($('compare'));
    $('pair-toggle').onclick=()=>{manualPause=playing;if(playing)pause();else play();};
    $('pair-replay').innerHTML=icon('replay',18);
    title($('pair-replay'),t('Replay both','从头播放'));
    $('pair-replay').onclick=()=>{manualPause=false;seek(0);play();};
    $('seek').oninput=e=>seek(Number(e.target.value));
    $('playback').onchange=e=>pair.forEach(v=>v.playbackRate=Number(e.target.value));
    document.addEventListener('visibilitychange',autoplay);
  }
  const viewer=$('viewer');
  let items=[],at=0;
  function openItem(n){
    at=(n+items.length)%items.length;
    const r=items[at];
    $('screen').querySelectorAll('video').forEach(dispose);
    $('modal-title').textContent=r.family+' · '+action(r);
    $('modal-text').textContent=r.instruction;
    $('modal-meta').textContent=[splitNames[r.split],r.world,r.goal,t('Nov 13 · Completed v2','11 月 13 日 · 最新补齐审核版 v2')].join('   /   ');
    $('record').href=record(r);
    $('copy-clip').onclick=()=>copyLink(record(r),$('copy-clip'));
    const v=video(r,true);
    $('screen').replaceChildren(v);
    if(!viewer.open)viewer.showModal();
    v.loop=true;v.play().catch(()=>{});
    pause();
  }
  function gallery(){
    $('record').innerHTML=t('View record','查看记录')+icon('arrow',16);
    const setup=(id,key,caption,click)=>{
      $(id).innerHTML=icon(key,17);title($(id),caption);$(id).onclick=click;
    };
    setup('close','close',t('Close','关闭'),()=>viewer.close());
    setup('prior','prev',t('Previous clip','上一条'),()=>openItem(at-1));
    setup('after','next',t('Next clip','下一条'),()=>openItem(at+1));
    setup('copy-clip','link',t('Copy link to record','复制这条记录的链接'),()=>{});
    viewer.onclose=()=>{$('screen').querySelectorAll('video').forEach(dispose);autoplay();};
    viewer.onkeydown=e=>{
      if(e.target.matches('video'))return;
      if(e.key==='ArrowRight')openItem(at+1);
      if(e.key==='ArrowLeft')openItem(at-1);
    };
    viewer.onclick=e=>{
      if(e.target!==viewer)return;
      const b=viewer.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)viewer.close();
    };
    switches('split-tabs',Object.entries(splitNames),key=>{
      $('tiles').querySelectorAll('video').forEach(dispose);
      $('tiles').replaceChildren();
      const seen=new Set();
      items=data.samples.filter(s=>{
        if((key!=='all'&&s.split!==key)||seen.has(s.world))return false;
        seen.add(s.world);return true;
      }).slice(0,15);
      items.forEach((r,n)=>{
        const b=node('button','tile'),frame=new Image(),legend=node('span','legend',action(r));
        frame.alt='';frame.src=still(r);frame.loading='lazy';
        legend.innerHTML+=icon('open',14);
        b.append(frame,legend);
        title(b,r.family+' · '+r.world+' / '+r.goal+' · '+r.instruction);
        let hover;
        const leave=()=>{clearTimeout(hover);b.querySelectorAll('video').forEach(dispose);};
        b.onpointerenter=e=>{
          if(e.pointerType==='touch'||reduced.matches||viewer.open)return;
          hover=setTimeout(()=>{
            if(!b.isConnected||viewer.open)return;
            const preview=video(r);
            preview.loop=true;preview.playbackRate=2;
            preview.onplaying=()=>preview.classList.add('ready');
            b.insertBefore(preview,legend);preview.play().catch(()=>{});
          },140);
        };
        b.onpointerleave=leave;
        b.onclick=()=>{leave();openItem(n);};
        $('tiles').append(b);
      });
      $('gallery-note').textContent=key==='train'?t('Training demonstrations include both a main camera and a wrist camera.','训练演示提供主视角和腕部视角。'):
        key==='eval'?t('These expert demonstrations use evaluation scenes. Open a clip to read its exact instruction.','这些专家演示来自评测场景。点击录像可查看对应的原始指令。'):
        t('Watch selected training and evaluation clips. Open a task to see the full frame and its instruction.','精选训练与评测录像。点击任务可查看完整画面和原始指令。');
      $('all-clips').innerHTML=t('Open the video explorer','浏览全部视频')+icon('arrow',17);
      $('all-clips').href=explore('F01',key==='all'?'':'&split='+key);
    });
  }
  function coverage(){
    const columns=[['name',t('Task family','任务家族')],['worlds',t('Scenes','场景')],['conditions',t('Conditions','条件')],['primary',t('Main views','主视角')],['wrist',t('Wrist views','腕部视角')]];
    let sort='name',ascending=true,split='all',list;
    function draw(){
      const table=$('totals');
      table.replaceChildren();
      const header=table.createTHead().insertRow();
      for(const [k,name] of columns){
        const th=node('th'),b=node('button','',name);th.scope='col';
        if(sort===k){
          th.setAttribute('aria-sort',ascending?'ascending':'descending');
          b.append(document.createTextNode(ascending?' ↑':' ↓'));
        }
        b.onclick=()=>{ascending=sort===k?!ascending:k==='name';sort=k;draw();};
        th.append(b);header.append(th);
      }
      const body=table.createTBody();
      list=data.families.map((f,i)=>({id:f.id,name:label(f,i),...f[split]})).sort((a,b)=>
        (ascending?1:-1)*(sort==='name'?a.id.localeCompare(b.id):a[sort]-b[sort]));
      for(const r of list) {
        const tr=body.insertRow(),th=node('th');th.scope='row';
        const url=explore(r.id,'&result=&media='+(split==='all'?'':'&split='+split));
        const a=link(url,r.name);a.prepend(node('span','',r.id));th.append(a);tr.append(th);
        for(const [k]of columns.slice(1)){
          const cell=tr.insertCell();cell.textContent=num(r[k]);
          if(k==='primary'){
            const bar=node('b','bar-number'),fill=node('i');
            bar.setAttribute('aria-hidden','true');fill.style.width=(r.primary*100/r.conditions)+'%';
            bar.append(fill);cell.prepend(bar);
          }
        }
      }
      const tr=table.createTFoot().insertRow();
      for(const [k]of columns)tr.append(node('th','',k==='name'?t('Total','总计'):num(data.stats[split][k])));
    }
    switches('stat-tabs',Object.entries(splitNames),key=>{split=key;draw();});
    $('export-stats').innerHTML=t('Download statistics (CSV)','下载统计表 (CSV)')+icon('arrow',17);
    $('export-stats').onclick=()=>{
      const values=[['Review','Split','Family ID',...columns.map(c=>c[1])],...list.map(r=>[release,split,r.id,...columns.map(([k])=>r[k])])];
      const csv=values.map(line=>line.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
      const blob=new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'});
      const a=link(URL.createObjectURL(blob),'');a.download='VisualCueBench-'+release+'-'+split+'.csv';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
  }
  async function init(){
    let last;
    for(let attempt=0;attempt<3;attempt++){
      try{
        const response=await fetch('data/featured.json?v=rv3');
        if(!response.ok)throw Error('HTTP '+response.status);
        data=await response.json();break;
      }catch(err){last=err;if(attempt!==2)await new Promise(resolve=>setTimeout(resolve,(attempt+1)*550));}
    }
    if(!data)throw last;
    if(data.review!==release)throw Error('Incorrect homepage review');
    headline();buildWall();compare();gallery();coverage();
    if(['#overview','#dataset','#statistics'].includes(location.hash))document.querySelector(location.hash).scrollIntoView();
  }
  init().catch(e=>{
    console.error(e);
    $('data-error').hidden=false;
    $('data-error').append(t('Could not load samples. ','示例加载失败。'),link(location.href,t('Retry','重试'),'text-link'));
  });
})();
