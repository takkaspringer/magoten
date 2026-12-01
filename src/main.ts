import './style.css'
import { language, localize, setLanguage, tr } from './i18n'
import { ambient, magonoteScene, titleScene } from './presentation'
import { backdrop, fleaArt, hero, personArt, town } from './art'
import type { Camera } from './art'
import { Audio } from './audio'
import { Battle } from './battle'
import type { BattleMode } from './battle'
import { challengeArena, combo, finale, gateBarrier, levels, obstacles, opening, people, world } from './data'
import type { Point, TownPerson } from './data'
import { arrival, bridgeLock, demonFinale, demonObstacles, demonPeople, demonPortal, demonWorld, kingdomPortal, knightExit, smallDoorLock } from './demon'
import type { Realm } from './demon'
import { crownPop, demonEndingArt, demonTown, kingdomArrival, waitingScene } from './demon-art'
import { cast, defaults, load, persist, recordRescue } from './save'
import type { Score } from './save'

type Screen = 'title' | 'magonote' | 'intro' | 'town' | 'battle' | 'result' | 'ending' | 'summary' | 'arrival' | 'demon-title' | 'knight-story' | 'demon-ending' | 'demon-summary' | 'dog-ticket'
type Panel = 'pause' | 'help' | 'settings' | 'journal'
type Result = { person: TownPerson; score: Score; notice: string; record: boolean; mode: BattleMode }

const audio=new Audio()
let save=load()
audio.setup(save)
const level=()=>levels.filter(l=>save.xp>=l.xp).length-1
const allRescued=()=>people.every(p=>save.rescued.includes(p.id))
const demonsRescued=()=>demonPeople.every(p=>save.rescued.includes(p.id))
const subdued=()=>save.subdued||reducedMotion.matches
const distance=(a: Point,b: Point)=>Math.hypot(a.x-b.x,a.y-b.y)
const narrow=matchMedia('(max-width: 640px)')
const directTrial=new URLSearchParams(location.search).get('trial')==='grocer'
const grocer=people.find(p=>p.id==='grocer')!
const royal=people[people.length-1]
let trialTipSeen=false
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')

let screen: Screen='title'
let panel: Panel | undefined
let panelBack: Panel | undefined
let dialogue: { person: TownPerson; kind: 'entry' | 'talk' | 'locked'; line: number } | undefined
let newConfirm=false
let intro=0
let explanation=0
let ending=0
let arrivalLine=0
let realm: Realm='kingdom'
let player={...world.start}
let gateOpening=save.rescued.includes('guard')?1:0
let follower: (Point & { facing: number; time: number }) | undefined
let companion: Point | undefined
let facing=1
let moving=false
let elapsed=0
let sceneTime=0
let previous=performance.now()
let lastStep=0
let protectedPerson=''
let returnPosition: Point | undefined
let battle: Battle | undefined
let result: Result | undefined
let battleStatus=''
let activePointer: number | undefined
let padPress: { element: HTMLElement; id: number } | undefined
let pressedAction: HTMLButtonElement | null=null
let touchDirection={x:0,y:0}
const keys=new Set<string>()

const app=document.querySelector<HTMLElement>('#app')!
app.innerHTML=`
  <div class="game-shell">
    <header class="masthead">
      <div class="wordmark"><span class="mark" aria-hidden="true"></span><span id="mast-title">マゴテン</span></div>
      <span class="credit" id="mast-credit">製作者　美味しい果糖</span>
    </header>
    <section id="game" class="game" aria-label="マゴテンのゲーム画面">
      <div class="stage">
        <canvas id="canvas" width="640" height="360"></canvas>
        <div id="overlay"></div>
      </div>
      <aside id="battle-ui" class="battle-ui" hidden></aside>
    </section>
    <footer id="footer" class="footer"></footer>
    <div id="panels"></div>
  </div>`
const game=document.querySelector<HTMLElement>('#game')!
const canvas=document.querySelector<HTMLCanvasElement>('#canvas')!
const c=canvas.getContext('2d',{alpha:false})!
const overlay=document.querySelector<HTMLElement>('#overlay')!
const footer=document.querySelector<HTMLElement>('#footer')!
const panels=document.querySelector<HTMLElement>('#panels')!
const battleUi=document.querySelector<HTMLElement>('#battle-ui')!

const button=(action: string, title: string, style='')=>`<button type="button" class="button ${style}" data-action="${action}">${title}</button>`
const timeText=(s: number)=> {
  const minutes=Math.floor(s/60), seconds=String(Math.floor(s%60)).padStart(2,'0')
  return language()==='ja'?minutes+'分'+seconds+'秒':minutes+'m '+seconds+'s'
}
const accuracy=(s: Score)=> Math.round(100*s.hits/(s.hits+s.misses))+'%'
const stars=(n: number)=>'★'.repeat(n)+'☆'.repeat(3-n)
const pointsText=(n: number)=>n.toLocaleString(language()==='ja'?'ja-JP':'en-US')

