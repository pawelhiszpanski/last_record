import {t} from './language'

const key='last-record-layout-v1'
const defaults={left:29,right:23,height:0,files:true,focus:false}
export const layout={...defaults}
try{
  const saved=JSON.parse(localStorage.getItem(key)??'{}')
  for(const k of ['left','right','height'] as const)
    if(Number.isFinite(saved[k])&&saved[k]>=0&&saved[k]<=1200)layout[k]=saved[k]
  layout.files=saved.files!==false
  layout.focus=saved.focus===true
}catch{ /* Local storage may be disabled. */ }
export function saveLayout(){
  try{localStorage.setItem(key,JSON.stringify(layout))}catch{ /* Keep session preferences. */ }
}

export function bindLayout(root:HTMLElement){
  const editor=root.querySelector<HTMLElement>('#editor')!
  const handles=['left','right'].map((side,i)=>{
    const bar=document.createElement('div')
    bar.className='splitter '+side
    bar.tabIndex=0
    bar.setAttribute('role','separator')
    bar.setAttribute('aria-orientation','vertical')
    const name=i?t('Szerokość akt','Case file width'):t('Szerokość odprawy','Briefing width')
    bar.setAttribute('aria-label',name)
    bar.title=name+t(' · Przeciągnij lub użyj strzałek. Kliknij dwukrotnie, aby przywrócić układ.',' · Drag or use arrows. Double-click to reset the layout.')
    root.append(bar)
    return bar
  })
  const wide=matchMedia('(min-width:1021px)')
  function draw(){
    const w=root.clientWidth
    if(!wide.matches||!w)return
    const files=root.dataset.fileOpen==='true'
    const right=files?Math.max(212,Math.min(w*layout.right/100,w-690,w*.36)):44
    const left=Math.max(254,Math.min(w*layout.left/100,w-right-420,w*.46))
    for(const [i,size] of [left,right].entries()){
      const bar=handles[i]
      root.style.setProperty(i?'--file-width':'--brief-width',size+'px')
      bar.setAttribute('aria-valuenow',String(Math.round(size/w*100)))
      bar.setAttribute('aria-valuetext',Math.round(size)+' px')
    }
  }
  handles.forEach((bar,i)=>{
    const side=i?'right':'left'
    function move(px:number){
      const width=root.clientWidth
      const other=i?parseFloat(root.style.getPropertyValue('--brief-width')):parseFloat(root.style.getPropertyValue('--file-width'))
      layout[side]=Math.max(i?212:254,Math.min(px,width-other-420,width*(i ? 0.36 : 0.46)))*100/width
      draw()
    }
    bar.onpointerdown=e=>{
      if(e.button!==0)return
      bar.setPointerCapture(e.pointerId)
      bar.focus()
    }
    bar.onpointermove=e=>{
      if(!bar.hasPointerCapture(e.pointerId)||!e.buttons)return
      const rect=root.getBoundingClientRect()
      move(i?rect.right-e.clientX+6:e.clientX-rect.left+7)
    }
    bar.onlostpointercapture=saveLayout
    bar.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return
      e.preventDefault()
      const size=parseFloat(root.style.getPropertyValue(i?'--file-width':'--brief-width'))
      move(e.key==='Home'?defaults[side]*root.clientWidth/100:size+(e.key==='ArrowRight'?16:-16)*(i?-1:1))
      saveLayout()
    }
    bar.ondblclick=()=>{
      layout.left=defaults.left
      layout.right=defaults.right
      layout.height=0
      editor.style.removeProperty('height')
      draw()
      saveLayout()
    }
  })
  if(layout.height)editor.style.height=layout.height+'px'
  const size=new ResizeObserver(draw)
  size.observe(root)
  const state=new MutationObserver(draw)
  state.observe(root,{attributes:true,attributeFilter:['data-file-open','class']})
  const height=new MutationObserver(()=>{
    layout.height=parseFloat(editor.style.height)||0
    saveLayout()
  })
  height.observe(editor,{attributes:true,attributeFilter:['style']})
  draw()
  return ()=>{size.disconnect();state.disconnect();height.disconnect()}
}
