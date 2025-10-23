import React from 'react'
import './writing.css'
export default function WritingAnimation({ text = 'Writing chapter…' }){ return (<div className="pen-writing">
  <div className="pen-tip"></div><div className="pen-body"></div><div className="pen-ink"></div>
  <div className="pen-shadow"></div><p className="writing-text">{text}</p></div>)}