function resetInput() {
  keys.clear()
  moving=false
  pressedAction=null
  releasePad()
  const id=activePointer
  activePointer=undefined
  if(id!==undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
  battle?.cancel()
}

function releasePad() {
  const press=padPress
  padPress=undefined
  touchDirection={x:0,y:0}
  if(!press) return
  press.element.querySelector('.pressed')?.classList.remove('pressed')
  if(press.element.hasPointerCapture(press.id)) press.element.releasePointerCapture(press.id)
}

function sizeCanvas() {
  const mobile=narrow.matches
  const townScene=screen!=='title'&&screen!=='intro'&&screen!=='magonote'
  if(screen==='battle') { canvas.width=384; canvas.height=344 }
  else if(townScene) { canvas.width=mobile?320:520; canvas.height=mobile?400:320 }
  else { canvas.width=mobile?320:640; canvas.height=mobile?460:360 }
  c.imageSmoothingEnabled=false
  game.style.setProperty('--scene-w',String(canvas.width))
  game.style.setProperty('--scene-h',String(canvas.height))
}

function go(next: Screen) {
  resetInput()
  panel=undefined
  panelBack=undefined
  dialogue=undefined
  newConfirm=false
  sceneTime=0
  screen=next
  sizeCanvas()
  render()
}

function startTown() {
  save.started=true
  persist(save)
  go('town')
}

function startNew() {
  save={...defaults(),music:save.music,effects:save.effects,subdued:save.subdued}
  realm='kingdom'
  player={...world.start}
  gateOpening=0
  follower=undefined
  companion=undefined
  protectedPerson=''
  returnPosition=undefined
  intro=0
  explanation=0
  go('magonote')
}

function resume() {
  gateOpening=save.rescued.includes('guard')?1:0
  realm=save.location?.realm??'kingdom'
  if(save.ended&&!save.demonGate) {
    beginArrival()
    return
  }
  if(demonsRescued()&&!save.demonEnded) {
    beginDemonEnding()
    return
  }
  const p=realm==='demon'?demonPeople.find(p=>!save.rescued.includes(p.id))??demonPeople[4]:people.find(p=>!save.rescued.includes(p.id))??royal
  const nearby=[
    {x:p.at.x-52,y:p.at.y+26},
    {x:p.at.x,y:p.at.y+48},
    {x:p.at.x+45,y:p.at.y+25},
  ]
  const previousPlace=save.location
  const spawn=realm==='demon'?demonWorld.start:world.start
  player=previousPlace&&allowed(previousPlace.x,previousPlace.y)?{x:previousPlace.x,y:previousPlace.y}
    :p.id==='baker'?{...world.start}:nearby.find(at=>allowed(at.x,at.y))??{...spawn}
  follower=undefined
  companion=undefined
  protectedPerson=''
  if(allRescued() && !save.ended) {
    ending=0
    go('ending')
  } else go('town')
}

function rememberPlace() {
  if(!save.started||!allowed(player.x,player.y)) return
  save.location={realm,x:player.x,y:player.y}
}

function beginArrival() {
  realm='kingdom'
  player={x:561,y:193}
  follower=undefined
  arrivalLine=0
  go('arrival')
}

function beginDemonEnding() {
  realm='demon'
  player={x:546,y:174}
  arrivalLine=0
  go('demon-ending')
}

function finishDemonEnding() {
  save.demonEnded=true
  rememberPlace()
  persist(save)
  go('demon-summary')
}

function openPortal() {
  save.demonGate=true
  rememberPlace()
  persist(save)
  go('town')
}

function savePositionOnLeave() {
  if(screen==='town'||screen==='demon-title'||(screen==='battle'&&battle?.mode==='story')) {
    rememberPlace()
    persist(save)
  }
}

function travel() {
  const first=!save.enteredDemon
  realm=realm==='kingdom'?'demon':'kingdom'
  player=realm==='demon'?{...demonWorld.start}:{x:610,y:199}
  follower=undefined
  companion=undefined
  protectedPerson=''
  if(realm==='demon') save.enteredDemon=true
  rememberPlace()
  persist(save)
  go(realm==='demon'&&first?'demon-title':'town')
}

const areaPeople=()=>realm==='kingdom'?people:demonPeople
const activePortal=()=>realm==='kingdom'?save.demonGate?kingdomPortal:undefined:demonPortal
const objectiveTarget=()=>areaPeople().find(p=>!save.rescued.includes(p.id))

function hud() {
  const lv=level()
  const progress=lv===levels.length-1?100:Math.round(100*(save.xp-levels[lv].xp)/(levels[lv+1].xp-levels[lv].xp))
  return `<div class="town-hud">
    <div class="hud-chip">${realm==='demon'?'魔王編':'助けた人'} <strong>${(realm==='demon'?demonPeople:people).filter(p=>save.rescued.includes(p.id)).length}<span> / ${realm==='demon'?demonPeople.length:people.length}</span></strong></div>
    <div class="hud-chip xp" aria-label="Lv ${lv+1} 経験値 ${save.xp}"><strong>Lv ${lv+1}</strong><meter value="${progress}" min="0" max="100">${progress}%</meter></div>
    ${button('pause','<span aria-hidden="true">Ⅱ</span><span class="pause-word">ポーズ</span>','quiet pause-button')}
  </div>`
}

function bubble(speaker: string, line: string, action: string, story=false) {
  return `${story?button('skip','スキップ','quiet story-skip'):''}
    <div class="dialogue">
      ${story?button(action,'つぎへ <span aria-hidden="true">▶</span>','primary story-next'):''}
      <button type="button" class="speech" data-action="${action}">
        <span class="speaker">${speaker}</span><span class="line">${line}</span>
        ${story?'':'<span class="next" aria-label="次へ">▼</span>'}
      </button>
    </div>`
}

function townUi() {
  const p=dialogue?.person
  if(dialogue?.kind==='entry') {
    const line=dialogue.person.entry[dialogue.line]
    return bubble(line.speaker,line.text,'next',true)
  }
  const ready=objectiveTarget()
  const objective=ready
    ? `${ready.district} · ${ready.name}を助けよう`
    : realm==='kingdom'&&save.demonGate?'むらさきの門に 入ろう':'むらさきの門で 王国へ戻れるよ'
  const dock=`<div class="town-dock">
    <div class="dpad" aria-label="移動">
      <button type="button" data-dir="up" aria-label="上">▲</button>
      <button type="button" data-dir="left" aria-label="左">◀</button>
      <button type="button" data-dir="down" aria-label="下">▼</button>
      <button type="button" data-dir="right" aria-label="右">▶</button>
    </div>
  </div>`
  let talk=''
  if(p && dialogue) {
    if(dialogue.kind==='locked') talk=bubble(p.name,p.locked??'困っている人がいるよ！','next')
    else {
      talk=`<div class="talk-card"><span class="speaker">${p.name}</span><p>${p.rescued}</p>
        <div class="talk-actions">${(realm==='demon'?save.demonEnded:save.ended)?button('replay','もう一度 チャレンジ','primary'):''}${button('next','とじる','quiet')}</div></div>`
    }
  }
  return hud()+`<div id="guide" class="guide" aria-hidden="true" hidden>➤</div>
    ${realm==='demon'&&save.demonEnded?button('dog-check','犬を調べる','quiet dog-check'):''}
    <div class="objective"><span class="compass" aria-hidden="true">◆</span>${objective}</div>`+dock+talk
}

function resultUi() {
  if(!result) return ''
  const {score,notice,person,record,mode}=result
  if(mode==='challenge') return `<div class="scene-shade"><section class="result-card" aria-label="スコアアタック結果">
    <div class="speaker">背中の勇者モード</div><h2>時間終了！</h2>
    <div class="challenge-total">${pointsText(score.points)} <small>点</small></div>
    <p>最大コンボ ${score.chain}　ノミ退治 ${score.defeated}匹</p>
    <p class="level-up">${record?'自己ベスト更新！':`自己ベスト ${pointsText(save.challenge?.points??0)}点`}</p>
    ${button('challenge','もう一度 挑戦','primary')}${button('title','タイトルへ','quiet')}
  </section></div>`
  const canCombo=person.itches.some(i=>i.hidden)||person.fleas.some(f=>f.hideAt)
  const tip=canCombo&&!score.combos?'次は 飛び出したノミの着地をねらおう！'
    : score.stars===3?'お見事！ すばやく正確に救出できました。'
    : score.misses? '白い足元が見えたときにたたくと、精度が上がります。'
    : 'ノミの着地を待つ間にこすると、時間を縮められます。'
  return `<div class="scene-shade"><section class="result-card" aria-label="救出結果">
    <div class="speaker">${tr(person.district)}${language()==="ja"?"の":" · "}${tr(person.name)}</div>
    <h2>救出成功！</h2>
    <div class="stars" aria-label="星 ${score.stars}">${stars(score.stars)}</div>
    <div class="result-stats"><div><span>タイム</span><strong>${timeText(score.seconds)}</strong></div>
    <div><span>たたいた精度</span><strong>${accuracy(score)}</strong></div></div>
    <p class="score-line"><strong>${pointsText(score.points)}点</strong>　最大コンボ ${score.chain}　退治 ${score.defeated}匹</p>
    ${canCombo?`<p class="combo-result">かき出しコンボ <strong>${score.combos}回</strong></p>`:''}
    ${notice?`<p class="level-up">Lv ${level()+1} · ${notice}</p>`:''}
    ${record&&mode==='replay'?'<p class="level-up">自己ベスト更新！</p>':''}
    ${mode==='story'&&person.id==='grocer'?'<p class="rescue-note">八百屋「ノミの魔族、お城にまで入りこんだらしいよ。」</p>':''}
    <p class="tip">${tip}</p>
    ${mode==='trial'?button('trial','もう一度 試す','primary')+button('title','タイトルへ','quiet')
      :button('result-next',allRescued()&&!save.ended?'王様の表彰へ':person.id==='luruka'&&mode==='story'?'ルルカのもとへ':'街へもどる','primary')}
  </section></div>`
}

function summaryUi() {
  return `<div class="scene-shade"><section class="result-card summary" aria-label="冒険の結果">
    <div class="speaker">エンディング</div><h2>背中に、平和が戻った。</h2>
    <p>助けた人 <strong>${people.filter(p=>save.rescued.includes(p.id)).length} / ${people.length}</strong> <span class="summary-lv">Lv ${level()+1}</span></p>
    <ul class="summary-list">${people.map(p=>{const s=save.best[p.id];return s?`<li><strong>${p.name}</strong><span>${stars(s.stars)}</span><span>${timeText(s.seconds)}</span></li>`:''}).join('')}</ul>
    <p class="staff-credit"><strong>スタッフクレジット</strong><br>製作者　美味しい果糖</p>
    <p class="level-up">背中の勇者モード 解放！</p>
    ${button('challenge','60秒スコアアタック','primary')}
    ${button('back-town','街へもどる','primary')}
    ${button('title','タイトルへ','quiet')}
  </section></div>`
}

function journalUi() {
  const rescued=cast.filter(p=>save.rescued.includes(p.id))
  return `<p>救出 ${rescued.length} / ${cast.length}　ノミ討伐 ${save.defeated}匹</p>
    ${save.challenge?`<p class="combo-result">背中の勇者モード　最高 ${pointsText(save.challenge.points)}点</p>`:''}
    <ul class="journal-list">${rescued.map(p=>{
      const score=save.best[p.id]
      const records=save.records[p.id]
      return `<li><strong>${p.name}</strong><span class="journal-stars">${score?stars(score.stars):''}</span>
        <p class="speaker">${p.district}</p>
        <p>${p.rescued}</p>
        ${records?`<p class="journal-stats">最高 ${records.points?pointsText(records.points)+'点':'—'}　最速 ${timeText(records.fastest)}<br>
          最大コンボ ${records.chain||'—'}　退治 ${records.defeated}匹</p>`:''}</li>`
    }).join('')}</ul>
    ${!rescued.length?'<p>救出した人が、ここにのるよ。</p>':''}
    ${button('close','もどる','primary')}`
}

function languageButtons() {
  return '<div class="languages" role="group" aria-label="'+tr('言語')+'">' +
    ([['ja','日本語'],['en','English']] as const).map(([key,name])=>
      '<button type="button" lang="'+key+'" class="button quiet" data-action="lang-'+key+'" aria-pressed="'+(language()===key)+'">'+name+'</button>').join('') + '</div>'
}

function render() {
  document.documentElement.lang=language()
  document.documentElement.classList.toggle('reduce-motion',subdued())
  document.title=tr('マゴテン')+' | '+tr('製作者　美味しい果糖')
  document.querySelector('#mast-title')!.textContent=tr('マゴテン')
  document.querySelector('meta[name=description]')!.setAttribute('content',tr('孫の手に転生した勇者が、村人の背中を救うドット絵アクション。'))
  document.querySelector('#mast-credit')!.textContent=tr('製作者　美味しい果糖')
  game.setAttribute('aria-label',tr('マゴテンのゲーム画面'))
  game.dataset.screen=screen
  game.dataset.powered=String(screen==='battle'&&battle?.canUseFever===true)
  game.dataset.acts=String(screen==='battle'&&!!battle?.act)
  game.dataset.fever=String(screen==='battle'&&(battle?.feverTime??0)>0)
  battleUi.hidden=screen!=='battle'
  battleStatus=''
  switch(screen) {
    case 'title':
      overlay.innerHTML=`<div class="title-content"><h1>マゴテン</h1>
        <p>村人を救って、背中の平和を守れ！</p>
        <div class="title-actions">
          ${directTrial?button('trial','八百屋でコンボを試す','primary')+button('story-title','本編のタイトルへ','quiet')
            :`${save.started?button('resume','つづきから','primary'):''}
              ${allRescued()?button('challenge','背中の勇者モード','primary'):''}
              ${button('start','はじめる',save.started?'':'primary')}
              <div class="sub-actions">${button('help','あそびかた','quiet')}${save.started?button('journal','図鑑・記録','quiet'):''}${button('settings','せってい','quiet')}</div>`}
        </div>${languageButtons()}</div>`
      footer.textContent=''
      break
    case 'magonote':
      overlay.innerHTML=button('skip','スキップ','quiet story-skip')+
        `<section class="magonote-copy"><h2>孫の手ってなに？</h2><p>${[
          '孫の手とは、自分の手では届かない背中のかゆいところをかくための道具です。',
          'しかし、今回あなたは……', 'その孫の手に転生してしまった！'
        ][explanation]}</p>${button('next','つぎへ <span aria-hidden="true">▶</span>','primary story-next')}</section>`
      footer.textContent='タップ、クリック、Enterで進む'
      break
    case 'intro':
      overlay.innerHTML=bubble(intro===3?'パン屋':'勇者',opening[intro],'next',true)
      footer.textContent='タップ、クリック、Enterで進む'
      break
    case 'arrival': {
      const line=arrival[arrivalLine]
      overlay.innerHTML=bubble(line.speaker,line.text,'next',true)
      footer.textContent='その後の王国'
      break
    }
    case 'knight-story': {
      const line=knightExit[arrivalLine]
      overlay.innerHTML=bubble(line.speaker,line.text,'next',true)
      footer.textContent=''
      break
    }
    case 'demon-ending': {
      const line=demonFinale[arrivalLine]
      overlay.innerHTML=bubble(line.speaker,line.text,'next',true)
      footer.textContent='魔王編'
      break
    }
    case 'demon-summary':
      overlay.innerHTML=`<div class="demon-finale"><div><h2>魔王編 クリア</h2>
        <p>王国も魔界も、背中かきは予約制。</p><p class="staff-credit">製作者　美味しい果糖</p>
        ${button('back-town','ふたつの世界を歩く','primary')}${button('title','タイトルへ','quiet')}</div></div>`
      footer.textContent=''
      break
    case 'dog-ticket':
      overlay.innerHTML=bubble('犬','予約番号　わん番！','next')
      footer.textContent=''
      break
    case 'demon-title':
      overlay.innerHTML=`<div class="chapter-title"><div><h2>魔王編</h2><p>勇者、魔王の背中をまかされる</p>
        ${button('next','つぎへ <span aria-hidden="true">▶</span>','primary')}</div></div>`
      footer.textContent=''
      break
    case 'town':
      overlay.innerHTML=townUi()
      footer.innerHTML=dialogue?.kind==='entry'?'タップ、クリック、Enterで進む':'<span class="keyboard-hint"><kbd>↑</kbd> <kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd> / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> で移動</span>'
      break
    case 'battle':
      overlay.innerHTML=battle!.act?`<div id="act-retry" class="scene-shade" hidden><section class="result-card">
        <h2>時間切れ</h2><p>この幕から 再挑戦できるよ。</p>${button('retry-act','この幕を もう一度','primary')}</section></div>`:''
      battleUi.innerHTML=`<div class="battle-head"><span class="speaker">${battle!.person.district}</span><h2>${battle!.challenge?battle!.person.name:battle!.person.name+'の背中'}</h2>
        ${button('pause','<span aria-hidden="true">Ⅱ</span> ポーズ','quiet pause-button')}</div>
        ${battle!.act?'<div class="act-info"><strong id="act-order"></strong><span id="act-timer"></span></div>':''}
        ${battle!.challenge?'<div id="attack-clock" class="attack-clock"></div>':''}
        <div class="battle-counters"><div><span class="flea-key" aria-hidden="true">◆</span><span>ノミ</span><strong id="flea-count"></strong></div>
        <div><span class="itch-key" aria-hidden="true">≋</span><span>かゆみ</span><strong id="itch-count"></strong></div></div>
        ${battle!.person.clasps?.length?'<p id="clasp-count" class="clasp-count"></p>':''}
        ${battle!.remainingCovers||battle!.act?'<p id="cover-count" class="clasp-count"></p>':''}
        ${battle!.canUseFever?`<div class="fever-control"><button type="button" class="button primary fever-button" data-action="fever" disabled>
          かきかきフィーバー <strong id="fever-state"></strong></button>
          <meter id="fever-meter" aria-label="フィーバーゲージ" min="0" max="100" value="0"></meter></div>`:''}
        <p id="battle-hint" class="battle-hint" aria-live="polite"></p>`
      updateBattleUi()
      footer.textContent=''
      break
    case 'result':
      overlay.innerHTML=resultUi()
      footer.textContent=''
      break
    case 'ending':
      overlay.innerHTML=bubble(finale[ending].speaker,finale[ending].text,'next',true)
      footer.textContent='タップ、クリック、Enterで進む'
      break
    case 'summary':
      overlay.innerHTML=summaryUi()
      footer.textContent=''
  }
  for(const region of [overlay,battleUi,footer]) localize(region)
  renderPanel()
}

function renderPanel() {
  if(!panel&&!newConfirm) {
    panels.replaceChildren()
    game.inert=false
    return
  }
  game.inert=true
  let title=''
  let content=''
  if(newConfirm) {
    title='はじめから遊ぶ？'
    content=`<p>今の救出状況と記録を消して、新しい冒険を始めます。</p>${button('confirm-new','はじめから','primary')}${button('close','もどる','quiet')}`
  } else if(panel==='pause') {
    title='ポーズ'
    content=button('close','つづける','primary')+button('help','あそびかた','quiet')+
      button('journal','図鑑・記録','quiet')+button('settings','せってい','quiet')+button('title','タイトルへ','quiet')
  } else if(panel==='help') {
    title='あそびかた'
    content=`<dl class="instructions">
      <dt>街を歩く</dt><dd>矢印キー、WASD、画面の方向ボタンで移動。かゆい人に近づこう。</dd>
      <dt>ノミをたたく</dt><dd>着地して白い足元が出たら、ノミをタップかクリック。</dd>
      <dt>背中をかく</dt><dd>光るところを押したまま、左右か上下に短く往復。</dd>
      <dt>かきかきフィーバー</dt><dd>Lv5から、ゲージが満ちたらボタンかFキーで発動。</dd>
      </dl>
      ${button('close','もどる','primary')}`
  } else if(panel==='journal') {
    title='図鑑・記録'
    content=journalUi()
  } else {
    title='せってい'
    content=`<label class="volume">音楽 <output id="music-value">${Math.round(save.music*100)}%</output>
      <input type="range" name="music" min="0" max="100" value="${Math.round(save.music*100)}"></label>
      <label class="volume">効果音 <output id="effects-value">${Math.round(save.effects*100)}%</output>
      <input type="range" name="effects" min="0" max="100" value="${Math.round(save.effects*100)}"></label>
      <label class="motion-setting"><input type="checkbox" name="subdued" ${save.subdued?'checked':''}>演出ひかえめ</label>${languageButtons()}${button('close','もどる','primary')}`
  }
  panels.innerHTML=`<div class="modal"><section class="panel" role="dialog" aria-modal="true" aria-labelledby="panel-title">
    <h2 id="panel-title">${title}</h2>${content}</section></div>`
  localize(panels)
  panels.querySelector<HTMLElement>('button')?.focus({preventScroll:true})
}

function updateBattleUi() {
  if(!battle) return
  const feverLeft=Math.ceil(battle.feverTime)
  const next=[battle.remainingFleas,battle.remainingItches,battle.remainingClasps,battle.remainingCovers,battle.hint,
    battle.act?.order,battle.actTime,battle.retryRequired,
    battle.feverReady,battle.charge,feverLeft,battle.challenge?battle.timeLeft:0,battle.points,battle.chain].join('|')
  if(next===battleStatus) return
  battleStatus=next
  document.querySelector('#flea-count')!.textContent=tr(`あと ${battle.remainingFleas}匹`)
  document.querySelector('#itch-count')!.textContent=tr(`あと ${battle.remainingItches}か所`)
  const clasps=document.querySelector<HTMLElement>('#clasp-count')
  if(clasps) {
    clasps.hidden=!battle.remainingClasps
    clasps.textContent=tr(`留め具 あと ${battle.remainingClasps}個`)
  }
  const covers=document.querySelector<HTMLElement>('#cover-count')
  if(covers) {
    covers.hidden=!battle.remainingCovers
    covers.textContent=tr(`めくる場所 あと ${battle.remainingCovers}か所`)
  }
  if(battle.act) {
    document.querySelector('#act-order')!.textContent=tr(battle.act.order)
    document.querySelector('#act-timer')!.textContent=tr(`残り ${battle.actTime}秒`)
    document.querySelector<HTMLElement>('#act-retry')!.hidden=!battle.retryRequired
  }
  const fever=document.querySelector<HTMLButtonElement>('[data-action=fever]')
  if(fever) {
    fever.disabled=!battle.feverReady
    fever.classList.toggle('fever-active',feverLeft>0)
    document.querySelector<HTMLElement>('#fever-state')!.textContent=tr(feverLeft?`${feverLeft}秒`:battle.feverReady?'発動！':`${battle.charge}%`)
    document.querySelector<HTMLMeterElement>('#fever-meter')!.value=battle.charge
  }
  const clock=document.querySelector<HTMLElement>('#attack-clock')
  if(clock) clock.innerHTML=`<strong>残り ${battle.timeLeft}秒</strong><strong>${pointsText(battle.points)}点</strong>${battle.chain>1?`<span>${battle.chain}コンボ</span>`:''}`
  if(clock) localize(clock)
  game.dataset.fever=String(feverLeft>0)
  const hint=document.querySelector<HTMLElement>('#battle-hint')!
  hint.textContent=tr(battle.hint)
  hint.classList.toggle('combo-cue',battle.hint.startsWith('いま！')||battle.hint==='かき出しコンボ！')
}

function enterBattle(p: TownPerson,mode: BattleMode='story') {
  const trial=mode==='trial'
  const showTip=p.id==='grocer' && !(trial?trialTipSeen:save.seenComboTip)
  if(showTip) {
    if(trial) trialTipSeen=true
    else { save.seenComboTip=true; persist(save) }
  }
  battle=new Battle(p,trial?1:level(),mode,e=>audio.play(e),showTip,subdued)
  go('battle')
  if(p.id==='royal'||p.id==='luruka') audio.play('boss')
}

function finishBattle() {
  if(!battle) return
  const {person,elapsed,hits,misses,combos,mode,points,maxChain:chain,defeated}=battle
  if(mode==='challenge') {
    const record=!save.challenge||points>save.challenge.points
    const old=save.challenge
    save.challenge={points:Math.max(points,old?.points??0),chain:Math.max(chain,old?.chain??0),defeated:Math.max(defeated,old?.defeated??0)}
    save.defeated+=defeated
    persist(save)
    result={person,score:{seconds:elapsed,hits,misses,combos,stars:0,points,chain,defeated},notice:'',record,mode}
    battle=undefined
    go('result')
    audio.play('win')
    return
  }
  const {targets}=person
  const ratedTime=elapsed-combo.timeBonus*combos
  const stars=ratedTime<=targets.gold&&misses<=1?3:ratedTime<=targets.silver&&misses<=targets.silverMisses?2:1
  const score={seconds:elapsed,hits,misses,stars,combos,points,chain,defeated}
  const old=save.best[person.id]
  const rankChange=old ? stars-old.stars || combos-old.combos || old.misses-misses || points-old.points || old.seconds-elapsed : 1
  const record=mode!=='trial'&&rankChange>0
  const before=level()
  if(record) save.best[person.id]=score
  if(mode!=='trial') {
    if(!save.rescued.includes(person.id)) {
      save.rescued.push(person.id)
      save.xp+=person.xp
      if(person.id==='dog') follower={...person.at,facing:1,time:32}
    }
    recordRescue(save,person.id,score)
    if(returnPosition) player={...returnPosition}
    protectedPerson=person.id
    rememberPlace()
    persist(save)
  }
  const notice=level()>before?levels[level()].notice:''
  result={person,score,notice,record,mode}
  battle=undefined
  go('result')
  audio.play(notice?'level':'win')
}

function closePanel() {
  if(newConfirm) newConfirm=false
  else {
    panel=panelBack
    panelBack=undefined
  }
  resetInput()
  renderPanel()
}

function advance() {
  if(screen==='magonote') {
    if(explanation===1) audio.play('shift')
    if(explanation===2) go('intro')
    else { explanation++; sceneTime=0; render() }
  } else if(screen==='intro') {
    if(intro===opening.length-1) startTown()
    else { intro++; sceneTime=0; if(intro===2) audio.play('shift'); render() }
  } else if(screen==='arrival') {
    if(arrivalLine+1===arrival.length) openPortal()
    else { arrivalLine++; sceneTime=0; render() }
  } else if(screen==='demon-title') {
    go('town')
  } else if(screen==='knight-story') {
    if(arrivalLine+1===knightExit.length) go('town')
    else { arrivalLine++; sceneTime=0; render() }
  } else if(screen==='demon-ending') {
    if(arrivalLine+1===demonFinale.length) finishDemonEnding()
    else { arrivalLine++; sceneTime=0; render() }
  } else if(screen==='dog-ticket') {
    go('town')
  } else if(screen==='ending') {
    if(ending===finale.length-1) {
      save.ended=true
      persist(save)
      go('summary')
    } else { ending++; sceneTime=0; render() }
  } else if(screen==='town'&&dialogue) {
    if(dialogue.kind==='entry') {
      if(dialogue.line+1===dialogue.person.entry.length) enterBattle(dialogue.person)
      else { dialogue.line++; sceneTime=0; render() }
    }
    else {
      dialogue=undefined
      resetInput()
      render()
    }
  }
}

function action(id: string) {
  audio.unlock()
  audio.play('select')
  switch(id) {
    case 'lang-ja':
    case 'lang-en': {
      setLanguage(id==='lang-ja'?'ja':'en')
      render()
      const languageMenu=panel?panels:overlay
      languageMenu.querySelector<HTMLElement>('[data-action='+id+']')?.focus({preventScroll:true})
      break
    }
    case 'start':
      if(save.started) { newConfirm=true; renderPanel() }
      else startNew()
      break
    case 'confirm-new': startNew(); break
    case 'resume': resume(); break
    case 'trial': if(directTrial) enterBattle(grocer,'trial'); break
    case 'challenge': if(allRescued()) enterBattle(challengeArena,'challenge'); break
    case 'fever': if(!panel) battle?.activateFever(); break
    case 'retry-act':
      if(!panel&&battle?.retryRequired) {
        resetInput()
        battle.retryAct()
        updateBattleUi()
        battle.draw(c)
      }
      break
    case 'dog-check': if(save.demonEnded&&realm==='demon') go('dog-ticket'); break
    case 'story-title': location.assign(location.pathname); break
    case 'skip':
      if(screen==='magonote') go('intro')
      else if(screen==='intro') startTown()
      else if(screen==='arrival') openPortal()
      else if(screen==='knight-story') go('town')
      else if(screen==='demon-ending') finishDemonEnding()
      else if(screen==='town'&&dialogue?.kind==='entry') enterBattle(dialogue.person)
      else if(screen==='ending') { ending=finale.length-1; advance() }
      break
    case 'next': advance(); break
    case 'pause': resetInput(); panel='pause'; renderPanel(); break
    case 'help':
    case 'journal':
    case 'settings': panelBack=panel; panel=id; resetInput(); renderPanel(); break
    case 'close': closePanel(); break
    case 'title':
      if(screen==='town'||(screen==='battle'&&battle?.mode!=='trial'&&battle?.mode!=='challenge')) {
        rememberPlace()
        persist(save)
      }
      battle=undefined; go('title'); break
    case 'replay': if(dialogue&&(realm==='demon'?save.demonEnded:save.ended)) enterBattle(dialogue.person,'replay'); break
    case 'result-next':
      if(allRescued()&&!save.ended) { ending=0; go('ending') }
      else if(result?.mode==='story'&&result.person.id==='knight') { arrivalLine=0; go('knight-story') }
      else if(demonsRescued()&&!save.demonEnded) beginDemonEnding()
      else go('town')
      break
    case 'back-town':
      if(save.ended&&!save.demonGate) beginArrival()
      else go('town')
      break
  }
}

app.addEventListener('pointerdown',e=>{
  pressedAction=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')
},true)

app.addEventListener('click',e=>{
  const target=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')
  if(target?.dataset.action&&(e.detail===0||target===pressedAction)) action(target.dataset.action)
})
app.addEventListener('pointercancel',()=>{ pressedAction=null })
app.addEventListener('contextmenu',e=>{
  const gameplay=(e.target as HTMLElement).closest('.masthead, .stage, .battle-ui, .footer')
  if(gameplay&&(!(e instanceof PointerEvent)||e.pointerType!=='mouse')) e.preventDefault()
})
document.addEventListener('visibilitychange',()=>{ if(document.hidden) { savePositionOnLeave(); resetInput() } })
window.addEventListener('pagehide',()=>{ savePositionOnLeave(); resetInput() })

panels.addEventListener('input',e=>{
  const el=e.target as HTMLInputElement
  const key=el.name
  if(key!=='music'&&key!=='effects') return
  save[key]=el.valueAsNumber/100
  audio.unlock()
  audio.setup(save)
  document.querySelector('#'+key+'-value')!.textContent=el.value+'%'
  persist(save)
})
panels.addEventListener('change',e=>{
  const input=e.target as HTMLInputElement
  if(input.name==='effects') audio.play('hit')
  if(input.name==='subdued') {
    save.subdued=input.checked
    document.documentElement.classList.toggle('reduce-motion',subdued())
    persist(save)
  }
})

const movementCodes=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'])
window.addEventListener('keydown',e=>{
  if(e.code==='KeyF'&&!e.repeat&&screen==='battle'&&!panel&&battle?.feverReady) {
    e.preventDefault()
    action('fever')
    return
  }
  if(e.code==='Escape') {
    if(e.repeat) return
    if(panel||newConfirm) closePanel()
    else if(screen==='town'||screen==='battle') action('pause')
    return
  }
  if(e.code==='Enter' && !e.repeat && !panel&&!newConfirm &&
    !(e.target instanceof HTMLButtonElement) && (screen==='intro'||screen==='magonote'||screen==='ending'||screen==='arrival'||screen==='demon-title'||screen==='knight-story'||screen==='demon-ending'||screen==='dog-ticket'||dialogue)) {
    e.preventDefault()
    action('next')
  }
  if(screen==='town'&&!panel&&!dialogue&&movementCodes.has(e.code)) {
    e.preventDefault()
    if(!e.repeat) keys.add(e.code)
  }
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',resetInput)

const directions: Record<string,Point>={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}}
overlay.addEventListener('pointerdown',e=>{
  const pad=(e.target as HTMLElement).closest<HTMLElement>('.dpad')
  if(!pad||dialogue||panel||padPress||e.button!==0) return
  padPress={element:pad,id:e.pointerId}
  pad.setPointerCapture(e.pointerId)
  moveOnPad(pad,e)
  e.preventDefault()
})
overlay.addEventListener('pointermove',e=>{
  if(e.pointerId===padPress?.id) moveOnPad(padPress.element,e)
})
function moveOnPad(pad: HTMLElement,e: PointerEvent) {
  const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-dir]')
  if(hit&&pad.contains(hit)) touchDirection=directions[hit.dataset.dir!]
  else {
    const bounds=pad.getBoundingClientRect()
    const x=e.clientX-bounds.x-bounds.width/2,y=e.clientY-bounds.y-bounds.height/2
    touchDirection=Math.hypot(x,y)>11&&Math.abs(x)<bounds.width/2+20&&Math.abs(y)<bounds.height/2+20
      ? Math.abs(x)>Math.abs(y)?{x:Math.sign(x),y:0}:{x:0,y:Math.sign(y)} : {x:0,y:0}
  }
  for(const key of pad.querySelectorAll<HTMLButtonElement>('[data-dir]')) {
    const d=directions[key.dataset.dir!]
    key.classList.toggle('pressed',touchDirection.x===d.x&&touchDirection.y===d.y)
  }
}
for(const name of ['pointerup','pointercancel','lostpointercapture']) {
  overlay.addEventListener(name,e=>{ if((e as PointerEvent).pointerId===padPress?.id) releasePad() })
}

function inCanvas(e: PointerEvent) {
  const r=canvas.getBoundingClientRect()
  return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}
}
canvas.addEventListener('pointerdown',e=>{
  if(screen!=='battle'||panel||activePointer!==undefined||e.button!==0) return
  e.preventDefault()
  audio.unlock()
  activePointer=e.pointerId
  canvas.setPointerCapture(e.pointerId)
  battle?.begin(inCanvas(e))
})
canvas.addEventListener('pointermove',e=>{
  if(screen==='battle'&&!panel&&(e.pointerId===activePointer||activePointer===undefined)) {
    const trajectory=e.getCoalescedEvents?.() ?? []
    for(const sample of trajectory.length?trajectory:[e]) battle?.move(inCanvas(sample))
  }
})
canvas.addEventListener('pointerup',e=>{
  if(activePointer!==e.pointerId) return
  activePointer=undefined
  const p=inCanvas(e)
  if(p.x<0||p.y<0||p.x>=canvas.width||p.y>=canvas.height) battle?.cancel()
  else battle?.end(p)
})
for(const name of ['pointercancel','lostpointercapture']) {
  canvas.addEventListener(name,event=>{
    if((event as PointerEvent).pointerId!==activePointer) return
    activePointer=undefined
    battle?.cancel()
  })
}

