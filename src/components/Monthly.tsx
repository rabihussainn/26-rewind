import CameraRoll, {pngFile} from './CameraRoll'
import {photosPerSecond,sequence,materials,backdrop,paint,photo} from '../stack'
import {useEffect,useRef,useState,type Ref} from 'react'
import {useText} from '../store'
import {months,useMonths} from '../months'

export default function Monthly({ref}:{ref:Ref<HTMLElement>}){
 return <article ref={ref}><StackPreview/></article>
}

function StackPreview(){
 const {albums,words,texture,current}=useMonths()
 const {year}=useText()
 const canvas=useRef<HTMLCanvasElement>(null)
 const cache=useRef(new Map<string,Promise<HTMLCanvasElement>>())
 const [index,setIndex]=useState(0)
 const [playing,setPlaying]=useState(false)
 const [failed,setFailed]=useState(false)
 const shots=sequence(albums)
 const n=Math.min(index,shots.length-1)
 const empty=!shots.length
 useEffect(()=>{
   const count=albums.slice(0,current+1).flat().length
   setIndex(Math.max(0,count-1))
   setPlaying(false)
 },[albums,current])
 useEffect(()=>{
   let active=true
   let timer:number|undefined
   const items=sequence(albums)
   const started=performance.now()
   const visible=items.slice(Math.max(0,n-3),n+1)
   const photos=cache.current
   for(const key of photos.keys())if(!visible.some(s=>s.src===key))photos.delete(key)
   for(const {src} of visible)if(!photos.has(src))photos.set(src,photo(src))
   Promise.all([backdrop(texture),Promise.all(visible.map(s=>photos.get(s.src)!))]).then(([bg,cards])=>{
     if(!active)return
     setFailed(false)
     paint(canvas.current!.getContext('2d')!,{words,texture,year},bg,cards,n,items[n]?.m ?? current)
     if(playing && items.length)timer=window.setTimeout(()=>setIndex((n+1)%items.length),Math.max(0,1000/photosPerSecond-(performance.now()-started)))
   }).catch(()=>{if(active)setFailed(true)})
   return ()=>{active=false;clearTimeout(timer)}
 },[albums,current,n,words,texture,year,playing])
 function step(by:number){setPlaying(false);setIndex((n+by+shots.length)%shots.length)}
 return <div className="stack-preview">
   <section className="stack-stage">
   <canvas width={720} height={1280} ref={canvas} aria-label="Monthly photo stack"/>
   {empty && <button className="empty-stack" onClick={()=>document.getElementById('month-upload')?.click()}
     onDragOver={e=>e.preventDefault()} onDrop={e=>{
       e.preventDefault()
       useMonths.getState().add(current,Array.from(e.dataTransfer.files))
     }}>
     <span aria-hidden="true">+</span>Add {months[current]} photos
   </button>}
   </section>
   {failed&&<p>Please replace the unreadable image.</p>}
   {!empty && <div><button aria-label="Previous photo" onClick={()=>step(-1)}>‹</button>
   <button disabled={shots.length===1} onClick={()=>{if(!playing && n===shots.length-1)setIndex(0);setPlaying(!playing)}}>{playing?'Ⅱ Pause':'▶ Play'} · {n+1}/{shots.length}</button>
   <button aria-label="Next photo" onClick={()=>step(1)}>›</button></div>}
   {!empty && <CameraRoll label="Save photo to Camera Roll" disabled={failed} media={async()=>{
     setPlaying(false)
     return [await pngFile(canvas.current!, '26-rewind-'+year+'-monthly.png')]
   }}/> }
 </div>
}

