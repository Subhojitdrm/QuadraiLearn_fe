import React from 'react'
import { Table, Button, Tag } from 'antd'
import { EditOutlined, LockOutlined, CheckCircleTwoTone } from '@ant-design/icons'

export default function OutlineTable({ outline, chapters, onGenerate }) {
  const data = (outline?.chapters || []).map((ch, i) => ({
    key: i + 1,
    number: i + 1,
    title: ch.title,
    status: chapters[i + 1]?.state || 'locked'
  }))

  const columns = [
    { title: '#', dataIndex: 'number', key: 'num', width: 60 },
    { title: 'Chapter Title', dataIndex: 'title', key: 'title' },
    {
      title: 'Status', key: 'status',
      render: (_, record) => {
        const s = record.status
        if (s === 'done') return <Tag color="green" icon={<CheckCircleTwoTone twoToneColor="#52c41a"/>}>Ready</Tag>
        if (s === 'pending') return <Tag color="blue">Pending</Tag>
        if (s === 'writing') return <Tag color="orange">Writing</Tag>
        return <Tag icon={<LockOutlined />}>Locked</Tag>
      }
    },
    {
      title: 'Action', key: 'action',
      render: (_, record) => {
        const s = record.status
        if (s === 'pending')
          return <Button type="primary" icon={<EditOutlined />} onClick={() => onGenerate(record.number)}>Generate</Button>
        return null
      }
    }
  ]

  return (
    <Table
      columns={columns}
      dataSource={data}
      pagination={false}
      rowClassName="outline-row"
      bordered
    />
  )
}
