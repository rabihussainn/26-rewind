import {BookControls} from './Scrapbook'
import {MonthEditor,Materials} from './Monthly'
import {useRecap} from '../store'
const templates = {monthly:'Monthly',scrapbook:'Scrapbook',letter:'Letter',reel:'Reel'} as const
const colors={Cherry:'#ac3739',Rose:'#cf7185',Honey:'#bc812a',Forest:'#416857',Blue:'#46699a',Plum:'#80587e',Charcoal:'#302c2a'}

export function TemplatePicker(){
 const {template,update}=useRecap()
 return (
   <div className="template-picker">{(Object.keys(templates) as (keyof typeof templates)[]).map(id=>
    <button key={id} aria-pressed={id===template} onClick={()=>update({template:id})}>
      <span className={'mini '+id+'-mini'} aria-hidden="true">
        {id==='letter'?'♥':id==='monthly'?<i>+</i>:Array.from({length:6},(_,i)=><img key={i} src={'/'+i+'.jpg'} alt=""/>)}
      </span>{templates[id]}
    </button>)}</div>
 )
}

export default function Controls({compact=false}:{compact?:boolean}){
 const {template,year,name,quote,photos,accent,setPhotos,update}=useRecap()
 const limit=template==='letter'?3:6
 return <aside className="controls">
   {!compact && <><h3>Choose a template</h3><TemplatePicker/></>}
   {template==='scrapbook'?<BookControls/>:template==='monthly'?<><Materials/><MonthEditor/></>:<>
   <h3>Personalize</h3>
   <label className="year">Year<input type="text" inputMode="numeric" maxLength={4} value={year} onChange={e=>update({year:e.target.value.replace(/\D/g,'')})}/></label>
   {template!=='reel' && <>

     <label>Sign it as<input type="text" maxLength={28} value={name} onChange={e=>update({name:e.target.value})}/></label>
     <label>One line about your year<textarea rows={3} maxLength={130} value={quote} onChange={e=>update({quote:e.target.value})}/></label>
   Ink color
   <div className="swatches">{Object.entries(colors).map(([label,color])=>
    <button key={color} aria-label={label} aria-pressed={accent===color} style={{backgroundColor:color,color}} onClick={()=>update({accent:color})}/>)}</div>
   <h3>Your photos <small>{photos.slice(0,limit).filter(Boolean).length} / {limit}</small></h3>
   <label className="upload-box" onDragOver={e=>e.preventDefault()} onDrop={e=>{
     e.preventDefault()
     const files=Array.from(e.dataTransfer.files).filter(f=>f.type.startsWith('image/'))
     if(files.length)setPhotos(files.slice(0,limit))
   }}>
    <svg viewBox="0 0 24 24"><path d="M20 12v8H3V4h10M3 17l6-6 5 5 2-2 4 4M19 2v7m-3.5-3.5h7"/><circle cx="8" cy="8" r="1"/></svg>
    Upload photos
    <small>or drag and drop up to {limit} images</small>
    <input className="sr-file" type="file" multiple accept="image/*" onChange={e=>{
      if(e.target.files?.length)setPhotos(Array.from(e.target.files).slice(0,limit))
      e.target.value=''
    }}/>
   </label>
   </>}
   </>}
 </aside>
}
