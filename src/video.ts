import {Muxer,ArrayBufferTarget} from 'mp4-muxer'
import {photosPerSecond,backdrop,sequence,photo,paint,type Style} from './stack'

const width=720,height=1280,fps=30
const config={codec:'avc1.42001f',width,height,bitrate:5_000_000,framerate:fps}
export async function makeVideo(albums:string[][],style:Style,
 signal:AbortSignal,progress:(percent:number)=>void){
 if(!window.VideoEncoder || !(await VideoEncoder.isConfigSupported(config)).supported)
   throw new Error('MP4 encoding is unavailable here. Try this page in Chrome or Edge on HTTPS or localhost.')
 const bg=await backdrop(style.texture)
 const shots=sequence(albums)
 const framesPerPhoto=fps/photosPerSecond
 const total=shots.length*framesPerPhoto
 const mux=new Muxer({target:new ArrayBufferTarget(),video:{codec:'avc',width,height,frameRate:fps},fastStart:'in-memory'})
 let failure:Error|undefined
 const encoder=new VideoEncoder({output:(chunk,meta)=>mux.addVideoChunk(chunk,meta),error:e=>{failure=e}})
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const c=canvas.getContext('2d',{alpha:false})!
 let index=0
 const cards:HTMLCanvasElement[]=[]
 async function encode(){
   signal.throwIfAborted()
   if(failure)throw failure
   const frame=new VideoFrame(canvas,{timestamp:Math.round(index*1e6/fps),duration:Math.round(1e6/fps)})
   try{encoder.encode(frame,{keyFrame:index%60===0})}finally{frame.close()}
   index++
   if(index%6===0){
     progress(Math.floor(index*100/total))
     await new Promise(resolve=>setTimeout(resolve,0))
   }
   if(encoder.encodeQueueSize>8)await encoder.flush()
 }
 try{
   encoder.configure(config)
   for(const [n,shot] of shots.entries()){
     signal.throwIfAborted()
     try{cards.push(await photo(shot.src))}catch{throw new Error('Could not open photo '+(n+1)+'. Try a JPEG or PNG.')}
     if(cards.length>4)cards.shift()
     paint(c,style,bg,cards,n,shot.m)
     for(let f=0;f<framesPerPhoto;f++)await encode()
   }
   await encoder.flush()
   if(failure)throw failure
   mux.finalize()
   return new Blob([mux.target.buffer],{type:'video/mp4'})
 }finally{
   if(encoder.state!=='closed')encoder.close()
 }
}
