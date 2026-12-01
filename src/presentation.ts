import { box, fleaArt, hero, poly, toolArt } from './art'
import type { Camera } from './art'
import type { Realm } from './demon'

type Ink = CanvasRenderingContext2D

function glint(c: Ink, x: number, y: number, color: string, size: number) {
  box(c,color,x-size,y,size*2+1,1)
  box(c,color,x,y-size,1,size*2+1)
}

function skyline(c: Ink,w: number,y: number,offset: number,colors: string[], detailed: boolean) {
  for(let i=-1;i<=w/36+1;i++) {
    const x=i*36-offset
    const height=20+(17+i*17)%28
    const top=y-height
    box(c,colors[0],x,top,34,height+28)
    poly(c,colors[1],[x-4,top+2,x+14,top-13,x+38,top+2])
    if(detailed) for(const shift of [7,23]) box(c,colors[2],x+shift,top+9,4,6)
  }
}

function castle(c: Ink,x: number,y: number,t: number) {
  box(c,'#252840',x-43,y-60,86,65)
  for(const [dx,dy] of [[-41,0],[0,-22],[36,6]]) {
    const tx=x+dx, roof=y-77+dy
    box(c,'#383453',tx-12,roof,24,82-dy)
    poly(c,'#24283f',[tx-17,roof+1,tx,roof-24,tx+17,roof+1])
    box(c,'#775a66',tx-1,roof-38,2,18)
    const wave=Math.round(Math.sin(t*3+dx)*3)
    poly(c,'#bf7278',[tx+1,roof-38,tx+18,roof-36+wave,tx+13,roof-27+wave,tx+1,roof-30])
    box(c,'#dcb477',tx-2,roof+13,4,9)
  }
}

export function titleScene(c: Ink,w: number,h: number,t: number) {
  const mobile=w<400
  box(c,'#203237',0,0,w,h)
  const x=Math.round(w*(mobile?.46:.73)), ground=Math.round(h*(mobile?.57:.83))
  for(const [i,color] of ['#131e33','#1d2b40','#283c4b','#3d5258','#536361','#696a64'].entries()) {
    const y=Math.floor(h*i/8)
    box(c,color,0,y,w,Math.ceil(h/8)+1)
  }
  const moonX=x+Math.round(w*(mobile?.18:.07)), moonY=ground-(mobile?113:124)
  for(const [radius,color] of [[53,'#ac846850'],[43,'#e5ba8050'],[34,'#ffdb9e']] as const) {
    poly(c,color,[moonX-radius,moonY-16,moonX-16,moonY-radius,moonX+16,moonY-radius,moonX+radius,moonY-16,moonX+radius,moonY+16,moonX+16,moonY+radius,moonX-16,moonY+radius,moonX-radius,moonY+16])
  }
  for(let i=0;i<26;i++) {
    const px=(i*71+21)%w, py=(i*19+19)%Math.floor(h*.55)
    box(c,i%6===0?'#f8d283':'#899899',px,py,1+i%2,1)
  }
  for(let i=0;i<5;i++) {
    const px=((i*147+t*(3+i))%(w+132))-98
    const y=Math.round(h*(.20+i*.056))
    c.globalAlpha=.5
    box(c,'#9aa298',px,y,99,5)
    box(c,'#adac98',px+15,y-5,55,7)
    c.globalAlpha=1
  }
  skyline(c,w,ground-27,(t*3)%36,['#3e5159','#394451','#ffe1a7'],false)
  castle(c,x+Math.round(w*.22),ground-29,t)
  skyline(c,w,ground-13,(t*6)%36,['#2c454c','#263c45','#c99a6a'],true)
  box(c,'#203237',0,ground,w,h-ground)
  for(let i=0;i<5;i++) {
    const y=ground+4+i*9, step=14+i*5
    for(let px=-step+(i%2)*9;px<w;px+=step+3) box(c,i%2?'#2b4549':'#31494b',px,y,step,4)
  }

  const loop=t%8
  const stride=loop>2&&loop<4.1
  const spin=loop>3.4&&loop<4.15
  const bob=Math.round(Math.sin(t*(stride?12:3))*(stride?4:2))
  const heroX=x+Math.round((loop>1.5&&loop<5?Math.sin((loop-1.5)*Math.PI/3.5):0)*14)
  const heroY=ground-1+bob
  box(c,'#13252d',heroX-37,ground-2,74,7)
  c.save()
  c.translate(heroX,heroY)
  if(spin) c.rotate(Math.sin((loop-3.4)*Math.PI/.75)*.26)
  hero(c,0,0,stride?Math.floor(t*9):0,1,mobile?2.04:3.05,spin,loop>6.8&&loop<7.05)
  c.restore()
  const jumps=Math.abs(Math.sin(t*2.7))
  const flee=loop>3.7?Math.min(98,(loop-3.7)*52):0
  const fleaX=x+(mobile?62:87)+flee
  c.globalAlpha=loop>7.4?(loop-7.4)/.6:loop>5?0:1
  const fleaReturn=loop>7.4?x+(mobile?62:87):fleaX
  fleaArt(c,fleaReturn,ground-10-jumps*(18+flee*.36),true,mobile?1.05:1.4,flee*.05)
  c.globalAlpha=1
  if(spin) for(let i=0;i<7;i++)
    glint(c,heroX+13+i*6,heroY-56+Math.round(Math.sin(i*.55)*22),i%2?'#fff4c9':'#fca383',1+i%3)
  for(let i=0;i<12;i++) {
    const px=x-105+(i*37)%207+Math.sin(t+i)*6, py=ground-((i*19+t*10)%143)
    glint(c,px,py,i%2?'#e8ab7e':'#f5e1a3',Math.sin(t*2+i)>0?2:1)
  }
}

