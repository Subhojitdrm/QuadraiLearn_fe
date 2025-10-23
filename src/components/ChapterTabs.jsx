import React, { useMemo } from 'react'
import { Tabs } from 'antd'
import BookViewer from './BookViewer'

export default function ChapterTabs({ topic, chaptersMap }) {
  // chaptersMap: { [n]: { state, title, content } }
  const finished = useMemo(() => {
    const arr = Object.keys(chaptersMap)
      .map(k => parseInt(k,10))
      .sort((a,b)=>a-b)
      .filter(n => chaptersMap[n]?.state === 'done')
      .map(n => ({ title: chaptersMap[n].title || `Chapter ${n}`, content: chaptersMap[n].content || '' }))
    return arr
  }, [chaptersMap])

  const items = [
    {
      key: 'all',
      label: 'All Chapters',
      children: <BookViewer title={topic || 'Your Mini-Book'} chapters={finished} />
    },
    ...Object.keys(chaptersMap)
      .map(k => parseInt(k,10))
      .sort((a,b)=>a-b)
      .filter(n => chaptersMap[n]?.state === 'done')
      .map(n => ({
        key: `ch-${n}`,
        label: `Chapter ${n}`,
        children: <BookViewer title={chaptersMap[n].title || `Chapter ${n}`} chapters={[{ title: chaptersMap[n].title || `Chapter ${n}`, content: chaptersMap[n].content || '' }]} />
      }))
  ]

  return <Tabs defaultActiveKey="all" items={items} />
}
