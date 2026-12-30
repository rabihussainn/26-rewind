import {create} from 'zustand'

export const months='January February March April May June July August September October November December'.split(' ')
const caption=()=>['the','year','i became','free']
const empty=()=>months.map(()=>[] as string[])
export const useMonths=create<{
 texture:number;words:string[]
 albums:string[][]; current:number
 add:(month:number,files:File[])=>void
 remove:(index:number)=>void
 clear:()=>void
}>((set,get)=>({
 texture:0,words:caption(),
 albums:empty(),current:0,
 add:(month,files)=>{
   const urls=files.filter(f=>f.type.startsWith('image/')).map(f=>URL.createObjectURL(f))
   set({current:month,albums:get().albums.map((list,i)=>i===month?[...list,...urls]:list)})
 },
 remove:index=>{
   const {current,albums}=get()
   URL.revokeObjectURL(albums[current][index])
   set({albums:albums.map((list,i)=>i===current?list.filter((_,j)=>j!==index):list)})
 },
 clear:()=>{
   get().albums.flat().forEach(url=>URL.revokeObjectURL(url))
   set({albums:empty(),current:0,texture:0,words:caption()})
 }
}))

