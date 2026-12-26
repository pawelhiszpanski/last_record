import { Prec } from '@codemirror/state'
import { EditorView, keymap } from '@codemirror/view'
import { acceptCompletion, autocompletion, closeCompletion, completionStatus, startCompletion, moveCompletionSelection } from '@codemirror/autocomplete'

export function editorKeys(){
  // A fast Tab can arrive before CodeMirror finishes querying the schema.
  let pending=false
  return [
    autocompletion({activateOnTyping:true,activateOnTypingDelay:60,interactionDelay:0}),
    Prec.highest(EditorView.domEventHandlers({
      keydown(event,view){
        if(event.key!=='Escape')return false
        pending=false
        view.setTabFocusMode(2000)
        return closeCompletion(view)
      }
    })),
    Prec.highest(keymap.of([
      {key:'ArrowDown',run:moveCompletionSelection(true)},
      {key:'ArrowUp',run:moveCompletionSelection(false)},
      {key:'Tab',run:view=>{
        if(view.state.readOnly)return false
        if(acceptCompletion(view))return true
        const {head,empty}=view.state.selection.main
        if(!empty)return false
        if(!/[\w.]$/.test(view.state.sliceDoc(Math.max(0,head-1),head))){
          view.dispatch(view.state.replaceSelection('  '))
          return true
        }
        pending=true
        if(!completionStatus(view.state))startCompletion(view)
        return true
      }}
    ])),
    EditorView.updateListener.of(({view,state,docChanged,selectionSet})=>{
      if(!pending)return
      if(docChanged||selectionSet||!view.hasFocus){pending=false;return}
      const status=completionStatus(state)
      if(status==='pending')return
      pending=false
      if(status==='active')queueMicrotask(()=>{
        if(view.hasFocus&&view.state===state)acceptCompletion(view)
      })
    })
  ]
}
