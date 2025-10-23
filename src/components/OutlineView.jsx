import React from 'react'
import { Card, Typography, List } from 'antd'

export default function OutlineView({ outline }){
  const chapters = outline?.chapters || []
  return (
    <Card className="asbg-card">
      <Typography.Title level={4} className="asbg-title">Outline</Typography.Title>
      <List
        dataSource={chapters}
        renderItem={(ch,idx)=>(
          <List.Item>
            <div style={{width:'100%'}}>
              <Typography.Text strong>
                {ch?.title?.trim() || `Chapter ${idx+1}`}
              </Typography.Text>
              <List size="small"
                dataSource={Array.isArray(ch?.subsections) ? ch.subsections : []}
                renderItem={(s)=>(<List.Item style={{paddingLeft:0}}>{s}</List.Item>)}
              />
            </div>
          </List.Item>
        )}
      />
    </Card>
  )
}
