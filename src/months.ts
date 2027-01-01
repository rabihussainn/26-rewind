import {create} from 'zustand'

const filesByUrl = new Map<string, File>()
export function photoUrl(file: File) {
  const url = URL.createObjectURL(file)
  filesByUrl.set(url, file)
  return url
}
export function photoFile(url: string) {
  return filesByUrl.get(url)!
}
function releasePhoto(url: string) {
  filesByUrl.delete(url)
  URL.revokeObjectURL(url)
}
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
   const urls=files.filter(f=>f.type.startsWith('image/')).map(photoUrl)
   set({current:month,albums:get().albums.map((list,i)=>i===month?[...list,...urls]:list)})
 },
 remove:index=>{
   const {current,albums}=get()
   releasePhoto(albums[current][index])
   set({albums:albums.map((list,i)=>i===current?list.filter((_,j)=>j!==index):list)})
 },
 clear:()=>{
   get().albums.flat().forEach(releasePhoto)
   set({albums:empty(),current:0,texture:0,words:caption()})
 }
}))