function camera(p: Point, w=canvas.width, h=canvas.height, inRealm=realm): Camera {
  const area=inRealm==='demon'?demonWorld:world
  return {
    x:Math.round(Math.max(0,Math.min(area.w-w,p.x-w/2))),
    y:Math.round(Math.max(0,Math.min(area.h-h,p.y-h*.53))),
    w,h,
  }
}

function allowed(x: number,y: number) {
  const r=7
  const overlaps=(o: typeof gateBarrier)=>x+r>o.x&&x-r<o.x+o.w&&y+r>o.y&&y-r<o.y+o.h
  if(realm==='demon') return x>=22&&x<=demonWorld.w-22&&y>=26&&y<=demonWorld.h-23&&
    (save.rescued.includes('maki')||!overlaps(bridgeLock))&&(save.rescued.includes('knight')||!overlaps(smallDoorLock))&&
    !demonObstacles.some(overlaps)
  return x>=22&&x<=world.w-22&&y>=26&&y<=world.h-23&&
    (gateOpening>=.96||!overlaps(gateBarrier))&&!obstacles.some(overlaps)
}

function moveTown(dt: number) {
  const rx=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))
  const ry=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'))
  const x=rx||touchDirection.x,y=ry||touchDirection.y
  const norm=Math.hypot(x,y)
  moving=false
  if(!norm) return
  const speed=levels[level()].speed
  const vx=x*speed*dt/norm,vy=y*speed*dt/norm
  const from={...player}
  if(vx&&allowed(player.x+vx,player.y)) { player.x+=vx; moving=true; facing=Math.sign(x) }
  if(vy&&allowed(player.x,player.y+vy)) { player.y+=vy; moving=true }
  if(moving&&elapsed-lastStep>.27) { lastStep=elapsed; audio.play('step') }
  const portal=activePortal()
  if(portal&&distance(player,portal)<22) { travel(); return }
  const residents=areaPeople()
  for(const p of residents) {
    if(p.id==='dog'&&follower) continue
    const d=distance(player,p.at)
    if(p.id===protectedPerson) {
      if(d>36) protectedPerson=''
      continue
    }
    if(d>=23) continue
    const index=residents.indexOf(p)
    const kind=save.rescued.includes(p.id)?'talk':residents.slice(0,index).some(s=>!save.rescued.includes(s.id))?'locked':'entry'
    returnPosition=from
    protectedPerson=p.id
    dialogue={person:p,kind,line:0}
    sceneTime=0
    resetInput()
    if(kind==='entry') { rememberPlace(); persist(save) }
    render()
    break
  }
}

