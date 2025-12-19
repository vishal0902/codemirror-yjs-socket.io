import { useEffect, useRef } from "react"
import * as Y from "yjs"
import { EditorState } from "@codemirror/state"
import { EditorView } from "@codemirror/view"
import { javascript } from "@codemirror/lang-javascript"
import { yCollab } from "y-codemirror.next"
import { socket } from "./socket"
import { basicSetup } from "codemirror"
import { oneDarkTheme } from "@codemirror/theme-one-dark"
import { keymap } from "@codemirror/view"
import { indentWithTab } from "@codemirror/commands"
import { defaultKeymap } from "@codemirror/commands"
import { useState } from "react"

export default function Editor({ roomId }) {
  
  const [code, setCode] = useState()
  
  const editorRef = useRef(null)

  useEffect(() => {
    // 1️⃣ Create Yjs document
    const ydoc = new Y.Doc()

    // 2️⃣ Shared text type
    const yText = ydoc.getText("code")

    // 3️⃣ Join socket room
    socket.emit("join-room", roomId)

    // 4️⃣ Send local updates
    ydoc.on("update", (update) => {
      setCode(yText.toString())
      
      if (origin !== "remote") {
        socket.emit("yjs-update", {
        roomId,
        update: Array.from(update) // serialize safely
      })
    }
    })


    // 5️⃣ Receive remote updates
    // socket.on("yjs-update", update => {
    //   Y.applyUpdate(ydoc, new Uint8Array(update),"remote")
    //   // Y.applyUpdate(ydoc, new Uint8Array(update))
    // })



    // Receive full document state on join
    socket.on("yjs-sync", state => {
      Y.applyUpdate(ydoc, new Uint8Array(state), "remote")
    })

    // Receive incremental updates
    socket.on("yjs-update", update => {
      Y.applyUpdate(ydoc, new Uint8Array(update), "remote")
    })

    // Send only LOCAL updates
    ydoc.on("update", (update, origin) => {
      if (origin !== "remote") {
        socket.emit("yjs-update", {
          roomId,
          update: Array.from(update)
        })
      }
    })

    


    // 6️⃣ CodeMirror state
    
    const state = EditorState.create({
      doc: yText.toString(),
      extensions: [
        basicSetup,
        keymap.of([defaultKeymap,indentWithTab]),
        javascript(),
        yCollab(yText)
      ]
    })

    // 7️⃣ Editor view
    const view = new EditorView({
      state,
      parent: editorRef.current
    })

    return () => {
      socket.off("yjs-update")
      view.destroy()
      ydoc.destroy()
    }
  }, [roomId])

  return (<div>
          <div ref={editorRef} style={{ minHeight: "90vh", width: "100vw", fontSize:"20px" }} />
          <h2 style={{minHeight:"10vh"}}>{code}</h2>
  </div>)
}
