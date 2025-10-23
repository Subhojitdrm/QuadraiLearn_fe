import React,{useMemo} from 'react'
import { Form, Input, Radio, Button, Tooltip, Select } from 'antd'
import { isTopicAllowed } from '../utils/moderation'

const LANG_OPTIONS = [
  { value: '', label: 'No preference (default English)' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'Bengali', label: 'Bengali' },
  { value: 'Tamil', label: 'Tamil' },
  { value: 'Telugu', label: 'Telugu' },
  { value: 'Marathi', label: 'Marathi' },
  { value: 'Gujarati', label: 'Gujarati' },
  { value: 'Kannada', label: 'Kannada' },
  { value: 'Malayalam', label: 'Malayalam' },
  { value: 'Punjabi', label: 'Punjabi' },
  { value: 'Urdu', label: 'Urdu' },
  { value: 'Spanish', label: 'Spanish' },
  { value: 'French', label: 'French' },
  { value: 'German', label: 'German' }
]

export default function TopicForm({
  topic, setTopic,
  style, setStyle,
  level, setLevel,
  language, setLanguage,
  onGenerate
}){
  const valid = useMemo(
    ()=> topic && topic.length>=3 && topic.length<=120 && style && level && isTopicAllowed(topic),
    [topic,style,level]
  )

  return (
    <Form layout="vertical" onFinish={onGenerate}>
      <Form.Item label="Topic" required
        validateStatus={!topic||topic.length>=3?'':'error'}
        help={topic&&topic.length<3?'3–120 characters.':''}>
        <Tooltip title="E.g., Basics of Neural Networks">
          <Input value={topic} maxLength={120} onChange={e=>setTopic(e.target.value)} />
        </Tooltip>
      </Form.Item>

      <Form.Item label="Style" required>
        <Radio.Group value={style} onChange={e=>setStyle(e.target.value)}>
          <Radio.Button value="Technical">Technical</Radio.Button>
          <Radio.Button value="Historical">Historical</Radio.Button>
          <Radio.Button value="Arts">Arts</Radio.Button>
        </Radio.Group>
      </Form.Item>

      <Form.Item label="Level" required>
        <Radio.Group value={level} onChange={e=>setLevel(e.target.value)}>
          <Radio.Button value="Beginner">Beginner</Radio.Button>
          <Radio.Button value="Advanced">Advanced</Radio.Button>
        </Radio.Group>
      </Form.Item>

      <Form.Item label="Language (optional)">
        <Select
          value={language}
          onChange={setLanguage}
          options={LANG_OPTIONS}
          placeholder="Select language (optional)"
        />
      </Form.Item>

      <Button type="primary" htmlType="submit" disabled={!valid}>Generate Outline</Button>
    </Form>
  )
}
