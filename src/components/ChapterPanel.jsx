import React from 'react'
import { Button, Typography, Space, Tag } from 'antd'
import { CheckCircleTwoTone, ReloadOutlined, EditOutlined } from '@ant-design/icons'

export default function ChapterPanel({ n, chapter, onGenerate }){
  const label = `Chapter ${n}`
  if(chapter?.state==='locked') {
    return <div style={{opacity:.5,padding:'8px 0'}}><Typography.Text>{label} (locked)</Typography.Text></div>
  }
  if(chapter?.state==='pending') {
    return (
      <Space style={{display:'flex',justifyContent:'space-between',padding:'8px 0'}}>
        <Typography.Text strong>{label}</Typography.Text>
        <Button onClick={()=>onGenerate(n)} type="primary">Generate {label}</Button>
      </Space>
    )
  }
  if(chapter?.state==='writing') return <Typography.Text>{label}… generating</Typography.Text>
  if(chapter?.state==='error') {
    return (
      <Space style={{display:'flex',justifyContent:'space-between',padding:'8px 0'}}>
        <Typography.Text type="danger">{label} failed</Typography.Text>
        <Button onClick={()=>onGenerate(n)} icon={<ReloadOutlined/>} danger>Try Again</Button>
      </Space>
    )
  }
  if(chapter?.state==='done') {
    return (
      <Space style={{display:'flex',justifyContent:'space-between',padding:'8px 0'}}>
        <span>
          <Typography.Text strong>{label}</Typography.Text>
          <Tag color="green" style={{marginLeft:8}} icon={<CheckCircleTwoTone twoToneColor="#52c41a" />}>Ready</Tag>
        </span>
        <Button icon={<EditOutlined/>} disabled>Rename (P1)</Button>
      </Space>
    )
  }
  return null
}
