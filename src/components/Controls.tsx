import {BookControls} from './Scrapbook'
import {MonthEditor,Materials} from './Monthly'
import {useRecap} from '../store'
const templates = {monthly:'Monthly',scrapbook:'Scrapbook',reel:'Reel'} as const

export function TemplatePicker(){
 const {template,update}=useRecap()
 return (
   <div className="template-picker">{(Object.keys(templates) as (keyof typeof templates)[]).map(id=>
    <button key={id} aria-pressed={id===template} onClick={()=>update({template:id})}>
      <span className={'mini '+id+'-mini'} aria-hidden="true">
        {id==='monthly'?<i>+</i>:Array.from({length:6},(_,i)=><img key={i} src={'/'+i+'.jpg'} alt=""/>)}
      </span>{templates[id]}
    </button>)}</div>
 )
}

export default function Controls({compact=false}:{compact?:boolean}){
 const {template,year,update}=useRecap()
 return <aside className="controls">
   {!compact && <><h3>Choose a template</h3><TemplatePicker/></>}
   {template==='scrapbook'?<BookControls/>:template==='monthly'?<><Materials/><MonthEditor/></>:<>
   <h3>Personalize</h3>
   <label className="year">Year<input type="text" inputMode="numeric" maxLength={4} value={year} onChange={e=>update({year:e.target.value.replace(/\D/g,'')})}/></label>
   </>}
 </aside>
}