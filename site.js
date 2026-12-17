/* szmaj.be : menu, calendrier, résultats, sites clients, bon, formulaire */
(function(){
  var $=function(s,c){return (c||document).querySelector(s)},$$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
  var M=window.Motion||null,calme=matchMedia('(prefers-reduced-motion: reduce)').matches,fin=matchMedia('(hover:hover) and (pointer:fine)').matches;
  var VIF=!!M&&!calme,SORTIE=[.16,1,.3,1],NS='http://www.w3.org/2000/svg';
  var borne=function(v,a,b){return Math.max(a,Math.min(b,v))};
  var eur=function(n){return String(n).replace(/(\d)(?=(\d{3})+$)/g,'$1 ')+' €'};
  if(VIF)document.documentElement.classList.add('vif');
  var vu=function(el,cb,marge){
    if(!el)return;
    var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){o.disconnect();cb()}})},{rootMargin:marge||'0px 0px -18% 0px'});
    o.observe(el);
  };

  /* ---------- En-tête et menus ---------- */
  var tete=$('#tete'),burger=$('.burger'),barre=$('.barre'),avant=scrollY;
  if(burger)burger.addEventListener('click',function(){
    var o=tete.classList.toggle('ouvert');
    burger.setAttribute('aria-expanded',o);burger.textContent=o?'Fermer':'Menu';
  });
  var auDefil=function(){
    var y=scrollY;
    if(Math.abs(y-avant)>6){tete.classList.toggle('rentree',y>avant&&y>420&&!tete.classList.contains('ouvert'));avant=y}
    if(barre)barre.classList.toggle('cachee',y<innerHeight*.7||!!document.getElementById('rdv-form'));
  };
  addEventListener('scroll',auDefil,{passive:true});auDefil();
  var dd=$('.dd');
  if(dd){
    var b=$('button',dd),fermer=function(){dd.classList.remove('ouvert');b.setAttribute('aria-expanded','false')};
    b.addEventListener('click',function(e){e.stopPropagation();b.setAttribute('aria-expanded',dd.classList.toggle('ouvert'))});
    document.addEventListener('click',function(e){if(!dd.contains(e.target))fermer()});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'){fermer();b.blur()}});
  }

  /* ---------- Le stylo ---------- */
  // trois ronds tracés à la main, dans une boîte de 100 sur 100
  var RONDS=[
    'M60 4 C88 4 99 26 96 51 C93 80 70 98 45 96 C18 93 3 72 6 45 C9 18 32 4 66 10',
    'M44 6 C16 9 2 31 5 55 C9 82 33 98 58 95 C85 92 99 70 95 43 C91 18 66 2 37 11',
    'M57 5 C85 8 98 30 95 54 C92 81 68 97 43 95 C17 93 3 70 7 44 C11 20 30 3 68 11'
  ];
  var place=function(d,x,y,l,h){var k=0;return d.replace(/-?\d+(\.\d+)?/g,function(v){return (k++%2?y+v*h/100:x+v*l/100).toFixed(1)})};
  var trace=function(svg,d,classe){var p=document.createElementNS(NS,'path');p.setAttribute('d',d);if(classe)p.setAttribute('class',classe);svg.appendChild(p);return p};
  var dessine=function(p,t){var L=p._l||(p._l=p.getTotalLength());p.style.strokeDasharray=L+1;p.style.strokeDashoffset=(L+1)*(1-t);return L};
  // tracé posé en pixels réels sur un élément, l'encre avance de 0 à 1
  var encreSur=function(svg,d,vw,vh){
    var l=svg.clientWidth||svg.getBoundingClientRect().width,h=svg.clientHeight||svg.getBoundingClientRect().height,p=$('path',svg)||trace(svg,'');
    svg.removeAttribute('viewBox');p.setAttribute('d',place(d,0,0,l*100/vw,h*100/vh));p._l=0;return p;
  };
  var anime=function(p,duree,retard,ease){dessine(p,0);return M.animate(0,1,{duration:duree,delay:retard||0,ease:ease||[.5,.1,.2,1],onUpdate:function(t){dessine(p,t)},onComplete:function(){p.style.strokeDasharray=''}})};
  var entoure=function(hote,duree,retard){
    var s=document.createElementNS(NS,'svg');s.setAttribute('aria-hidden','true');hote.appendChild(s);
    var p=encreSur(s,RONDS[0],100,100);
    if(VIF)anime(p,duree||.7,retard);
    return s;
  };
  var trait=$('.trait-stylo svg');
  if(trait){
    var dT=$('path',trait).getAttribute('d'),pT;
    if(VIF)$('path',trait).style.opacity=0;
    (document.fonts?document.fonts.ready:Promise.resolve()).then(function(){pT=encreSur(trait,dT,220,18);pT.style.opacity='';if(VIF)anime(pT,.8,.25)});
    addEventListener('resize',function(){if(pT){encreSur(trait,dT,220,18);pT.style.strokeDasharray=''}});
  }

  /* ---------- Calendrier ---------- */
  var feuille=$('#feuille');
  if(feuille){
    var JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
    var MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
    var FERIES={'0-1':1,'4-1':1,'6-21':1,'7-15':1,'10-1':1,'10-11':1,'11-25':1};
    var pendu=$('.pendu'),invite=$('#invite'),formules=$('.formules'),boutons=$$('button',formules);
    var rythme='mois',rang=0,choisi=null,jeton=0,stylo=null,ronds=[],base=new Date();base=new Date(base.getFullYear(),base.getMonth()+1,1);
    var moisDe=function(r){return new Date(base.getFullYear(),base.getMonth()+r,1)};
    var missions=function(d0,f){
      var ma=[],je=[],j=[],n=new Date(d0.getFullYear(),d0.getMonth()+1,0).getDate();
      for(var d=1;d<=n;d++){if(FERIES[d0.getMonth()+'-'+d])continue;var s=new Date(d0.getFullYear(),d0.getMonth(),d).getDay();if(s===2)ma.push(d);if(s===4)je.push(d)}
      if(f==='mois')j=[[ma[1],'site'],[je[3]||je[2],'loin']];
      if(f==='sem1')j=ma.map(function(d,i){return [d,i%2?'loin':'site']});
      if(f==='sem2')j=ma.map(function(d){return [d,'site']}).concat(je.map(function(d){return [d,'loin']}));
      return j.sort(function(a,b){return a[0]-b[0]});
    };
    var cle=function(d0,j){return d0.getFullYear()+'-'+('0'+(d0.getMonth()+1)).slice(-2)+'-'+('0'+j).slice(-2)};
    var contenu=function(){
      var d0=moisDe(rang),n=new Date(d0.getFullYear(),d0.getMonth()+1,0).getDate(),dec=(d0.getDay()+6)%7,h='';
      ['L','M','M','J','V','S','D'].forEach(function(x){h+='<span class="j" aria-hidden="true">'+x+'</span>'});
      for(var i=0;i<dec;i++)h+='<span></span>';
      for(var j=1;j<=n;j++){
        var we=(dec+j-1)%7>4,off=we||FERIES[d0.getMonth()+'-'+j],k=cle(d0,j);
        h+=off?'<span class="case we">'+j+'</span>':'<button type="button" class="case" data-j="'+k+'" aria-pressed="'+(choisi===k)+'" aria-label="'+JOURS[new Date(d0.getFullYear(),d0.getMonth(),j).getDay()]+' '+j+' '+MOIS[d0.getMonth()]+'"><span>'+j+'</span></button>';
      }
      feuille.innerHTML='<div class="feuille-tete"><span class="mois">'+MOIS[d0.getMonth()]+' '+d0.getFullYear()+'</span><span class="compte"></span></div><div class="grille">'+h+'</div>'+
        '<svg class="encre" aria-hidden="true"></svg><button type="button" class="coin" aria-label="Tourner la page : '+MOIS[moisDe(rang+1).getMonth()]+'"></button>';
    };
    var boite=function(j){
      var c=$$('.case',feuille)[j-1],l=c.offsetWidth,h=c.offsetHeight;
      return {x:c.offsetLeft+l*.06,y:c.offsetTop+h*.05,l:l*.88,h:h*.9};
    };
    var poseStylo=function(x,y,a,haut){stylo.setAttribute('transform','translate('+x.toFixed(1)+' '+(y-(haut||0)).toFixed(1)+') rotate('+a.toFixed(1)+')');stylo._x=x;stylo._y=y;stylo._a=a};
    var creeStylo=function(){
      var s=document.createElementNS(NS,'svg');s.setAttribute('class','stylo');s.setAttribute('aria-hidden','true');
      s.innerHTML='<g><path d="M0 0 L17 -5.5 L26 -5 L26 5 L17 5.5 Z" fill="#C9A96E"/><path d="M2 0 H15" stroke="#7A5C26" stroke-width="1"/><circle cx="16" cy="0" r="1.5" fill="#7A5C26"/><path d="M26 -5.5 L48 -8 V8 L26 5.5 Z" fill="#0B2B23"/><rect x="48" y="-8.6" width="4" height="17.2" rx="1" fill="#C9A96E"/><path d="M52 -8.6 H128 Q139 -8 139 0 Q139 8 128 8.6 H52 Z" fill="#17493C"/><path d="M54 -5.4 H128" stroke="#3B7563" stroke-width="2.2" stroke-linecap="round"/><rect x="86" y="-8.8" width="3" height="17.6" fill="#C9A96E"/><path d="M90 -10.4 H126 Q129 -10.4 129 -8 V-6.4 H90 Z" fill="#C9A96E"/></g>';
      pendu.appendChild(s);stylo=s.firstChild;
      poseStylo(feuille.offsetWidth+30,-70,-40);
    };
    // amène la plume sur chaque tracé puis l'encre suit la plume
    var ecrire=function(traits,apres){
      var moi=++jeton,i=0,n=traits.length,d=borne(2.3/n,.26,.62);
      traits.forEach(function(p){dessine(p,0)});
      var suivant=function(){
        if(moi!==jeton)return;
        if(i===n){
          apres&&apres();
          var x0=stylo._x,y0=stylo._y,a0=stylo._a,x1=feuille.offsetWidth*.34,y1=feuille.offsetHeight+31;
          M.animate(0,1,{duration:.75,delay:.15,ease:SORTIE,onUpdate:function(t){if(moi===jeton)poseStylo(x0+(x1-x0)*t,y0+(y1-y0)*t,a0+(-4-a0)*t,Math.sin(t*Math.PI)*26)}});
          return;
        }
        var p=traits[i++],L=dessine(p,0),o=p.getPointAtLength(0),x0=stylo._x,y0=stylo._y,a0=stylo._a;
        M.animate(0,1,{duration:i===1?.6:d*.62,ease:[.4,0,.2,1],
          onUpdate:function(t){if(moi===jeton)poseStylo(x0+(o.x-x0)*t,y0+(o.y-y0)*t,a0+(-48-a0)*t,Math.sin(t*Math.PI)*16)},
          onComplete:function(){
            if(moi!==jeton)return;
            M.animate(0,1,{duration:d,ease:[.45,.1,.35,1],
              onUpdate:function(t){if(moi!==jeton)return;dessine(p,t);var q=p.getPointAtLength(L*t);poseStylo(q.x,q.y,-48+Math.sin(t*6.3)*5)},
              onComplete:suivant});
          }});
      };
      suivant();
    };
    var encre=function(anime){
      var svg=$('.encre',feuille),d0=moisDe(rang),js=missions(d0,rythme);
      svg.innerHTML='';$$('.mot',feuille).forEach(function(m){m.remove()});
      ronds=js.map(function(j,i){var b=boite(j[0]);return trace(svg,place(RONDS[(j[0]+i)%3],b.x,b.y,b.l,b.h),j[1])});
      $('.compte',feuille).textContent=js.length+' jours dans votre équipe';
      var b=boite(js[js.length-1][0]),mot=document.createElement('span');
      mot.className='mot';mot.textContent='bilan du mois';
      mot.style.left=borne(b.x+b.l/2,56,feuille.clientWidth-56)+'px';mot.style.top=(b.y+b.h+1)+'px';
      feuille.appendChild(mot);
      if(anime&&VIF){
        mot.style.opacity=0;
        ecrire(ronds,function(){M.animate(mot,{opacity:[0,1],clipPath:['inset(-20% 100% -20% 0)','inset(-20% 0% -20% 0)']},{duration:.5})});
      }else{jeton++;ronds.forEach(function(p){p.style.strokeDasharray=''})}
    };
    var balance=function(de){if(VIF)M.animate(pendu,{rotate:[de,0]},{type:'spring',stiffness:70,damping:5,mass:1})};
    var dit=function(){
      if(!choisi){
        invite.innerHTML='<span>Touchez un jour pour demander un rendez-vous.</span>'+(rang?'<button type="button" class="lien" data-retour>Revenir à '+MOIS[base.getMonth()]+'</button>':'');
      }else{
        var p=choisi.split('-'),d=new Date(+p[0],p[1]-1,+p[2]);
        invite.innerHTML='<a class="btn btn-or" href="/contact?jour='+choisi+'#rdv">Demander le '+JOURS[d.getDay()]+' '+d.getDate()+' '+MOIS[d.getMonth()]+'</a>';
        if(VIF)M.animate(invite.firstChild,{scale:[.92,1],opacity:[0,1]},{type:'spring',visualDuration:.3,bounce:.25});
      }
    };
    var tourner=function(sens,depart){
      if(sens>0&&rang>=6)return;
      if(VIF&&sens>0){
        var c=feuille.cloneNode(true);c.removeAttribute('id');c.classList.add('chute');c.setAttribute('aria-hidden','true');c.inert=true;pendu.insertBefore(c,feuille.nextSibling);
        var y=depart||0,cote=rang%2?-1:1;
        c.style.transformOrigin=cote>0?'8% 0%':'92% 0%';
        M.animate(c,{y:[y,y+26,y+820],x:[0,cote*-10,cote*-120],rotate:[0,cote*9,cote*38],opacity:[1,1,0]},{duration:1.05,times:[0,.28,1],ease:['easeOut','easeIn']}).then(function(){c.remove()});
        balance(2.6*cote);
      }
      rang+=sens;contenu();encre(true);dit();
    };
    contenu();
    if(VIF)creeStylo();
    encre(false);
    if(VIF){
      ronds.forEach(function(p){dessine(p,0)});$('.mot',feuille).style.opacity=0;
      balance(-5);
      setTimeout(function(){if(!jetonLance)encre(true)},650);
    }
    var jetonLance=false;
    // curseur des rythmes
    if(VIF){
      var cur=document.createElement('span');cur.className='curseur';cur.setAttribute('aria-hidden','true');formules.insertBefore(cur,formules.firstChild);
      var caler=function(anime){var a=$('[aria-pressed="true"]',formules);var v={x:a.offsetLeft,width:a.offsetWidth};if(anime)M.animate(cur,{x:v.x,width:v.width},{type:'spring',visualDuration:.32,bounce:.18});else{cur.style.width=v.width+'px';cur.style.transform='translateX('+v.x+'px)'}};
      caler();if(document.fonts)document.fonts.ready.then(function(){caler()});
    }
    boutons.forEach(function(x){x.addEventListener('click',function(){
      jetonLance=true;boutons.forEach(function(y){y.setAttribute('aria-pressed',y===x)});rythme=x.dataset.f;if(VIF)caler(true);encre(true);
    })});
    feuille.addEventListener('click',function(e){
      var j=e.target.closest('button.case');
      if(j){choisi=choisi===j.dataset.j?null:j.dataset.j;$$('button.case',feuille).forEach(function(c){c.setAttribute('aria-pressed',c.dataset.j===choisi)});dit();return}
      if(e.target.closest('.coin')){if(feuille._tire){feuille._tire=false;return}jetonLance=true;var clavier=document.activeElement===e.target;tourner(1);if(clavier)$('.coin',feuille).focus()}
    });
    invite.addEventListener('click',function(e){
      if(e.target.closest('[data-retour]')){rang=1;tourner(-1);return}
      if(e.target.closest('a'))feuille.style.viewTransitionName='papier';
    });
    // on peut aussi tirer la page vers le bas pour l'arracher
    if(VIF){
      var tire=null;
      feuille.addEventListener('pointerdown',function(e){
        if(e.button||rang>=6)return;
        var coin=e.target.closest('.coin');
        if(!coin&&(e.pointerType!=='mouse'||!e.target.closest('.feuille-tete')))return;
        tire={x:e.clientX,y:e.clientY,d:0};
      });
      addEventListener('pointermove',function(e){
        if(!tire)return;
        tire.d=Math.max(0,e.clientY-tire.y);
        feuille.style.transform='translateY('+(tire.d*.32).toFixed(1)+'px) rotate('+(borne(e.clientX-tire.x,-160,160)*.02).toFixed(2)+'deg)';
      });
      var lache=function(){
        if(!tire)return;
        var d=tire.d;tire=null;
        feuille.style.transform='';
        if(d>70){feuille._tire=true;setTimeout(function(){feuille._tire=false},60);jetonLance=true;tourner(1,d*.32)}
        else if(d>4){feuille._tire=true;setTimeout(function(){feuille._tire=false},60);M.animate(feuille,{y:[d*.32,0]},{type:'spring',visualDuration:.35,bounce:.35}).then(function(){feuille.style.transform=''})}
      };
      addEventListener('pointerup',lache);addEventListener('pointercancel',lache);
    }
    var larg=feuille.offsetWidth,attente;
    addEventListener('resize',function(){if(feuille.offsetWidth===larg)return;larg=feuille.offsetWidth;clearTimeout(attente);attente=setTimeout(function(){encre(false);if(VIF){poseStylo(feuille.offsetWidth*.34,feuille.offsetHeight+31,-4);caler()}},120)});
    if(document.fonts)document.fonts.ready.then(function(){if(!VIF)encre(false)});
  }

  /* ---------- Résultats : Optimum remonte dans Google ---------- */
  var scene=$('#resultats');
  if(scene){
    var cl=$('#classement'),cou=$('.couloir',cl),pos=$('#pos'),tps=$('#temps'),H=64,rangs=[],moi,entourer=null;
    for(var r=1;r<30;r++){
      var e=document.createElement('div');e.className='rang';
      e.innerHTML='<b></b><span><i style="width:'+(46+(r*37)%42)+'%"></i><i style="width:'+(30+(r*23)%48)+'%"></i></span>';
      cou.appendChild(e);rangs.push({el:e,n:$('b',e),v:0});
    }
    [10,20].forEach(function(k){var c=document.createElement('div');c.className='coupure';c.dataset.k=k;c.innerHTML='<span>page '+k/10+'</span><span>page '+(k/10+1)+'</span>';cou.appendChild(c)});
    moi=document.createElement('div');moi.className='rang moi';moi.innerHTML='<div><span style="display:block"><strong>Immobilière Optimum</strong><small>optimum.be</small></span></div>';cou.appendChild(moi);
    var haut=0,mesure=function(){haut=cl.clientHeight;H=haut<420?54:haut<600?60:70;cl.style.setProperty('--r',H+'px');$$('.coupure',cou).forEach(function(c){c.style.top=c.dataset.k*H+'px'})};
    var lisse=function(t){return t*t*(3-2*t)};
    var monter=function(t){
      var p=29-18.3*t,i,k,y,g,a;
      for(i=0;i<29;i++){
        k=i+1;g=lisse(borne(k-p+1,0,1));y=(k-1+g)*H;a=rangs[i];
        a.el.style.transform='translateY('+y.toFixed(1)+'px)';
        var v=g>.5?k+1:k;if(v!==a.v){a.v=v;a.n.textContent=v}
      }
      moi.style.transform='translateY('+((p-1)*H).toFixed(1)+'px)';
      cou.style.transform='translateY('+(haut*.5-(p-.5)*H).toFixed(1)+'px)';
      pos.textContent=t>=.999?'10,7':t<=.001?'29':String(Math.round(p));
      tps.style.transform='scaleX('+t.toFixed(3)+')';
      if(VIF&&t>=.985&&!entourer)entourer=entoure(pos.parentNode,.8);
      if(t<.9&&entourer){entourer.remove();entourer=null}
    };
    var etat=1,avance=function(){
      var q=scene.getBoundingClientRect(),l=q.height-innerHeight;
      var t=borne((-q.top-l*.08)/(l*.74),0,1);
      etat=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;monter(etat);
    };
    mesure();
    if(VIF){avance();addEventListener('scroll',avance,{passive:true});addEventListener('resize',function(){mesure();avance()})}
    else{monter(1);entoure(pos.parentNode);addEventListener('resize',function(){mesure();monter(1)})}
  }

  /* ---------- 290 puis 2 100 apparitions par jour ---------- */
  var semis=$('#semis');
  if(semis){
    var cx=semis.getContext('2d'),pts=[],larS=0,hauS=0,debut=0,sx=-999,sy=-999,tourne=false,visible=false;
    var caleS=function(){
      var d=Math.min(devicePixelRatio||1,2);larS=semis.clientWidth;hauS=semis.clientHeight;semis.width=larS*d;semis.height=hauS*d;cx.setTransform(d,0,0,d,0,0);
      var col=larS<480?15:30,pas=larS/col,n=0;pts=[];
      for(var i=0;i<210;i++){
        var c=Math.floor(i/(210/col)),l=i%(210/col),px=(c+.5)*pas,py=(l+.5)*pas;
        pts.push({x:px,y:py,r:pas*.27,a:i<29,t:i<29?0:.5+(i-29)/181*1.5+((i*7919)%13)/60,e:0});
      }
    };
    var peint=function(now){
      var s=debut?(now-debut)/1000:0,bouge=s<3;cx.clearRect(0,0,larS,hauS);
      for(var i=0;i<210;i++){
        var p=pts[i],f=p.a?1:calme?1:borne((s-p.t)/.4,0,1);f=1-Math.pow(1-f,3);
        var dx=p.x-sx,dy=p.y-sy,dd2=Math.sqrt(dx*dx+dy*dy),but=borne(1-dd2/90,0,1);p.e+=(but-p.e)*.16;if(Math.abs(but-p.e)>.01)bouge=true;
        var ec=p.e*9,ux=dd2>1&&dd2<900?dx/dd2*ec:0,uy=dd2>1&&dd2<900?dy/dd2*ec:0;
        cx.beginPath();cx.arc(p.x+ux,p.y+uy,p.r*(1+p.e*.35),0,6.2832);cx.fillStyle='rgba(244,238,227,.13)';cx.fill();
        if(f>0){cx.beginPath();cx.arc(p.x+ux,p.y+uy,p.r*f*(1+p.e*.35),0,6.2832);cx.fillStyle=p.a?'#F4EEE3':'#C9A96E';cx.fill()}
      }
      if(bouge&&visible)requestAnimationFrame(peint);else tourne=false;
    };
    var lance=function(){if(!tourne){tourne=true;requestAnimationFrame(peint)}};
    caleS();
    new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible)lance()}).observe(semis);
    vu(semis,function(){debut=performance.now();lance()},'0px 0px -30% 0px');
    addEventListener('resize',function(){if(semis.clientWidth!==larS){caleS();lance()}});
    if(fin&&!calme){semis.addEventListener('pointermove',function(e){var q=semis.getBoundingClientRect();sx=e.clientX-q.left;sy=e.clientY-q.top;lance()});semis.addEventListener('pointerleave',function(){sx=sy=-999;lance()})}
  }
  var ruban=$('.ruban');
  if(ruban&&VIF){ruban.style.clipPath='inset(0 100% 0 0 round 6px)';vu(ruban,function(){M.animate(ruban,{clipPath:['inset(0 100% 0 0 round 6px)','inset(0 0% 0 0 round 6px)']},{duration:1.3,ease:SORTIE})})}

  /* ---------- Fenêtres : la page du client défile ---------- */
  // à la souris on parcourt la page en bougeant le pointeur, au doigt elle suit le défilement
  $$('.fenetre').forEach(function(f){
    if(calme)return;
    var ec=$('.ecran',f),but=0,y=0,tourneF=false,dedans=false;
    var image=function(){return $('img:not([hidden]):not(.sortante)',ec)};
    var pas=function(){
      y+=(but-y)*.09;var im=image();
      if(im)im.style.transform='translateY('+(-y*Math.max(0,im.offsetHeight-ec.clientHeight)).toFixed(1)+'px)';
      if(Math.abs(but-y)>.0005)requestAnimationFrame(pas);else tourneF=false;
    };
    var va=function(v){but=borne(v,0,1);if(!tourneF){tourneF=true;requestAnimationFrame(pas)}};
    f._zero=function(){y=0;but=0};
    var suit=function(){
      if(dedans)return;var q=ec.getBoundingClientRect();
      if(q.bottom<0||q.top>innerHeight)return;
      va(borne((innerHeight*.62-q.top)/(innerHeight*.95),0,1)*.42);
    };
    addEventListener('scroll',suit,{passive:true});
    if(fin){
      ec.addEventListener('pointermove',function(e){dedans=true;var q=ec.getBoundingClientRect();va((e.clientY-q.top-q.height*.12)/(q.height*.76))});
      ec.addEventListener('pointerleave',function(){dedans=false});
    }
  });
  var clients=$('#clients');
  if(clients){
    var fen=$('.fenetre',clients),ims=$$('.ecran img',clients),lis=$$('.noms li',clients),url=$('#url'),actif=0;
    var montre=function(k){
      if(k===actif)return;
      var sort=ims[actif],entre=ims[k],sens=k>actif?1:-1;actif=k;
      lis.forEach(function(l,i){l.classList.toggle('actif',i===k);$('button',l).setAttribute('aria-expanded',i===k)});
      url.textContent=$('button',lis[k]).dataset.url;
      ims.forEach(function(im){if(im!==sort)im.hidden=true;im.classList.remove('sortante');im.style.clipPath='';im.style.zIndex=''});
      entre.hidden=false;entre.style.transform='';fen._zero&&fen._zero();
      if(!VIF){sort.hidden=true;return}
      sort.classList.add('sortante');entre.style.zIndex=2;
      var he=entre.offsetHeight||1,vue=$('.ecran',clients).clientHeight,bas=he-vue;
      M.animate(entre,{clipPath:sens>0?['inset('+vue+'px 0px '+bas+'px 0px)','inset(0px 0px 0px 0px)']:['inset(0px 0px '+he+'px 0px)','inset(0px 0px 0px 0px)']},{duration:sens>0?.6:.75,ease:SORTIE}).then(function(){if(ims[actif]===entre){sort.hidden=true;sort.classList.remove('sortante');entre.style.clipPath='';entre.style.zIndex=''}});
    };
    lis.forEach(function(l,k){$('button',l).addEventListener('click',function(){montre(k)})});
    vu(clients,function(){ims.forEach(function(im){im.loading='eager'})},'400px 0px');
  }

  /* ---------- La boucle du mois se trace en défilant ---------- */
  var boucle=$('#boucle');
  if(boucle&&VIF&&innerWidth>960){
    var fs=$('.fil-large',boucle),dF=$('path',fs).getAttribute('d'),fl=encreSur(fs,dF,1100,300),pt=$('.pointe',boucle);
    addEventListener('resize',function(){encreSur(fs,dF,1100,300);tr()});
    var tr=function(){var q=boucle.getBoundingClientRect(),t=borne((innerHeight*.85-q.top)/(q.height*.5+innerHeight*.22),0,1);dessine(fl,t);pt.style.opacity=t>.985?1:0};
    tr();addEventListener('scroll',tr,{passive:true});
  }

  /* ---------- Le bon ---------- */
  var com=$('#commande');
  if(com){
    var bon=$('#bon'),ul=$('ul',bon),dl=$('dl',bon),vide=$('.vide',bon),cta=$('.btn',bon),anc={fois:0,mois:0};
    var somme=function(anime){
      var c=$$('input:checked',com),t={fois:0,mois:0},des={fois:false,mois:false};
      c.forEach(function(x){var g=x.dataset.mois==='1'?'mois':'fois';t[g]+=+x.dataset.m;if(x.dataset.des==='1')des[g]=true});
      vide.hidden=c.length>0;
      [['fois','Une fois'],['mois','Chaque mois']].forEach(function(g){
        var k=g[0],d=$('[data-g="'+k+'"]',dl);
        if(!t[k]){if(d)d.remove();anc[k]=0;return}
        if(!d){d=document.createElement('div');d.dataset.g=k;d.innerHTML='<dt>'+g[1]+'</dt><dd><small></small> <span></span></dd>';if(k==='fois')dl.insertBefore(d,dl.firstChild);else dl.appendChild(d)}
        $('small',d).textContent=des[k]?'dès':'';
        var s=$('span',d),de=anc[k];anc[k]=t[k];
        if(VIF&&anime)M.animate(de,t[k],{duration:.5,ease:SORTIE,onUpdate:function(v){s.textContent=eur(Math.round(v/10)*10)},onComplete:function(){s.textContent=eur(anc[k])}});else s.textContent=eur(t[k]);
      });
      cta.textContent=c.length>1?'Parler de ces '+c.length+' projets':c.length?'Parler de ce projet':'Prendre rendez-vous';
      cta.href='/contact'+(c.length?'?liste='+c.map(function(x){return x.value}).join(','):'')+'#rdv';
      if(barre){var br=$('a:last-child',barre);br.textContent=c.length?(c.length>1?'Ces '+c.length+' projets':'Ce projet'):'Rendez-vous';br.href=cta.href}
      try{sessionStorage.setItem('bon',c.map(function(x){return x.value}).join(','))}catch(e){}
    };
    var ajoute=function(x,anime){
      var l=document.createElement('li');l.dataset.v=x.value;
      l.innerHTML='<span>'+x.dataset.nom+'</span><span>'+(x.dataset.des==='1'?'dès ':'')+eur(+x.dataset.m)+(x.dataset.mois==='1'?' / mois':'')+'</span>';
      ul.appendChild(l);
      if(VIF&&anime){var h=l.offsetHeight;l.style.overflow='hidden';M.animate(l,{height:[0,h],paddingTop:[0,11],paddingBottom:[0,11],opacity:[0,1]},{duration:.38,ease:SORTIE}).then(function(){l.style.cssText=''})}
    };
    com.addEventListener('change',function(e){
      var x=e.target;if(x.type!=='checkbox')return;
      if(x.checked)ajoute(x,true);
      else{var l=$('li[data-v="'+x.value+'"]',ul);if(l){if(VIF){l.style.overflow='hidden';l.dataset.v='';M.animate(l,{height:0,paddingTop:0,paddingBottom:0,opacity:0},{duration:.26,ease:'easeOut'}).then(function(){l.remove()})}else l.remove()}}
      somme(true);
    });
    try{(sessionStorage.getItem('bon')||'').split(',').forEach(function(v){var x=v&&$('input[value="'+v+'"]',com);if(x){x.checked=true;ajoute(x)}})}catch(e){}
    somme();
    cta.addEventListener('click',function(){if($('input:checked',com))bon.style.viewTransitionName='papier'});
  }

  /* ---------- Quel est votre besoin ---------- */
  var bes=$('#besoin');
  if(bes){
    var rep=$$('.reponses button',bes),lienB=$('.btn-or',bes);
    rep.forEach(function(x){x.addEventListener('click',function(){
      var o=x.getAttribute('aria-pressed')!=='true';
      rep.forEach(function(y){y.setAttribute('aria-pressed','false');var s=$('svg',y);if(s)s.remove()});
      if(o){x.setAttribute('aria-pressed','true');entoure(x,.6)}
      lienB.href='/contact'+(o?'?offre='+x.dataset.offre:'')+'#rdv';
    })});
  }

  /* ---------- Portrait ---------- */
  var ph=$('#photo img');
  if(ph&&VIF){
    var cadreP=$('#photo'),monte=function(){var q=cadreP.getBoundingClientRect();var t=borne((innerHeight-q.top)/(innerHeight*.72),0,1);ph.style.transform='translateY('+((1-t)*13).toFixed(2)+'%)'};
    monte();addEventListener('scroll',monte,{passive:true});
  }

  /* ---------- Pages intérieures ---------- */
  var ech=$('.echelle');
  if(ech&&VIF){
    var rp=$('.repere:not(.avant)',ech),fp=$$('.fleche path',ech);
    var dS=fp.map(function(p){return p.getAttribute('d')}),svgF=$('.fleche',ech);svgF.removeAttribute('viewBox');
    var poseF=function(){fp.forEach(function(p,i){p.setAttribute('d',place(dS[i],0,0,(svgF.clientWidth||svgF.getBoundingClientRect().width)/2,(svgF.clientHeight||svgF.getBoundingClientRect().height)*100/60));p._l=0})};
    poseF();fp.forEach(function(p){dessine(p,0)});addEventListener('resize',function(){poseF();fp.forEach(function(p){p.style.strokeDasharray=''})});
    var dist=ech.clientWidth*.631;rp.style.transform='translateX('+-dist+'px)';rp.style.opacity=0;
    vu(ech,function(){
      M.animate(rp,{x:[-dist,0]},{duration:1.5,ease:[.5,0,.15,1]});M.animate(rp,{opacity:[0,1]},{duration:.3});
      fp.forEach(function(p,i){anime(p,i?.3:1.1,i?1.2:.2,'easeInOut')});
    });
  }
  if(VIF){
    $$('.etapes, .points').forEach(function(g){Array.prototype.forEach.call(g.children,function(x,i){x.style.setProperty('--k',i);vu(x,function(){x.classList.add('vu')},'0px 0px -10% 0px')})});
    $$('.avant-apres .avant').forEach(function(x){x.style.backgroundSize='0 2px';vu(x,function(){M.animate(x,{backgroundSize:['0% 2px','100% 2px']},{duration:.7,delay:.15,ease:[.5,.1,.2,1]})},'0px 0px -28% 0px')});
    var som=$('.sommaire');if(som)vu(som,function(){M.animate(som,{rotate:[-5,0]},{type:'spring',stiffness:70,damping:5})});
  }

  // Formulaire de contact : envoi par Web3Forms, repli sur la messagerie si l'envoi échoue
  var f=document.getElementById('rdv-form');
  if(f){
    var KEY="e28ff930-438e-42e4-a6f5-208c9339e90f"; /* clé publique Web3Forms */
    var TO="francois@szmaj.be";
    var note=document.getElementById('rdv-note');
    var sel=f.querySelector('select[name="Objectif"]');
    var q=new URLSearchParams(location.search).get('offre');
    if(q&&sel){for(var i=0;i<sel.options.length;i++){if(sel.options[i].value===q){sel.selectedIndex=i;break;}}}
    // ce que le visiteur a choisi sur l'accueil arrive déjà écrit dans le message
    var pq=new URLSearchParams(location.search),zone=f.querySelector('textarea'),ecrit=[];
    var jour=/^\d{4}-\d{2}-\d{2}$/.test(pq.get('jour')||'')?new Date(pq.get('jour')+'T12:00'):null;
    if(jour&&!isNaN(jour))ecrit.push('Je vous propose le '+jour.toLocaleDateString('fr-BE',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' pour un premier rendez-vous.');
    var NOMS={audit:['Audit marketing, SEO et IA','audit'],site:['Site internet','site'],seo:['SEO et visibilité IA','seo'],reseaux:['Réseaux sociaux','agence'],logo:['Logo et identité','agence'],pub:['Publicité Google et Meta','agence'],auto:['Automatisations','automatisation'],formation:['Formation IA','formation']};
    var liste=(pq.get('liste')||'').split(',').filter(function(v){return NOMS.hasOwnProperty(v)});
    if(liste.length){
      ecrit.push('Ce qui m’intéresse :\n'+liste.map(function(v){return '- '+NOMS[v][0]}).join('\n'));
      if(sel&&!sel.value)sel.value=NOMS[liste[0]][1];
    }
    if(ecrit.length&&zone&&!zone.value){zone.value=ecrit.join('\n\n')+'\n\n';zone.rows=Math.min(12,4+zone.value.split('\n').length)}
    var SUJET={audit:"un audit SEO et IA",seo:"mon référencement sur Google et dans les IA",site:"la création de mon site internet",automatisation:"l’automatisation de tâches marketing",formation:"une formation à l’IA pour mon équipe",externalise:"un accompagnement comme responsable marketing externalisé",agence:"une prestation d’agence",b2b:"la recherche de clients professionnels",autre:"un projet marketing"};
    var FMT={bureau:"dans nos bureaux",visio:"en visio",tel:"par téléphone"};
    var val=function(d,k){return (d.get(k)||"").toString().trim()};
    var build=function(d){
      var nom=val(d,"Nom"),ent=val(d,"Entreprise"),mail=val(d,"email"),tel=val(d,"Téléphone"),msg=val(d,"Message");
      var obj=SUJET[val(d,"Objectif")]||"un projet marketing",fmt=FMT[val(d,"Format")]||"en visio";
      var b="Bonjour François,\n\n";
      b+="Je suis "+nom+(ent?", de "+ent:"")+". Je vous contacte au sujet de "+obj+".\n\n";
      if(msg)b+=msg+"\n\n";
      b+="Je préfère un premier rendez-vous "+fmt+". ";
      b+=tel?"Vous pouvez me joindre au "+tel+" ou par e-mail à "+mail+".\n\n":"Vous pouvez me répondre à "+mail+".\n\n";
      b+="Bien à vous,\n"+nom+(ent?"\n"+ent:"");
      return b;
    };
    f.addEventListener('submit',function(e){
      e.preventDefault();
      if(!f.reportValidity())return;
      if(f.botcheck&&f.botcheck.value)return;
      var d=new FormData(f),body=build(d);
      var subject="Demande de rendez-vous : "+(val(d,"Entreprise")||val(d,"Nom"));
      var mail=function(){window.location.href="mailto:"+TO+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);note.textContent="Votre messagerie s’ouvre avec le message prêt à partir. Si rien ne s’ouvre, écrivez à "+TO+" ou appelez le 0484 70 59 20.";};
      if(!KEY){mail();return;}
      note.textContent="Envoi en cours.";
      var p={access_key:KEY,subject:subject,from_name:"Site François Szmaj",replyto:val(d,"email"),message:body};
      var ctl=new AbortController();setTimeout(function(){ctl.abort()},10000);
      fetch("https://api.web3forms.com/submit",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(p),signal:ctl.signal})
      .then(function(r){return r.json()}).then(function(j){if(j.success){window.location.href="/merci";}else{mail();}})
      .catch(mail);
    });
  }
})();
