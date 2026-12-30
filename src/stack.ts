import {months} from './months'

export const photosPerSecond=5
export const materials=[
 {name:'Amber glass',src:'/bg1.jpg'},
 {name:'Cherry',src:'/bg2.jpg'},
 {name:'Jade',src:'/bg3.jpg'},
 {name:'Patchwork',src:'/bg4.JPG',topInset:0.07},
 {name:'Burgundy knit',src:'/bg5.jpg'}
]
export type Style={texture:number;words:string[];year:string}
export function sequence(albums:string[][]){
 const demo=!albums.some(a=>a.length)
 return albums.flatMap((a,m)=>(demo?['/'+m+'.jpg']:a).map(src=>({src,m})))
}

const cache=new Map<number,Promise<HTMLCanvasElement>>()
export function backdrop(texture:number){
 const cached=cache.get(texture)
 if(cached)return cached
 const img=new Image()
 img.src=materials[texture].src
 const ready=img.decode().then(()=>{
   const canvas=document.createElement('canvas')
   canvas.width=720;canvas.height=1280
   const c=canvas.getContext('2d')!
   const top=img.height*(materials[texture].topInset??0)
   const scale=Math.max(720/img.width,1280/(img.height-top))
   const w=img.width*scale,h=(img.height-top)*scale
   c.drawImage(img,0,top,img.width,img.height-top,(720-w)/2,(1280-h)/2,w,h)
   // Keep the lettering readable over the light patchwork tiles.
   c.fillStyle=texture===3?'#200e0966':'#200e091a'
   c.fillRect(0,0,720,1280)
   return canvas
 }).catch(error=>{cache.delete(texture);throw error})
 cache.set(texture,ready)
 return ready
}

export async function photo(src:string){
 const img=new Image()
 img.src=src
 await img.decode()
 const card=document.createElement('canvas')
 const scale=Math.min(1,900/Math.max(img.naturalWidth,img.naturalHeight))
 card.width=Math.max(1,Math.round(img.naturalWidth*scale))
 card.height=Math.max(1,Math.round(img.naturalHeight*scale))
 card.getContext('2d')!.drawImage(img,0,0,card.width,card.height)
 return card
}

export function paint(c:CanvasRenderingContext2D,style:Style,bg:HTMLCanvasElement,cards:HTMLCanvasElement[],n:number,m:number){
 const {year,words}=style
 c.drawImage(bg,0,0)
 c.save()
 c.textAlign='center'
 const ink='#fff8e9'
 function label(s:string,x:number,y:number,size:number,max:number){
   c.fillStyle=ink;c.font=size+'px Arial';c.shadowColor='#1e070865';c.shadowBlur=6
   c.fillText(s,x,y,max)
 }
 label(months[m].toUpperCase()+'   /   '+year,360,130,23,600)
 words.forEach((word,i)=>label(word,i%2?535:185,i<2?292:1015,36,300))

 cards.forEach((card,i)=>{
   const j=(n+1-cards.length+i)%6
   c.save()
   c.translate(360+[0,-14,16,-12,10,4][j],640+[0,7,-7,6,0,-6][j])
   const angle=[-.08,.19,-.19,.085,-.16,.06][j]
   c.rotate(angle)
   // Fit the rotated photo between the captions, keeping all four corners visible.
   const cos=Math.cos(angle),sin=Math.abs(Math.sin(angle))
   const width=card.width*cos+card.height*sin
   const height=card.height*cos+card.width*sin
   const variation=[1,.93,.99,.9,.96,.92][j]
   const scale=variation*Math.min(610/width,620/height,525/Math.sqrt(card.width*card.height))
   const w=card.width*scale,h=card.height*scale
   c.shadowColor='#200c0999';c.shadowBlur=23;c.shadowOffsetY=9

   c.drawImage(card,-w/2,-h/2,w,h)
   c.restore()
 })
 const stickers:[number,number,number,string][]=[[95,368,-.3,'★'],[616,246,.3,'♥'],[578,426,.24,'★'],[143,892,-.24,'♥'],[637,931,.2,'★'],[212,1128,-.23,'★'],[524,1170,.23,'♥']]
 for(const [x,y,r,glyph] of stickers){
   c.save();c.translate(x,y);c.rotate(r);c.font='bold 44px Arial'
   c.lineWidth=5;c.strokeStyle='#fff2d9';c.lineJoin='round';c.strokeText(glyph,0,0)
   c.fillStyle=glyph==='★'?'#efb441':'#d74c4e';c.fillText(glyph,0,0);c.restore()
 }
 c.restore()
}
