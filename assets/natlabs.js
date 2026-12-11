/* NatLabs shared script: theme toggle (same storage key as the posts) and reading progress. */
(function(){
  var KEY='natlab-theme', root=document.documentElement;
  var saved=null; try{saved=localStorage.getItem(KEY)}catch(e){}
  if(saved) root.setAttribute('data-theme',saved); else if(!root.getAttribute('data-theme')) root.setAttribute('data-theme','dark');
  function label(){var t=root.getAttribute('data-theme');document.querySelectorAll('.nl-tog').forEach(function(b){b.textContent=t==='dark'?'☾':'☀';b.setAttribute('aria-label','Switch to '+(t==='dark'?'light':'dark')+' mode')})}
  document.addEventListener('DOMContentLoaded',function(){
    label();
    document.querySelectorAll('.nl-tog').forEach(function(b){b.addEventListener('click',function(){
      var n=root.getAttribute('data-theme')==='dark'?'light':'dark';root.setAttribute('data-theme',n);try{localStorage.setItem(KEY,n)}catch(e){}label();
    })});
    var bar=document.querySelector('.nl-progress');
    if(bar){var f=function(){var h=document.documentElement;var m=h.scrollHeight-h.clientHeight;bar.style.width=(m>0?h.scrollTop/m*100:0)+'%'};addEventListener('scroll',f,{passive:true});f()}
  });
})();

/* ---------------------------------------------------------------------------
   Illustrated traffic flow for phased diagrams (figures with svg[data-ph]).
   Every traffic line (.tr) becomes a stream of moving packets: packets on a
   red path are dropped at its end, the others arrive. A Play button walks
   through the phases (before -> failure -> after) so the switch-over is visible.
   Works on every post that uses the phase diagrams; no per-post changes needed.
--------------------------------------------------------------------------- */
(function(){
  var NS='http://www.w3.org/2000/svg';
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function isRed(c){c=(c||'').toLowerCase();return /dc2626|ef4444|b91c1c|e11d48|f43f5e|fb7185/.test(c)}
  function pts(el){
    if(el.tagName==='line')return[[+el.getAttribute('x1'),+el.getAttribute('y1')],[+el.getAttribute('x2'),+el.getAttribute('y2')]];
    if(el.tagName==='polyline')return el.getAttribute('points').trim().split(/[\s,]+/).map(Number).reduce(function(a,v,i){if(i%2)a[a.length-1].push(v);else a.push([v]);return a},[]);
    return null}
  function near(a,b){return Math.abs(a[0]-b[0])<12&&Math.abs(a[1]-b[1])<12}
  function chains(g){
    var out=[],segs=[].slice.call(g.querySelectorAll('.tr'));
    segs.forEach(function(el){
      var p=pts(el);
      if(!p){ /* a path: use its own outline as the packet's route */
        var d=el.getAttribute('d');if(!d)return;
        var L=0;try{L=el.getTotalLength()}catch(e){}
        out.push({col:el.getAttribute('stroke')||'',d:d,L:L,red:el.classList.contains('drop')||isRed(el.getAttribute('stroke')||'')});return}
      var col=el.getAttribute('stroke')||'',last=out[out.length-1];
      if(last&&last.col===col&&near(last.p[last.p.length-1],p[0]))last.p=last.p.concat(p.slice(1));
      else out.push({col:col,p:p,red:el.classList.contains('drop')||isRed(col)});
    });return out}
  function len(p){var L=0;for(var i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return L}
  function mk(tag,attrs){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);return e}
  function decorate(g){
    if(g.querySelector('.nl-pk'))return;
    var layer=mk('g',{'class':'nl-pk'});
    chains(g).forEach(function(c,ci){
      var d=c.d||('M'+c.p.map(function(q){return q[0]+' '+q[1]}).join(' L')),L=c.d?c.L:len(c.p);if(L<20)return;
      var dur=Math.max(1.4,Math.min(4.5,L/170)),n=Math.max(2,Math.min(5,Math.round(L/130)));
      var color=c.red?'#ff4d5e':(c.col&&c.col.indexOf('var(')<0?c.col:'#38bdf8');
      for(var i=0;i<n;i++){
        var pk=mk('g',{'class':'nl-pkt'+(c.red?' drop':'')});
        pk.appendChild(mk('circle',{r:9,fill:color,opacity:.28}));
        pk.appendChild(mk('circle',{r:4.6,fill:'#fff',stroke:color,'stroke-width':2.4}));
        var am=mk('animateMotion',{dur:dur+'s',repeatCount:'indefinite',begin:(-(dur/n)*i-ci*.37).toFixed(2)+'s',path:d,calcMode:'linear'});
        pk.appendChild(am);
        if(c.red){pk.appendChild(mk('animate',{attributeName:'opacity',values:'1;1;0',keyTimes:'0;0.82;1',dur:dur+'s',repeatCount:'indefinite',begin:am.getAttribute('begin')}))}
        layer.appendChild(pk);
      }
      if(c.red&&c.p){var e=c.p[c.p.length-1],x=mk('g',{'class':'nl-drop',transform:'translate('+e[0]+' '+e[1]+')'});
        x.appendChild(mk('circle',{r:15,fill:'rgba(255,77,94,.16)',stroke:'#ff4d5e','stroke-width':2}));
        x.appendChild(mk('path',{d:'M-6 -6L6 6M6 -6L-6 6',stroke:'#ff4d5e','stroke-width':3.2,'stroke-linecap':'round'}));
        layer.appendChild(x)}
    });
    var firstText=g.querySelector('text');
    if(firstText) g.insertBefore(layer,firstText); else g.appendChild(layer)}
  
  /* stepper for panel diagrams converted with data-nl-ph="panelHeight" */
  function buildStepper(svg){
    var fig=svg.closest('.fig'),ph=[].slice.call(svg.querySelectorAll('g.ph'));if(ph.length<2||fig.querySelector('.pstep'))return;
    var H=+svg.dataset.nlPh,full=svg.getAttribute('viewBox'),W=svg.viewBox.baseVal.width;
    var bar=document.createElement('div');bar.className='pstep';
    bar.innerHTML=ph.map(function(g,i){return '<button type="button" data-i="'+i+'"'+(g.dataset.bad?' class="bad"':'')+'><span class="n">'+(i+1)+'</span>'+g.dataset.name.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</button>'}).join('')+'<button type="button" class="all" data-i="all">Show all</button>';
    fig.insertBefore(bar,fig.firstChild);
    var btns=[].slice.call(bar.querySelectorAll('button'));
    function show(i){btns.forEach(function(b){b.classList.toggle('on',b.dataset.i===String(i))});
      if(i==='all'){fig.classList.remove('stepping');svg.setAttribute('viewBox',full);ph.forEach(function(g){g.style.display='';g.classList.remove('cur')});return}
      fig.classList.add('stepping');ph.forEach(function(g,j){g.style.display=j===i?'':'none';g.classList.toggle('cur',j===i)});
      svg.setAttribute('viewBox','0 '+(+ph[i].dataset.y)+' '+W+' '+H)}
    bar.addEventListener('click',function(e){var b=e.target.closest('button');if(b&&!b.classList.contains('nl-play'))show(b.dataset.i==='all'?'all':+b.dataset.i)});
    show(0)}

  function init(){
    document.querySelectorAll('.fig svg[data-nl-ph]').forEach(buildStepper);
    document.querySelectorAll('.fig svg[data-ph], .fig svg[data-nl-ph]').forEach(function(svg){
      var fig=svg.closest('.fig'),ph=[].slice.call(svg.querySelectorAll('g.ph'));if(!ph.length)return;
      if(!still)ph.forEach(decorate);
      var bar=fig.querySelector('.pstep');if(!bar||ph.length<2)return;
      var steps=[].slice.call(bar.querySelectorAll('button[data-i]')).filter(function(b){return b.dataset.i!=='all'});
      var play=document.createElement('button');play.type='button';play.className='nl-play';play.innerHTML='<span>▶</span> Play';
      bar.insertBefore(play,bar.firstChild);
      var prog=document.createElement('div');prog.className='nl-phprog';prog.innerHTML='<i></i>';bar.appendChild(prog);
      var timer=null,i=0,HOLD=4200;
      function cur(){var k=steps.findIndex(function(b){return b.classList.contains('on')});return k<0?0:k}
      function go(k){steps[k].click();var bi=prog.firstChild;bi.style.transition='none';bi.style.width=(k/(steps.length))*100+'%';
        void bi.offsetWidth;bi.style.transition='width '+HOLD+'ms linear';bi.style.width=((k+1)/steps.length)*100+'%';
        fig.classList.remove('nl-switch');void fig.offsetWidth;fig.classList.add('nl-switch')}
      function stop(){clearTimeout(timer);timer=null;play.innerHTML='<span>▶</span> Play';fig.classList.remove('nl-playing')}
      function tick(){go(i);timer=setTimeout(function(){i++;if(i>=steps.length){stop();return}tick()},HOLD)}
      function start(){i=cur();if(i>=steps.length-1)i=0;play.innerHTML='<span>❚❚</span> Pause';fig.classList.add('nl-playing');tick()}
      play.addEventListener('click',function(){timer?stop():start()});
      bar.addEventListener('click',function(e){var b=e.target.closest('button');if(b&&b!==play&&e.isTrusted)stop()});
      if(!still&&'IntersectionObserver' in window){var seen=false,io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting&&!seen){seen=true;start();io.disconnect()}})},{threshold:.45});io.observe(fig)}
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(init,0)});else setTimeout(init,0);
})();
/* Scrollbar width, so wide blocks share the text column's centre line exactly. */
(function(){function s(){document.documentElement.style.setProperty('--nl-sbw',(window.innerWidth-document.documentElement.clientWidth)+'px')}
s();window.addEventListener('resize',s);window.addEventListener('load',s)})();