export function Materials(){
 const {texture,words}=useMonths()
 return <>
 <h3>Background <small>{materials[texture].name}</small></h3>
 <div className="materials">{materials.map((m,i)=>
   <button key={m.src} aria-label={m.name} title={m.name} aria-pressed={i===texture} onClick={()=>useMonths.setState({texture:i})}>
    <img src={m.src} alt="" style={m.topInset?{objectPosition:"bottom",transform:"scale(1.09)",transformOrigin:"bottom"}:undefined}/>
   </button>)}</div>
 <div className="caption-label">Your caption</div>
 <div className="words">{words.map((word,i)=>
  <input type="text" key={i} maxLength={22} aria-label={['Top left','Top right','Bottom left','Bottom right'][i]} value={word}
    onChange={e=>useMonths.setState({words:words.map((w,j)=>i===j?e.target.value:w)})}/>)}</div>
 </>
}

export function MonthEditor(){
 const {albums,current,add,remove}=useMonths()
 const list=albums[current]
 return <>
 <h3>Monthly photos <small>{albums.filter(a=>a.length).length} of 12 months</small></h3>
 <div className="month-tabs">{months.map((m,i)=>
  <button key={m} aria-pressed={current===i} onClick={()=>useMonths.setState({current:i})}>
   {m.slice(0,3)}{albums[i].length>0 && <sup>{albums[i].length}</sup>}
  </button>)}</div>
 {list.length>0 && <div className="film">{list.map((src,i)=>
   <button key={src} aria-label={'Remove photo '+(i+1)} onClick={()=>remove(i)}><img src={src} alt=""/>×</button>)}</div>}
 <label className="upload-box" onDragOver={e=>e.preventDefault()} onDrop={e=>{
    e.preventDefault();add(current,Array.from(e.dataTransfer.files))
 }}>
   + Add {months[current]} photos
   <small>Choose one or more photos, or drop them here.</small>
   <input id="month-upload" className="sr-file" type="file" multiple accept="image/*" onChange={e=>{
     add(current,Array.from(e.target.files??[]));e.target.value=''
   }}/>
 </label>
 <div className="month-nav">
   <button disabled={!current} onClick={()=>useMonths.setState({current:current-1})}>← Back</button>
   {current<11?<button onClick={()=>useMonths.setState({current:current+1})}>{list.length?'Next':'Skip'} · {months[current+1]} →</button>:<button onClick={()=>useMonths.setState({current:0})}>Review January ↺</button>}
 </div>
 </>
}

export function MonthlyVideo(){
 const dialog=useRef<HTMLDialogElement>(null)
 const job=useRef<AbortController|null>(null)
 const [video,setVideo]=useState<{url:string;file:File}|null>(null)
 useEffect(()=>()=>{if(video)URL.revokeObjectURL(video.url)},[video])
 useEffect(()=>()=>job.current?.abort(),[])
 const [status,setStatus]=useState('')
 const {albums,texture,words}=useMonths()
 const {year}=useText()
 const total=albums.flat().length
 if(!total)return null
 async function render(){
   const controller=new AbortController()
   job.current=controller
   setStatus('Preparing photos…')
   dialog.current?.showModal()
   try{
     const {makeVideo}=await import('../video')
     const blob=await makeVideo(albums,{texture,words,year},controller.signal,n=>setStatus('Making your reel · '+n+'%'))
     if(!controller.signal.aborted){
       const file=new File([blob],'my-'+year+'-reel.mp4',{type:'video/mp4'})
       setVideo({file,url:URL.createObjectURL(file)})
     }
   }catch(error){
     if(!controller.signal.aborted)setStatus(error instanceof Error?String(error):'Could not create the reel.')
   }
 }
 return <div className="monthly-video">
   <button className="download-button" onClick={render}>▶　Create MP4 reel · {total} photo{total===1?'':'s'}</button>
   <dialog ref={dialog} onClose={()=>{
     job.current?.abort()
     setVideo(null)
   }}>
     {video?<><video src={video.url} controls playsInline autoPlay muted loop/>
       <CameraRoll label="Save video to Camera Roll" media={video.file}/>
       <a href={video.url} download={video.file.name}>Download MP4 ↓</a></>:<p role="status">{status}</p>}
     <button onClick={()=>dialog.current?.close()}>Close</button>
   </dialog>
 </div>
}
