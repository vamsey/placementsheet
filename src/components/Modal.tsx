import { useEffect, useRef } from 'react'
import type { ReactNode, KeyboardEvent } from 'react'
import { X } from 'lucide-react'

export default function Modal({title,id,onClose,children}:{title:string;id:string;onClose:()=>void;children:ReactNode}) {
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const dialog=ref.current
  const trigger=document.activeElement instanceof HTMLElement?document.activeElement:null
  const previousOverflow=document.body.style.overflow
  document.body.style.overflow='hidden'
  dialog?.showModal()
  return ()=>{dialog?.close();document.body.style.overflow=previousOverflow;trigger?.focus({preventScroll:true})}
 },[])
 function trapFocus(event:KeyboardEvent<HTMLDialogElement>) {
  if(event.key!=='Tab')return
  const controls=[...event.currentTarget.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea,[tabindex]')].filter(el=>el.tabIndex>=0&&!el.hasAttribute('disabled'))
  const first=controls[0],last=controls[controls.length-1]
  if(!first){event.preventDefault();return}
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
 }
 return <dialog onKeyDown={trapFocus} ref={ref} className="modal" aria-labelledby={id} onCancel={e=>{e.preventDefault();onClose()}}><div className="modal-top"><h2 id={id}>{title}</h2><button className="modal-close" aria-label="Close dialog" onClick={onClose}><X size={20}/></button></div>{children}</dialog>
}