function followPlayer(dt: number) {
  if(realm==='demon') {
    companion ??= {x:player.x-31,y:player.y+17}
    const x=player.x-companion.x,y=player.y-companion.y
    const gap=Math.hypot(x,y)
    if(gap>33) {
      const pace=Math.min(gap-30,157*dt)
      const vx=x*pace/gap,vy=y*pace/gap
      if(allowed(companion.x+vx,companion.y)) companion.x+=vx
      if(allowed(companion.x,companion.y+vy)) companion.y+=vy
      if(gap>118) companion={x:player.x-26*facing,y:player.y+16}
    }
    return
  }
  if(!follower) return
  follower.time-=dt
  if(follower.time<=0) { follower=undefined; return }
  const x=player.x-follower.x,y=player.y-follower.y
  const gap=Math.hypot(x,y)
  if(gap<29) return
  const pace=Math.min(gap-24,levels[level()].speed*dt)
  const vx=x*pace/gap,vy=y*pace/gap
  if(Math.abs(vx)>.08) follower.facing=Math.sign(vx)
  if(allowed(follower.x+vx,follower.y)) follower.x+=vx
  if(allowed(follower.x,follower.y+vy)) follower.y+=vy
  if(gap>135) {
    const near={x:player.x-29*facing,y:player.y+16}
    if(allowed(near.x,near.y)) Object.assign(follower,near)
  }
}

