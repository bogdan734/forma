"""Проверка прототипа в браузере. База и ИИ заменены заглушками."""
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
MOCK='''
const M={},subs=[];const snap=()=>({metadata:{fromCache:false},docs:Object.entries(M).map(([k,v])=>({id:k,exists:true,data:()=>Object.freeze(v)}))});
const emit=()=>subs.forEach(f=>f(snap()));window.M=M;window.emit=emit;
const s=async()=>({text:'Ответ <b>тренера</b>'});s.json=async()=>[{n:'Гречка <i>200 г',k:220,p:8,f:2,c:43}];s.limits=async()=>({images:{}});
window.host={use:async n=>n==='db'?{collection:p=>({onSnapshot:f=>{subs.push(f);setTimeout(emit,50)}}),doc:p=>({set:async v=>{M[p.split('/').pop()]=JSON.parse(JSON.stringify(v));emit()},delete:async()=>{delete M[p.split('/').pop()];emit()}})}:n==='user'?{id:async()=>'u1'}:s};
'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--mute-audio', '--disable-speech-synthesis-api', '--disable-speech-api']);pg=b.new_page(viewport={'width':390,'height':844});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.add_init_script(MOCK)
    pg.goto((ROOT/'prototype/index.html').as_uri(),wait_until='domcontentloaded');pg.wait_for_selector('#p_age')
    pg.fill('#p_age','16');pg.fill('#p_cm','180');pg.fill('#p_kg','78');pg.click('[data-a=prof]');assert 'взрослых' in pg.inner_text('#perr')
    pg.fill('#p_age','25');pg.click('[data-a=prof]');pg.wait_for_selector('[data-a=ck]')
    for _ in range(5):pg.click('[data-k=sleep][data-s="-0.5"]')
    pg.fill('#kg','78,4');pg.click('[data-a=ck]');pg.wait_for_timeout(200);pg.screenshot(path=str(ROOT/'screens/day.png'))
    assert 'из 100' in pg.inner_text('#app')
    pg.click('[data-a=water]');pg.click('[data-a=water]');assert '0,5 из 2 л' in pg.inner_text('#app')
    pg.click('nav [data-v=gym]');pg.fill('#w_sq','60');pg.fill('#r_sq','10');pg.click('[data-v=sq][data-q="2"]');pg.click('[data-v=sq][data-q="2"]');pg.wait_for_timeout(700);pg.screenshot(path=str(ROOT/'screens/gym.png'))
    pg.click('[data-a=done]')
    pg.click('nav [data-v=food]');pg.fill('#food','гречка');pg.click('[data-a=calc]');pg.click('[data-a=savef]');pg.wait_for_timeout(200);pg.screenshot(path=str(ROOT/'screens/food.png'))
    # история: перенос на 7 дней назад, взвешивания и прогрессия
    pg.evaluate('''()=>{const d=k=>{const x=new Date();x.setDate(x.getDate()-k);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
      for(const k in M)if(k!=='profile')delete M[k];
      for(let k=0;k<28;k++)M['c-'+d(k)]={t:'c',id:'c-'+d(k),day:d(k),at:1,sleep:8,en:4,st:2,pain:'no',kg:78+(k%3)/10};
      [0,1,2].forEach(i=>M['s-'+i]={t:'s',id:'s-'+i,day:d(7),at:i,x:'sq',w:60,r:10,q:2});M.dn={t:'done',id:'dn',day:d(7),at:9,i:2};emit()}''')
    pg.click('nav [data-v=gym]');assert '65 кг' in pg.inner_text('#app')
    pg.click('nav [data-v=body]');pg.wait_for_timeout(100);assert 'За три недели' in pg.inner_text('#app');pg.screenshot(path=str(ROOT/'screens/body.png'))
    pg.click('nav [data-v=day]');pg.click('[data-a=open]');pg.click('[data-v=knee]');pg.click('[data-a=ck]');pg.click('nav [data-v=gym]');assert not any('рисед' in e.inner_text() or 'Выпады' in e.inner_text() for e in pg.query_selector_all('h2'))
    pg.click('nav [data-v=day]');pg.fill('#chat','Расскажи про магний');pg.click('[data-a=ask]');pg.wait_for_timeout(200);assert '<b>тренера</b>' in pg.inner_text('#app')
    for w in(360,720):
        pg.set_viewport_size({'width':w,'height':800})
        for t in('day','gym','food','body'):pg.click(f'nav [data-v={t}]');bad=pg.evaluate("[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('svg')).slice(0,4).map(e=>e.tagName+e.className+e.textContent.slice(0,30))");print(w,t,bad) if bad else None;assert pg.evaluate('document.documentElement.scrollWidth')<=w,(w,t)
    assert not errs,errs
    b.close();print('OK: все проверки прошли')