export function magonoteScene(c: Ink,w: number,h: number,step: number,t: number) {
  const x=Math.round(w*.5), y=Math.round(h*(w<400?.39:.48)), scale=w<400?1.42:1.52
  box(c,'#203844',0,0,w,h)
  for(let i=0;i<8;i++) box(c,i%2?'#284250':'#294654',0,i*h/10,w,1)
  for(let i=0;i<8;i++) glint(c,x+Math.cos(i*.91+t*.85)*(.12*w+i%3*9),y-25+Math.sin(i*.91+t*.85)*.17*h,'#778b89',2)
  box(c,'#172933',x-90,y+10,180,7)
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  if(step===2) {
    for(let i=0;i<11;i++) {
      const radius=27+Math.min(t,1.25)*17
      glint(c,Math.cos(i*6.28/11)*radius,-22+Math.sin(i*6.28/11)*radius,i%2?'#eeb379':'#fff0ae',2+i%3)
    }
    hero(c,0,-Math.abs(Math.sin(t*2.4))*4,0,1,1.45,true)
    box(c,'#ffdc90',35,-61,4,13)
    box(c,'#ffdc90',35,-43,4,4)
  } else {
    const usingTool=(t%5.6)>2.05||step===1
    const hand=Math.round(Math.sin(t*4)*4)
    poly(c,'#203039',[-23,6,-21,-19,-11,-28,11,-28,25,-19,26,7])
    poly(c,'#ad5556',[-20,5,-18,-17,-9,-25,11,-25,22,-17,23,5])
    poly(c,'#e88770',[-18,-14,-9,-21,11,-21,9,-17,-9,-17,-14,-11])
    box(c,'#785657',-6,-31,12,6)
    poly(c,'#f6ca8c',[-13,-49,-7,-56,8,-56,15,-50,15,-37,8,-30,-7,-30,-13,-37])
    poly(c,'#483642',[-15,-44,-14,-53,-8,-59,10,-59,16,-53,15,-44,5,-49,-11,-46])
    box(c,'#4b3440',5,-43,2,usingTool?1:3)
    box(c,'#884d50',8,-36,4,usingTool?2:1)
    if(usingTool) {
      box(c,'#e2ac78',18,-11,8,17)
      toolArt(c,6+hand,-9+Math.round(Math.sin(t*9)*3),true)
      for(const [dx,dy] of [[-8,-10],[4,-10],[15,-15]]) glint(c,dx+hand,dy,'#fff1aa',2)
      box(c,'#ffbd8c',10,-39,3,2)
    } else {
      poly(c,'#edba80',[21,1,25,0,30,-19,25,-22,15+hand,-15,18+hand,-11,23,-14])
      for(const dx of [-5,2,9]) box(c,'#fde0a4',dx,-4,2,6)
      glint(c,-25,-32,'#ffc678',3)
    }
  }
  c.restore()
}

export function ambient(c: Ink,cam: Camera,realm: Realm,t: number,reduced: boolean,celebration: boolean) {
  if(reduced) return
  const castleDistrict=realm==='kingdom'&&cam.y+cam.h/2<600
  const count=celebration?24:10
  for(let i=0;i<count;i++) {
    const x=(i*47+Math.round(Math.sin(t*.7+i)*11))%cam.w
    const y=celebration?(i*31+t*(24+i%5))%cam.h
      :cam.h-(i*31+t*(6+i%5))%cam.h
    c.globalAlpha=celebration?.84:.38
    box(c,(celebration?['#ffcb87','#e68f9b','#97d6c0']:realm==='demon'?['#d3abd9','#e7c98a']:castleDistrict?['#fff2c9','#e6a665']:['#cadcaa','#f2d39f'])[i%(celebration?3:2)],x,y,i%3+1,i%2+1)
  }
  c.globalAlpha=1
}