function updateGuide(cam: Camera) {
  const guide=document.querySelector<HTMLElement>('#guide')
  const target=objectiveTarget()?.at??activePortal()
  if(!guide||!target||dialogue) {
    if(guide) guide.hidden=true
    return
  }
  const dx=target.x-cam.x,dy=target.y-cam.y-20
  const visible=dx>30&&dx<cam.w-30&&dy>56&&dy<cam.h-55
  guide.hidden=visible
  if(visible) return
  const cx=cam.w/2,cy=cam.h*.52
  const sx=dx-cx,sy=dy-cy
  const factor=Math.min((cx-24)/Math.max(1,Math.abs(sx)),(cy-62)/Math.max(1,Math.abs(sy)))
  guide.style.left=(100*(cx+sx*factor)/cam.w)+'%'
  guide.style.top=(100*(cy+sy*factor)/cam.h)+'%'
  guide.style.rotate=Math.atan2(sy,sx)+'rad'
}

function frame(now: number) {
  const dt=Math.min(.05,(now-previous)/1000)
  previous=now
  if(!panel&&!newConfirm) {
    elapsed+=dt
    sceneTime+=dt
    if(save.rescued.includes('guard')) gateOpening=Math.min(1,gateOpening+dt)
    if(screen==='town') {
      if(!dialogue) moveTown(dt)
      followPlayer(dt)
    }
    if(screen==='battle'&&battle) {
      battle.update(dt)
      updateBattleUi()
      if(battle.readyForResult) finishBattle()
    }
  }
  const demonTheme=player.y>=860?'demonVillage':player.y>=602?'demonForest':player.y>=433?'demonRoad':'demonCastle'
  const theme=screen==='battle'?battle?.challenge?'challenge':['royal','luruka'].includes(battle?.person.id??'')?'boss':'battle'
    :screen==='title'||screen==='intro'||screen==='magonote'?'title':realm==='demon'?demonTheme:'town'
  audio.tick(theme,!!panel||newConfirm,(battle?.feverTime??0)>0)
  if(screen==='title') {
    titleScene(c,canvas.width,canvas.height,subdued()?0:sceneTime)
  } else if(screen==='magonote') {
    magonoteScene(c,canvas.width,canvas.height,explanation,subdued()?1.25:sceneTime)
  } else if(screen==='intro'&&intro===0) {
    backdrop(c,canvas.width,canvas.height,subdued()?0:elapsed,true)
  } else if(screen==='battle') battle?.draw(c)
  else if(screen==='demon-summary') waitingScene(c,canvas.width,canvas.height,subdued()?0:elapsed)
  else {
    const focus=screen==='intro' && !narrow.matches
    const townPlayer=screen==='result'&&result?.mode==='trial'?{x:grocer.at.x-39,y:grocer.at.y+20}
      :screen==='result'&&result?.mode==='challenge'?{x:royal.at.x-40,y:royal.at.y+46}:player
    const drawRealm=screen==='result'&&(result?.mode==='trial'||result?.mode==='challenge')?'kingdom':realm
    const cam=focus?camera(townPlayer,400,225,drawRealm):camera(townPlayer,canvas.width,canvas.height,drawRealm)
    if(focus) {
      c.save()
      c.scale(canvas.width/cam.w,canvas.height/cam.h)
    }
    if(drawRealm==='demon') {
      demonTown(c,cam,townPlayer,save.rescued,elapsed,moving,facing,companion,subdued(),
        screen==='demon-ending'?{line:arrivalLine,time:sceneTime}:undefined)
      if(screen==='demon-ending') demonEndingArt(c,cam,arrivalLine,subdued()?0:sceneTime)
      if(screen==='town'&&dialogue?.person.id==='luruka'&&dialogue.line===1) crownPop(c,cam,subdued()?0:sceneTime)
    }
    else {
      const shake=screen==='arrival'&&arrivalLine===0&&sceneTime<.55&&!subdued()?Math.round(Math.sin(sceneTime*56)*2):0
      c.save()
      c.translate(shake,0)
      town(c,cam,townPlayer,people,save.rescued,elapsed,moving,facing,{
        gateOpening,follower,reduced:subdued(),
        speaker:dialogue?.kind==='entry'&&dialogue.person.entry[dialogue.line]?.speaker===dialogue.person.name?dialogue.person.id:undefined,
        legendary:level()>=5&&!subdued(),proud:screen==='ending'||screen==='summary'||(screen==='intro'&&intro===2),
      })
      if(screen==='arrival'||save.demonGate) kingdomArrival(c,cam,screen==='arrival'?arrivalLine:-1,screen==='arrival'?sceneTime:elapsed,subdued())
      c.restore()
    }
    if(screen==='intro'&&intro===2) {
      hero(c,player.x-cam.x,player.y-cam.y,0,1,2,true)
    }
    if(screen==='intro'&&intro===3) {
      const t=Math.min(1,sceneTime*.88)
      fleaArt(c,player.x-cam.x+15+t*100,player.y-cam.y-8-Math.abs(Math.sin(t*Math.PI*3))*40,false,1.1)
    }
    if(screen==='ending'||screen==='summary') {
      personArt(c,people[0],player.x-cam.x-41,player.y-cam.y+13,0,true)
      personArt(c,people[1],player.x-cam.x+37,player.y-cam.y+16,0,true)
    }
    if(focus) c.restore()
    ambient(c,cam,drawRealm,elapsed,subdued(),screen==='ending'||screen==='summary'||screen==='demon-ending')
    if(screen==='town') updateGuide(cam)
  }
  requestAnimationFrame(frame)
}
narrow.addEventListener('change',()=>{ resetInput(); sizeCanvas() })
reducedMotion.addEventListener('change',()=>document.documentElement.classList.toggle('reduce-motion',subdued()))
sizeCanvas()
render()
requestAnimationFrame(frame)


