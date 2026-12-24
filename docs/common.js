(() => {
  'use strict';
  const root=document.documentElement;
  const storage=(key,v)=>{
    try {
      const k='visualcuebench.'+key;
      if (v===undefined) return localStorage.getItem(k);
      localStorage.setItem(k,v);
    } catch {}
  };
  const zh=storage('language')==='zh';
  const t=(en,cn)=>zh?cn:en;
  root.lang=t('en','zh-CN');
  const glyphs={
    moon:'<path d="M20.5 14a9 9 0 0 1-10.6-10.6A9 9 0 1 0 20.5 14Z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    close:'<path d="m5 5 14 14M5 19 19 5"/>',
    arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
    up:'<path d="M12 20V4m-7 7 7-7 7 7"/>',
    open:'<path d="M5 19 19 5M6 5h13v13"/>',
    next:'<path d="m9 6 6 6-6 6"/>',
    prev:'<path d="m15 6-6 6 6 6"/>',
    play:'<path d="m7 4 13 8-13 8Z"/>',
    pause:'<path d="M8.5 5v14m7-14v14"/>',
    replay:'<path d="M3 5v6h6m-6 0a9 9 0 1 1 3 7"/>',
    overview:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m10 9 5 3-5 3Z"/>',
    gallery:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    compass:'<circle cx="12" cy="12" r="9.5"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
    link:'<path d="m9 15 6-6m-8.5 2.5-2 2a4.25 4.25 0 0 0 6 6l3-3M17.5 12.5l2-2a4.25 4.25 0 0 0-6-6l-3 3"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    data:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
    chart:'<path d="M3 3v18h18M8 17v-6m5 6V5m5 12V8"/>',
    world:'<path d="m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/>',
    stack:'<path d="m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
    camera:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-3v10l-6-3"/>',
    lens:'<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/><circle cx="12" cy="12" r="4"/>',
    book:'<path d="M2 4q6-2 10 1 4-3 10-1v16q-6-2-10 1-4-3-10-1Zm10 1v16"/>',
    github:'<path fill="currentColor" stroke="none" d="M12 .9A11.1 11.1 0 0 0 8.5 22.53c.56.1.76-.24.76-.54v-2.07c-3.1.68-3.75-1.31-3.75-1.31-.5-1.29-1.24-1.63-1.24-1.63-1.02-.69.08-.68.08-.68 1.12.07 1.71 1.14 1.71 1.14.99 1.7 2.6 1.21 3.23.92.1-.72.39-1.21.71-1.49-2.48-.28-5.08-1.23-5.08-5.49 0-1.22.43-2.21 1.14-2.99-.12-.28-.5-1.41.11-2.95 0 0 .94-.3 3.06 1.14a10.7 10.7 0 0 1 5.56 0c2.12-1.44 3.06-1.14 3.06-1.14.61 1.54.23 2.67.11 2.95.71.78 1.14 1.77 1.14 2.99 0 4.27-2.61 5.2-5.09 5.48.4.35.75 1.03.75 2.08V22c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z"/>'
  };
  const icon=(key,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none">'+glyphs[key]+'</svg>';
  window.VCB={zh,t,icon};
  const nav=document.getElementById('site-nav');
  const explorer=document.body.classList.contains('explorer');
  const links=[['home','Home','首页'],['overview','Overview','概览'],['dataset','Dataset','数据集'],['statistics','Statistics','统计'],['explorer','Explorer','视频库']];
  const path=k=>k==='explorer'?'./explore.html':(explorer?'./':'')+'#'+k;
  nav.innerHTML=`
    <a class="brand" href="${path('home')}" aria-label="VisualCueBench ${t('home','首页')}"><img width="36" height="36" src="cue.svg?v=rv3" alt=""><span>VisualCueBench</span></a>
    <nav id="site-links" aria-label="${t('Main','主导航')}">${links.map(([k,en,cn])=>`<a data-section="${k}" href="${path(k)}">${t(en,cn)}</a>`).join('')}</nav>
    <div class="nav-icons">
      <button id="lang" title="${t('切换到中文','Switch to English')}">${t('中','EN')}</button>
      <button id="theme"></button>
      <button id="nav-toggle" aria-expanded="false" aria-label="${t('Menu','菜单')}" aria-controls="site-links">${icon('menu')}</button>
    </div>`;
  const list=nav.querySelector('nav'), toggle=nav.querySelector('#nav-toggle'), theme=nav.querySelector('#theme');
  function palette(dark) {
    root.dataset.theme=dark?'dark':'light';
    theme.innerHTML=icon(dark?'sun':'moon',18);
    theme.title=dark?t('Switch to light mode','切换浅色模式'):t('Switch to dark mode','切换深色模式');
    theme.setAttribute('aria-label',theme.title);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#16151d':'#ffffff');
  }
  const preferred=matchMedia('(prefers-color-scheme: dark)');
  palette(storage('theme')?storage('theme')==='dark':preferred.matches);
  preferred.addEventListener('change',e=>{if(!storage('theme'))palette(e.matches);});
  theme.onclick=()=>{palette(root.dataset.theme!=='dark');storage('theme',root.dataset.theme);};
  nav.querySelector('#lang').onclick=()=>{storage('language',zh?'en':'zh');location.reload();};
  function menu(open){
    nav.classList.toggle('opened',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.innerHTML=icon(open?'close':'menu');
  }
  toggle.onclick=()=>menu(!nav.classList.contains('opened'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && nav.classList.contains('opened')){menu(false);toggle.focus();}});
  document.addEventListener('click',e=>{if(nav.classList.contains('opened')&&(!e.composedPath().includes(nav)||e.target.closest('a')))menu(false);});
  nav.addEventListener('focusout',e=>{if(e.relatedTarget&&!nav.contains(e.relatedTarget))menu(false);});
  function current() {
    let active=explorer?'explorer':'home';
    if(!explorer) for (const [k] of links) {
      const section=document.getElementById(k);
      if(section && section.getBoundingClientRect().top<=window.innerHeight*.31)active=k;
    }
    for(const a of list.children) {
      if(a.dataset.section===active)a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
  }
  current();
  if(!explorer) window.addEventListener('scroll',current,{passive:true});
})();