/* Hyphenated names (SD-WAN, PA-VM, Multi-Site) never split across lines; tall dialog screenshots use the reading column. */
(function(){
  if(window.__nlText)return;window.__nlText=1;
  var SEL='h1,h2,h3,h4,p,li,td,th,figcaption,.lede,.cap';
  function nw(root){
    root.querySelectorAll(SEL).forEach(function(el){
      if(el.closest('pre,code,svg,.nl-nw'))return;
      var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null),ns=[],n;
      while(n=w.nextNode()){if(/\S-\S/.test(n.nodeValue)&&!n.parentNode.closest('pre,code,svg,.nl-nw,script,style'))ns.push(n)}
      ns.forEach(function(t){
        var parts=t.nodeValue.split(/(\S*\S-\S\S*)/);if(parts.length<2)return;
        var f=document.createDocumentFragment();
        /* A token longer than this can be wider than a phone screen, so it is left breakable. */
        parts.forEach(function(p,i){if(!p)return;if(i%2&&p.length<=24){var s=document.createElement('span');s.className='nl-nw';s.textContent=p;f.appendChild(s)}else f.appendChild(document.createTextNode(p))});
        t.parentNode.replaceChild(f,t);
      });
    });
  }
  function tall(){
    document.querySelectorAll('.page figure.shot img').forEach(function(im){
      function k(){var fig=im.closest('figure.shot');if(!fig||!im.naturalWidth)return;var t=im.naturalHeight/im.naturalWidth>1&&im.naturalWidth<1500;fig.classList.toggle('nl-tall',t);if(t){im.style.setProperty('width',Math.round(im.naturalWidth/2)+'px','important');im.style.setProperty('max-width','100%','important')}}
      if(im.complete)k();else im.addEventListener('load',k);
    });
  }
  function go(){nw(document);tall();var g=document.querySelector('.nl-grid');if(g&&'MutationObserver' in window)new MutationObserver(function(){nw(g)}).observe(g,{childList:true})}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();

/* Same footer as Home and About on post pages (posts are written without one) */
(function(){
  function add(){
    if(document.querySelector('.nl-foot')||!document.querySelector('.page')) return;
    var f=document.createElement('footer'); f.className='nl-foot';
    f.innerHTML='<div class="nl-wrap"><span>© '+new Date().getFullYear()+' NatLabs · Natay Safo</span><span class="nl-mono"><a href="../index.html">Posts</a> · <a href="../about.html">About</a> · <a href="https://www.linkedin.com/in/nataymenessa">LinkedIn</a> · <a href="mailto:nataymenessa@gmail.com">Email</a></span></div>';
    document.body.appendChild(f);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',add); else add();
})();

/* Logo follows the theme: draw it inline so the stylesheet can colour it */
(function(){
  var SVG='<svg class="nl-logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><path class="h" d="M32 3l25 14.5v29L32 61 7 46.5v-29z" stroke-width="3" stroke-linejoin="round"/><g class="l" stroke-width="2.5" stroke-linecap="round" fill="none"><path d="M24 22L18 42M24 22L32 42M24 22L46 42M40 22L18 42M40 22L32 42M40 22L46 42"/></g><g class="s"><circle cx="24" cy="22" r="4.5"/><circle cx="40" cy="22" r="4.5"/></g><g class="f"><circle cx="18" cy="42" r="4"/><circle cx="32" cy="42" r="4"/><circle cx="46" cy="42" r="4"/></g></svg>';
  function swap(){
    document.querySelectorAll('img[src$="logo.svg"]').forEach(function(img){
      var r=img.getBoundingClientRect(), w=img.getAttribute('width')||r.width||32, h=img.getAttribute('height')||r.height||32;
      var t=document.createElement('span'); t.innerHTML=SVG; var s=t.firstChild;
      s.setAttribute('width',w); s.setAttribute('height',h);
      if(img.getAttribute('style')) s.setAttribute('style',img.getAttribute('style'));
      img.replaceWith(s);
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',swap); else swap();
})();

/* Contents bar: a slim copy pins under the header once the real contents scrolls away */
(function(){
  function init(){
    var toc=document.querySelector('.page nav.toc'); if(!toc||document.querySelector('.nl-tocbar')) return;
    var links=[].slice.call(toc.querySelectorAll('a[href^="#"]')); if(links.length<2) return;
    var bar=document.createElement('nav'); bar.className='nl-tocbar'; bar.setAttribute('aria-label','Sections');
    links.forEach(function(a){var b=document.createElement('a');b.href=a.getAttribute('href');b.textContent=a.textContent;bar.appendChild(b)});
    document.body.appendChild(bar);
    var copies=[].slice.call(bar.children),last=null;
    var show=false;
    function sync(){
      bar.classList.toggle('on',show);
      if(!show){last=null;return}
      var k=-1;links.forEach(function(a,i){if(a.classList.contains('on'))k=i});
      if(k<0){ /* no highlight from the page: work it out from the headings */
        var y=90;links.forEach(function(a,i){var t=document.getElementById(a.getAttribute('href').slice(1));if(t&&t.getBoundingClientRect().top<=y)k=i});
      }
      copies.forEach(function(b,i){b.classList.toggle('on',i===k)});
      var cur=copies[k];
      if(cur&&cur!==last){last=cur;
        var r=cur.getBoundingClientRect(),w=bar.getBoundingClientRect();
        if(r.left<w.left+12||r.right>w.right-12) bar.scrollTo({left:bar.scrollLeft+(r.left-w.left)-72,behavior:'smooth'});
      }
    }
    function seen(){show=toc.getBoundingClientRect().bottom<72;sync()}
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(es){show=es[0].boundingClientRect.bottom<72;sync()},{rootMargin:'-72px 0px 0px 0px',threshold:[0,1]}).observe(toc);
    }
    addEventListener('scroll',seen,{passive:true});
    document.addEventListener('scroll',seen,{passive:true,capture:true});
    addEventListener('resize',seen);
    setInterval(seen,150);seen();
    document.documentElement.style.scrollPaddingTop=(69+bar.offsetHeight+14)+'px';
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* ---------------------------------------------------------------------------
   Diagrams that show a failure: split the stacked panels (Before / During /
   After) into steps with a Play button, and send packets along the traffic
   paths, so the moment traffic switches is visible. Also animates the
   replication diagram. Nothing in the posts changes; this works from the
   drawing itself.
--------------------------------------------------------------------------- */
(function(){
  var TRAFFIC=['#16a34a','#0891b2','#22c55e','#14b8a6','#15803d','#0e7490'];
  var SKIP={defs:1,symbol:1,style:1,title:1,desc:1,marker:1,'clipPath':1,linearGradient:1,radialGradient:1,filter:1,pattern:1,mask:1};
  function panels(svg){
    var out=[];
    [].slice.call(svg.querySelectorAll('text')).forEach(function(t){
      var s=(t.textContent||'').trim();
      if(/^(before|during|after|steady state|normal)\b/i.test(s)&&s.length<60){
        var y=parseFloat(t.getAttribute('y'));
        if(!isNaN(y)&&!out.some(function(p){return Math.abs(p.y-y)<8})) out.push({y:y,name:s});
      }
    });
    return out.sort(function(a,b){return a.y-b.y})}
  function markTraffic(svg,sel){
    var n=0;
    [].slice.call(svg.querySelectorAll('line,path,polyline')).forEach(function(el){
      if(el.closest('defs,symbol,marker'))return;
      var s=(el.getAttribute('stroke')||'').trim();
      if(sel(s,el)){el.classList.add('tr');n++}
    });return n}
  function wrap(svg,ps,H){
    var kids=[].slice.call(svg.childNodes),groups=ps.map(function(p,i){
      var g=document.createElementNS('http://www.w3.org/2000/svg','g');
      g.setAttribute('class','ph');g.dataset.i=i;g.dataset.y=Math.max(0,p.y-24);g.dataset.name=p.name;
      return g});
    groups.forEach(function(g){svg.appendChild(g)});
    kids.forEach(function(k){
      if(k.nodeType!==1||SKIP[k.nodeName.toLowerCase()])return;
      var b;try{b=k.getBBox()}catch(e){return}
      if(!b||(!b.height&&!b.width))return;
      var mid=b.y+b.height/2,k2=0;
      ps.forEach(function(p,i){if(mid>=p.y-24)k2=i});
      groups[k2].appendChild(k);
    });
    var hh=0;
    groups.forEach(function(g,i){
      var b;try{b=g.getBBox()}catch(e){b=null}
      if(b&&b.height){g.dataset.y=Math.max(0,Math.round(b.y-14));hh=Math.max(hh,Math.round(b.height+28))}
      if(/^during|fail|down|loses|lost/i.test(g.dataset.name||'')||g.querySelector('[stroke="#dc2626"],[stroke="#ef4444"]')) g.dataset.bad='1';
    });
    svg.dataset.nlPh=Math.round(Math.min(H,hh||H));
    return groups}
  function go(){
    document.querySelectorAll('.page .fig svg').forEach(function(svg){
      if(svg.hasAttribute('data-ph')||svg.hasAttribute('data-nl-ph')||svg.querySelector('g.ph'))return;
      var vb=svg.viewBox&&svg.viewBox.baseVal; if(!vb||!vb.height)return;
      var ps=panels(svg);
      if(ps.length>=2){
        if(!markTraffic(svg,function(s){return TRAFFIC.indexOf(s.toLowerCase())>-1}))return;
        var H=Math.round(ps[1].y-ps[0].y);
        if(H<120||H>vb.height)return;
        wrap(svg,ps,H);
      } else if(/bum frame|replication/i.test(svg.getAttribute('aria-label')||'')){
        if(!markTraffic(svg,function(s){return /var\(--(pru|car)\)/.test(s)}))return;
        wrap(svg,[{y:0,name:'All'}],vb.height);
      }
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();

/* A label drawn in light ink on top of a white shape (clouds in some diagrams)
   is unreadable in the dark theme: give those labels dark ink instead. */
(function(){
  function lum(c){var m=/rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/.exec(c||'');if(!m)return -1;
    return (0.2126*+m[1]+0.7152*+m[2]+0.0722*+m[3])/255}
  function hit(a,b){return !(a.x+a.width<b.x||b.x+b.width<a.x||a.y+a.height<b.y||b.y+b.height<a.y)}
  function fix(){
    document.querySelectorAll('.page .fig svg, .page figure .fig svg').forEach(function(svg){
      var shapes=[].slice.call(svg.querySelectorAll('path,rect,ellipse,circle,polygon,use')).filter(function(el){
        if(el.closest('defs,symbol,marker'))return false;
        if(el.nodeName.toLowerCase()==='use'){
          var id=(el.getAttribute('href')||el.getAttribute('xlink:href')||'').slice(1),t=id&&document.getElementById(id);
          if(!t)return false;
          var f=t.querySelector('[fill]');
          return !!f&&lum(getComputedStyle(f).fill)>.9;
        }
        return lum(getComputedStyle(el).fill)>.9}).map(function(el){try{return el.getBBox()}catch(e){return null}}).filter(Boolean);
      if(!shapes.length)return;
      [].slice.call(svg.querySelectorAll('text')).forEach(function(t){
        if(t.dataset.nlInk)return;
        if(lum(getComputedStyle(t).fill)<.72)return;
        var b;try{b=t.getBBox()}catch(e){return}
        if(!b.width)return;
        var inside=shapes.some(function(s){return hit(b,s)&&b.width<s.width+8&&b.height<s.height+8});
        if(inside){t.dataset.nlInk='1';t.style.fill='#0f172a';t.style.stroke='#ffffff'}
      });
    });
  }
  function run(){fix();addEventListener('resize',fix)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
  addEventListener('load',fix);
  document.addEventListener('click',function(e){if(e.target.closest('.pstep'))setTimeout(fix,30)},true);
})();

/* Balance the phased diagrams: the note column keeps the same side padding as
   the drawing, and the rule beside it hugs the note instead of running the
   whole panel. Geometry only, read from the drawing itself. */
(function(){
  function nearly(a,b,t){return Math.abs(a-b)<=(t||1)}
  function balance(svg){
    var vb=svg.viewBox&&svg.viewBox.baseVal; if(!vb||!vb.width)return;
    var phs=[].slice.call(svg.querySelectorAll('g.ph')); if(!phs.length)return;
    if(!svg.dataset.nlW0)svg.dataset.nlW0=vb.width;
    var W0=+svg.dataset.nlW0,pad=null,maxX=0;
    var panelRects=[].slice.call(svg.querySelectorAll('rect')).filter(function(r){
      return nearly(+r.getAttribute('x')||0,0,1)&&(+r.getAttribute('width')||0)>W0*.9});
    // spare room on the right, used to open the gutter beside the note rule
    var rawMax=0;
    [].slice.call(svg.querySelectorAll('text,line,path,polyline,circle,ellipse,use,image')).forEach(function(el){
      if(el.closest('defs,symbol,marker'))return;
      var b;try{b=el.getBBox()}catch(e){return}
      if(!b||!b.width||b.width>=W0*.85)return;
      var dx=el.dataset&&el.dataset.nlDx?+el.dataset.nlDx:0;
      if(b.x+b.width-dx>rawMax)rawMax=b.x+b.width-dx;
    });
    var extra=Math.max(0,Math.min(22,Math.floor(W0-rawMax-16)));
    phs.forEach(function(g){
      var div=[].slice.call(g.querySelectorAll('line')).filter(function(l){
        return l.getAttribute('x1')===l.getAttribute('x2')&&+l.getAttribute('x1')>W0*.4})[0];
      var band=null;
      if(div){
        if(!div.dataset.nlY0){div.dataset.nlY0=div.getAttribute('y1')+','+div.getAttribute('y2')}
        var o=div.dataset.nlY0.split(',');
        band={x:+div.getAttribute('x1'),y1:+o[0],y2:+o[1]};
      }
      var notes=band?[].slice.call(g.querySelectorAll('text')).filter(function(t){return +t.getAttribute('x')>band.x}):[];
      if(notes.length&&band){
        notes.forEach(function(t){if(!t.dataset.nlY0)t.dataset.nlY0=t.getAttribute('y')});
        var ys=notes.map(function(t){return +t.dataset.nlY0}),top=Math.min.apply(null,ys),bot=Math.max.apply(null,ys);
        var fs=parseFloat(notes[0].getAttribute('font-size')||14);
        var blockTop=top-fs,blockBot=bot+fs*.3,centre=(band.y1+band.y2)/2;
        var shift=Math.round(centre-(blockTop+blockBot)/2);
        notes.forEach(function(t){t.setAttribute('y',(+t.dataset.nlY0)+shift);
          if(!t.dataset.nlX0)t.dataset.nlX0=t.getAttribute('x');
          t.setAttribute('x',(+t.dataset.nlX0)+extra);t.dataset.nlDx=extra;});
        div.setAttribute('y1',Math.round(blockTop+shift-18));
        div.setAttribute('y2',Math.round(blockBot+shift+18));
        // equal air either side of the rule
        if(!div.dataset.nlX0)div.dataset.nlX0=div.getAttribute('x1');
        var x0=+div.dataset.nlX0,leftMax=0,noteMin=1e9;
        [].slice.call(g.querySelectorAll('text,line,path,polyline,circle,ellipse,use,image')).forEach(function(el){
          if(el===div||el.closest('defs,symbol,marker'))return;
          var b;try{b=el.getBBox()}catch(e){return}
          if(!b||!b.width||b.width>=W0*.85)return;
          if(b.x+b.width<=x0+1&&b.x+b.width>leftMax)leftMax=b.x+b.width;
          if(b.x>=x0-1&&b.x<noteMin)noteMin=b.x;
        });
        if(leftMax&&noteMin<1e9&&noteMin>leftMax){
          var nx=Math.round((leftMax+noteMin)/2);
          div.setAttribute('x1',nx);div.setAttribute('x2',nx);
        }
      }
    });
    // measure the whole drawing, legends and captions outside the phases included
    [].slice.call(svg.querySelectorAll('text,line,path,polyline,circle,ellipse,use,image')).forEach(function(el){
      if(el.closest('defs,symbol,marker'))return;
      var b;try{b=el.getBBox()}catch(e){return}
      if(!b||!b.width||b.width>=W0*.85)return;
      if(el.tagName==='text'&&b.x>=0&&(pad===null||b.x<pad))pad=b.x;
      if(b.x+b.width>maxX)maxX=b.x+b.width;
    });
    if(pad===null||!maxX)return;
    var lp=(pad>=0?pad:14); if(lp<10)lp=10; if(lp>40)lp=40;
    var newW=Math.ceil(maxX+lp);
    if(newW>=W0-6)newW=W0;
    panelRects.forEach(function(r){r.setAttribute('width',newW)});
    svg.dataset.nlW=newW;
    function apply(){
      var p=(svg.getAttribute('viewBox')||'').split(/[\s,]+/).map(Number),w=+svg.dataset.nlW;
      if(p.length===4&&Math.abs(p[2]-w)>1){p[2]=w;svg.setAttribute('viewBox',p.join(' '))}
    }
    apply();
    if(!svg.dataset.nlObs&&window.MutationObserver){svg.dataset.nlObs='1';
      new MutationObserver(apply).observe(svg,{attributes:true,attributeFilter:['viewBox']})}
  }
  // EVPN BUM replication figure: the caption block sat high, leaving a hollow middle band.
  // Drop it into the centre of the free band so the figure reads as one composition.
  function centreNote(svg){
    var vb=svg.viewBox&&svg.viewBox.baseVal; if(!vb||!vb.width)return;
    var W=vb.width,H=vb.height;
    var lab=(svg.getAttribute('aria-label')||'')+' '+(svg.querySelector('title')?svg.querySelector('title').textContent:'');
    if(!/bum frame|replication/i.test(lab))return;
    var texts=[].slice.call(svg.querySelectorAll('text')).filter(function(t){return !t.closest('defs,symbol,marker')});
    var mid=texts.filter(function(t){
      var x=+t.getAttribute('x'),y=+t.getAttribute('y');
      return isFinite(x)&&isFinite(y)&&Math.abs(x-W/2)<W*0.12&&y<H*0.55;
    }).sort(function(a,b){return (+a.getAttribute('y'))-(+b.getAttribute('y'))});
    if(mid.length<2)return;
    var blk=[mid[mid.length-1]];
    for(var i=mid.length-2;i>=0;i--){
      if((+blk[0].getAttribute('y'))-(+mid[i].getAttribute('y'))<=22)blk.unshift(mid[i]);else break;
    }
    if(blk.length<2)return;
    var g=blk[0].parentNode,holder=svg.querySelector('g.nl-note');
    if(!holder){holder=document.createElementNS('http://www.w3.org/2000/svg','g');holder.setAttribute('class','nl-note');
      g.insertBefore(holder,blk[0]);blk.forEach(function(t){holder.appendChild(t)})}
    holder.removeAttribute('transform');
    var bb;try{bb=holder.getBBox()}catch(e){return}
    var low=0;
    [].slice.call(svg.querySelectorAll('text,use,image,rect,circle,ellipse')).forEach(function(el){
      if(el.closest('defs,symbol,marker')||el.closest('g.nl-note'))return;
      var ty=+((el.getAttribute&&el.getAttribute('y'))||NaN);
      if(el.tagName==='text'&&isFinite(ty)&&ty>H*0.85)return;
      var b;try{b=el.getBBox()}catch(e){return}
      if(!b||!b.width||b.width>=W*0.9)return;
      if(b.y+b.height>low)low=b.y+b.height;
    });
    if(!low)return;
    var bandTop=0;
    [].slice.call(svg.querySelectorAll('text')).forEach(function(t){
      if(t.closest('g.nl-note'))return;
      var x=+t.getAttribute('x'),y=+t.getAttribute('y');
      if(isFinite(x)&&Math.abs(x-W/2)<W*0.2&&y<bb.y&&y>bandTop)bandTop=y;
    });
    bandTop+=6;
    var want=(bandTop+low)/2, have=bb.y+bb.height/2, dy=Math.round(want-have);
    if(Math.abs(dy)<6)return;
    holder.setAttribute('transform','translate(0,'+dy+')');
  }
  // the stepper's first pill should start on the same line as the panel title
  function alignStepper(fig){
    var st=fig.querySelector('.pstep'),svg=fig.querySelector('svg');
    if(!st||!svg)return;
    var r,b;try{r=svg.getBoundingClientRect();b=st.getBoundingClientRect()}catch(e){return}
    if(!r.width||!b.width)return;
    var inset=0;                                          // flush with the panel box
    var cur=parseFloat(getComputedStyle(st).paddingLeft)||0;
    var curR=parseFloat(getComputedStyle(st).paddingRight)||0;
    var want=Math.round((r.left+inset)-b.left);
    if(want>=0&&want<80&&Math.abs(want-cur)>1)st.style.setProperty('padding-left',want+'px','important');
    var wantR=Math.round(b.right-(r.right-inset));
    if(wantR>=0&&wantR<80&&Math.abs(wantR-curR)>1)st.style.setProperty('padding-right',wantR+'px','important');
  }
  function tidyLegend(svg){
    var lg=svg.querySelector('g.lg');if(!lg)return;
    var lb;try{lb=lg.getBBox()}catch(e){return}
    if(!lb||!lb.height)return;
    var top=lb.y-8,vb0=svg.viewBox&&svg.viewBox.baseVal;
    // a stray stroke stops at the panel it belongs to, not in the legend band
    if(vb0){
      [].slice.call(svg.querySelectorAll('rect')).forEach(function(r){
        var w=+r.getAttribute('width')||0,y=+r.getAttribute('y')||0,h=+r.getAttribute('height')||0;
        if(w>vb0.width*.9&&y+h<top&&y+h>top-120)top=y+h;
      });
    }
    // the legend starts on the drawing's own left inset
    var ins=null;
    [].slice.call(svg.querySelectorAll('text')).forEach(function(t){
      if(t.closest('g.lg')||t.closest('defs,symbol,marker'))return;
      var x=+t.getAttribute('x');if(isFinite(x)&&x>0&&(ins===null||x<ins))ins=x;
    });
    var outside=vb0?lb.y>top+2:false;
    var target=outside?0:ins;
    if(target!==null&&Math.abs(target-lb.x)>1&&Math.abs(target-lb.x)<=24){
      var dx=Math.round(target-lb.x);
      [].slice.call(lg.children).forEach(function(el){
        if(el.dataset.nlDx2)return;
        if(el.hasAttribute('x')){el.setAttribute('x',(+el.getAttribute('x'))+dx);el.dataset.nlDx2='1'}
        else if(el.hasAttribute('x1')){el.setAttribute('x1',(+el.getAttribute('x1'))+dx);
          el.setAttribute('x2',(+el.getAttribute('x2'))+dx);el.dataset.nlDx2='1'}
      });
    }
    [].slice.call(svg.querySelectorAll('line')).forEach(function(l){
      if(l.closest('g.lg')||l.closest('defs,symbol,marker'))return;
      var y1=+l.getAttribute('y1'),y2=+l.getAttribute('y2');
      if(!isFinite(y1)||!isFinite(y2))return;
      if(Math.max(y1,y2)>top&&Math.min(y1,y2)<top-2){
        if(y2>y1)l.setAttribute('y2',top);else l.setAttribute('y1',top);
      }
    });
  }
  function gutter(fig){
    var svg=fig.querySelector('svg');if(!svg||fig.querySelector('.pstep'))return;
    var vb=svg.viewBox&&svg.viewBox.baseVal;if(!vb||!vb.width)return;
    var bb;try{bb=svg.getBBox()}catch(e){return}
    var r=svg.getBoundingClientRect();if(!r.width)return;
    var k=r.width/vb.width;
    var l=Math.round((bb.x-vb.x)*k),rr=Math.round((vb.x+vb.width-(bb.x+bb.width))*k);
    if(l<20)fig.style.setProperty('padding-left',(20-l)+'px','important');
    if(rr<20)fig.style.setProperty('padding-right',(20-rr)+'px','important');
  }
  function preGutter(){
    document.querySelectorAll('.page pre').forEach(function(p){
      if(p.scrollWidth>p.clientWidth+1)p.style.setProperty('padding-bottom','30px','important');
    });
  }
  function evenShots(){
    var ref=document.querySelector('.page .wrap>pre,.page .fig');
    var rail=ref?ref.getBoundingClientRect().width:0;
    if(!rail)return;
    document.querySelectorAll('.page figure.shot:not(.nl-tall) img').forEach(function(im){
      var nw=im.naturalWidth;if(!nw)return;
      var w=im.getBoundingClientRect().width;
      if(w<rail-4&&nw>=rail)im.style.setProperty('width','100%','important');
    });
  }
  function run(){
    preGutter();
    evenShots();
    document.querySelectorAll('.page .fig svg').forEach(function(s){balance(s);centreNote(s);tidyLegend(s)});
    document.querySelectorAll('.page .fig').forEach(gutter);
    document.querySelectorAll('.page .fig').forEach(alignStepper);
  }
  function start(){run();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(run);addEventListener('load',function(){run();setTimeout(run,400);setTimeout(run,1200)});addEventListener('resize',run)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

/* --- Packet capture browser --------------------------------------------------
   A post that ships a decoded capture gets its frame table replaced by a
   filterable packet list with a decode pane, and every "frame N" in the text
   becomes a link into it. The post's own HTML is never edited: if the data
   file is missing the plain table stays exactly as it was. */
(function(){
  var CAPS={'isis-underlay-for-srv6':{
    data:'pcap-isis-underlay-for-srv6.json',
    title:'c1-eth1-bounce.pcap · C1 Te0/0/0/0 (BE12) · 9 Dec 2026, 23:38 UTC'}};
  var m=location.pathname.match(/\/posts\/([^\/]+)\.html$/);
  var cfg=m&&CAPS[m[1]];
  if(!cfg||!window.fetch)return;
  var es=function(s){return String(s).replace(/[&<>"]/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
  var kind=function(f){
    if(f.proto!=='IS-IS')return 'oth';
    if(/hello/i.test(f.info))return 'iih';
    if(/LSP/.test(f.info))return 'lsp';
    if(/CSNP/.test(f.info))return 'csnp';
    return 'psnp';
  };

  if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',init);}else{init();}
  function init(){

  function captureTable(){
    var t=document.querySelectorAll('.page .wrap table');
    for(var i=0;i<t.length;i++){
      var h=t[i].querySelectorAll('thead th');
      if(h.length===5&&/^No\.?$/.test(h[0].textContent.trim())&&/Info/.test(h[4].textContent))
        return t[i];
    }
    return null;
  }
  var table=captureTable();
  if(!table)return;

  fetch('../assets/'+cfg.data).then(function(r){return r.ok?r.json():null;}).then(function(F){
    if(!F||!F.length)return;
    build(F);
  }).catch(function(){});

  function build(F){
    var host=table.closest('.scroll')||table;
    var isis=F.filter(function(f){return f.proto==='IS-IS';}).length;
    var box=document.createElement('div');
    box.className='nl-pcap';
    var t=cfg.title.split(' · ');
    box.innerHTML='<div class="pbar"><span><span class="nm">'+es(t[0])+'</span>'+
      (t.length>1?'\u00a0· '+t.slice(1).map(function(x){
        return '<span class="tk">'+es(x)+'</span>';}).join('\u00a0· '):'')+
      '</span><span class="cnt">'+F.length+' frames</span></div>'+
      '<div class="ptools"><button data-f="all" class="on">All ('+F.length+')</button>'+
      '<button data-f="isis">IS-IS ('+isis+')</button>'+
      '<button data-f="oth">LACP, ARP, ND ('+(F.length-isis)+')</button>'+
      '</div><div class="plist"><div class="pinner"></div></div><div class="pdec"></div>';
    host.parentNode.replaceChild(box,host);

    var L=box.querySelector('.pinner'),scroller=box.querySelector('.plist'),
        dec=box.querySelector('.pdec'),cur=1,flt='all',ret=null;
    var vis=function(f){return flt==='all'||(flt==='isis'?f.proto==='IS-IS':f.proto!=='IS-IS');};

    function draw(){
      var shown=F.filter(vis);
      var c=box.querySelector('.cnt');
      if(c)c.textContent=shown.length===F.length?F.length+' frames':shown.length+' of '+F.length+' frames';
      L.innerHTML='<div class="pr hd"><span>No.</span><span>Time</span><span>Source</span>'+
        '<span>Protocol</span><span>Info</span></div>'+
        shown.map(function(f){
          return '<div class="pr '+kind(f)+(f.n===cur?' sel':'')+'" data-n="'+f.n+'">'+
            '<span>'+f.n+'</span><span>'+f.ts.toFixed(3)+'</span><span>'+es(f.src)+'</span>'+
            '<span>'+es(f.proto)+'</span><span>'+es(f.info)+(f.tr?' [truncated]':'')+'</span></div>';
        }).join('');
    }
    function show(n){
      cur=n;
      var f=F[n-1];if(!f)return null;
      var old=L.querySelector('.pr.sel');if(old)old.classList.remove('sel');
      var row=L.querySelector('.pr[data-n="'+n+'"]');if(row)row.classList.add('sel');
      var by=f.hex?f.hex.match(/../g):[];
      var rows=f.rows.map(function(r){
        return '<div class="r l'+r.l+'" data-o="'+r.o+'" data-n="'+r.n+'">'+
          new Array(r.l+1).join('   ')+es(r.t)+'</div>';
      }).join('');
      var hx='';
      for(var o=0;o<by.length;o+=16){
        var end=Math.min(o+16,by.length),asc='';
        hx+='<div><span class="o">'+('000'+o.toString(16)).slice(-4)+'</span>';
        for(var b=o;b<end;b++){
          hx+='<b'+(b-o===7?' class="g8"':'')+'>'+by[b]+' '+(b-o===7?' ':'')+'</b>';
          var v=parseInt(by[b],16);
          asc+='<i>'+es((v>=32&&v<127)?String.fromCharCode(v):'.')+'</i>';
        }
        for(var pad=end;pad<o+16;pad++)hx+='   '+(pad-o===7?' ':'');
        hx+='<span class="as"> '+asc+'</span></div>';
      }
      dec.innerHTML='<div class="dbar"><span><b>Frame '+f.n+'</b>\u00a0· '+f.ts.toFixed(3)+' s\u00a0· '+
        es(f.src)+' · '+es(f.proto)+'</span><span>'+f.len+' bytes'+
        (f.tr?' (truncated in the file)':'')+'</span></div><div class="rows">'+rows+'</div>'+
        (by.length?'<details><summary>Show the bytes</summary><div class="hex">'+hx+'</div></details>':'');
      var B=dec.querySelectorAll('.hex b'),A=dec.querySelectorAll('.hex .as i');
      dec.querySelectorAll('.r').forEach(function(r){
        var on=function(v){
          r.classList.toggle('focus',v);
          var o=+r.dataset.o,k=+r.dataset.n;
          for(var b=o;b<o+k&&b<B.length;b++){
            B[b].classList.toggle('focus',v);
            B[b].classList.toggle('fend',v&&b===o+k-1);
            if(A[b])A[b].classList.toggle('focus',v);
          }
        };
        r.onmouseenter=function(){on(true);};
        r.onmouseleave=function(){on(false);};
      });
      return row;
    }
    L.onclick=function(e){
      var r=e.target.closest&&e.target.closest('.pr[data-n]');
      if(r)show(+r.dataset.n);
    };
    box.querySelectorAll('.ptools button').forEach(function(b){
      b.onclick=function(){
        flt=b.dataset.f;
        box.querySelectorAll('.ptools button').forEach(function(x){x.classList.toggle('on',x===b);});
        draw();show(cur);
      };
    });
    draw();show(1);

    /* every "frame N" in the prose jumps to that frame */
    var back=document.createElement('button');
    back.id='nl-frback';back.type='button';back.textContent='↑ Back to the text';
    document.body.appendChild(back);
    back.onclick=function(){
      if(ret!==null)scrollTo({top:ret,behavior:'smooth'});
      back.style.display='none';
    };
    function jump(n){
      if(!F[n-1])return;
      if(!vis(F[n-1])){
        flt='all';
        box.querySelectorAll('.ptools button').forEach(function(x){
          x.classList.toggle('on',x.dataset.f==='all');});
        draw();
      }
      ret=window.scrollY;
      var row=show(n);
      box.scrollIntoView({behavior:'smooth',block:'start'});
      if(row)scroller.scrollTop=row.offsetTop-scroller.clientHeight/3;
      back.style.display='block';
    }
    linkFrames(F.length,jump,box);
  }

  }

  function linkFrames(max,jump,box){
    var skip=/^(CODE|PRE|A|H1|H2|H3|H4|BUTTON|SCRIPT|STYLE)$/;
    var rx=/\bframes?\s+\d{1,3}(?:\s*(?:,|and|to|–|-)\s*\d{1,3})*/g;
    var root=document.querySelector('.page main')||document.querySelector('.page');
    if(!root)return;
    var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),node,todo=[];
    while((node=walker.nextNode())){
      if(box.contains(node))continue;
      var p=node.parentNode;
      if(!p||skip.test(p.nodeName))continue;
      if(rx.test(node.nodeValue)){rx.lastIndex=0;todo.push(node);}
      rx.lastIndex=0;
    }
    todo.forEach(function(t){
      var html=es(t.nodeValue).replace(rx,function(seg){
        return seg.replace(/\d{1,3}/g,function(d){
          return (+d>=1&&+d<=max)?'<a class="nl-fr" data-f="'+d+'">'+d+'</a>':d;
        });
      });
      if(html===es(t.nodeValue))return;
      var span=document.createElement('span');
      span.innerHTML=html;
      t.parentNode.replaceChild(span,t);
    });
    document.querySelectorAll('a.nl-fr').forEach(function(a){
      a.onclick=function(e){e.preventDefault();jump(+a.dataset.f);};
    });
  }
})();

/* ---------------------------------------------------------------------------
   Visitor counting (GoatCounter). No cookies, no personal data, no banner.
   The hit is sent straight to the endpoint, so the site loads no third-party
   script. Runs only on the published site: local copies send nothing.
   --------------------------------------------------------------------------- */
(function(){
  var SITE = 'nataysafo.github.io';
  var ENDPOINT = 'https://natlabs.goatcounter.com/count';
  if (location.hostname !== SITE) return;
  if (window.top !== window.self) return;            /* never count inside a frame */
  try { if (localStorage.getItem('skipgc') === 't') return; } catch (e) {}

  /* Count a page under its canonical path, so /index.html and / are one entry. */
  function canonicalPath(){
    var c = document.querySelector('link[rel="canonical"][href]');
    if (c) {
      var a = document.createElement('a');
      a.href = c.href;
      if (a.hostname === location.hostname) return (a.pathname + a.search) || '/';
    }
    return (location.pathname + location.search) || '/';
  }

  function send(o){
    o = o || {};
    var d = {
      p: o.path || canonicalPath(),
      r: o.referrer !== undefined ? o.referrer : document.referrer,
      t: o.title || document.title,
      e: o.event ? true : false,
      s: screen.width,
      q: location.search,
      rnd: Math.random().toString(36).substr(2, 5)
    };
    var q = [];
    for (var k in d) {
      var v = d[k];
      if (v === '' || v === null || v === undefined || v === false) continue;
      q.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
    }
    var url = ENDPOINT + '?' + q.join('&');
    if (!(navigator.sendBeacon && navigator.sendBeacon(url))) { (new Image()).src = url; }
  }

  function pageview(){
    if (!('visibilityState' in document) || document.visibilityState === 'visible') { send(); return; }
    var f = function(){
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', f);
      send();
    };
    document.addEventListener('visibilitychange', f);
  }

  /* Downloads and outbound links, counted as events so they sit beside the pages. */
  function clicks(e){
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/\.(pcap|pcapng|zip|tgz|tar|cfg|conf|txt|json)$/i.test(href)) {
      send({ path: 'download: ' + href.split('/').pop(), title: 'Download', event: true });
    } else if (/^https?:\/\//.test(href) && a.hostname && a.hostname !== location.hostname) {
      send({ path: 'outbound: ' + a.hostname + a.pathname, title: 'Outbound', event: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function(){ pageview(); });
  } else { pageview(); }
  document.addEventListener('click', clicks, true);
})();
