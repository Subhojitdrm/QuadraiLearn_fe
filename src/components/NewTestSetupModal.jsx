import React from 'react';
import { Modal, Form, Input, Radio, Button, Select } from 'antd';
import { EditOutlined, ThunderboltOutlined, RocketOutlined, LaptopOutlined, ExperimentOutlined } from '@ant-design/icons';

const LANG_OPTIONS = [
  { value: '', label: 'English (Default)' },
  { value: 'Arabic', label: 'Arabic' },
  { value: 'Bengali', label: 'Bengali' },
  { value: 'Chinese (Simplified)', label: 'Chinese (Simplified)' },
  { value: 'Chinese (Traditional)', label: 'Chinese (Traditional)' },
  { value: 'Dutch', label: 'Dutch' },
  { value: 'French', label: 'French' },
  { value: 'German', label: 'German' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'Indonesian', label: 'Indonesian' },
  { value: 'Italian', label: 'Italian' },
  { value: 'Japanese', label: 'Japanese' },
  { value: 'Korean', label: 'Korean' },
  { value: 'Polish', label: 'Polish' },
  { value: 'Portuguese', label: 'Portuguese' },
  { value: 'Russian', label: 'Russian' },
  { value: 'Spanish', label: 'Spanish' },
  { value: 'Tamil', label: 'Tamil' },
  { value: 'Telugu', label: 'Telugu' },
  { value: 'Thai', label: 'Thai' },
  { value: 'Turkish', label: 'Turkish' },
  { value: 'Vietnamese', label: 'Vietnamese' },
];

const PURPOSE_OPTIONS = [
  { value: 'Knowledge Test', label: 'Knowledge Test' },
  { value: 'Board Exam', label: 'Board Exam Preparation' },
  { value: 'Govt Competitive Exam', label: 'Competitive Exam Practice' },
  { value: 'Interview', label: 'Interview Preparation' },
];

export default function NewTestSetupModal({ open, onCancel, onGenerate }) {
  const [form] = Form.useForm();

  const handleGenerate = () => {
    form.validateFields().then(values => {
      onGenerate(values);
      form.resetFields();
    });
  };

  return (
    <Modal
      title={null}
      open={open}
      onCancel={onCancel}
      footer={null}
      className="creative-modal"
      closable={false}
    >
      <div className="creative-modal-header">
        <div className="creative-modal-icon"><EditOutlined /></div>
        <h2>New Mock Test</h2>
        <p>Enter a topic and choose the complexity to generate a new test.</p>
      </div>
      <Form form={form} layout="vertical" name="test_setup" className="creative-modal-form">
        <Form.Item name="topic" label="Test Topic" rules={[{ required: true, message: 'Please enter a topic!' }]}>
          <Input size="large" placeholder="e.g., Advanced React Patterns" />
        </Form.Item>
        <Form.Item name="purpose" label="Test Purpose" initialValue="Knowledge Test">
          <Select options={PURPOSE_OPTIONS} />
        </Form.Item>
        <Form.Item name="language" label="Language" initialValue="">
          <Select
            showSearch
            options={LANG_OPTIONS}
            placeholder="Search or select a language"
            filterOption={(input, option) =>
              (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
          />
        </Form.Item>
        <Form.Item name="complexity" label="Complexity" initialValue="Medium">
          <Radio.Group className="complexity-radio-group">
            <Radio.Button value="Easy"><RocketOutlined /> Easy</Radio.Button>
            <Radio.Button value="Medium"><LaptopOutlined /> Medium</Radio.Button>
            <Radio.Button value="Hard"><ExperimentOutlined /> Hard</Radio.Button>
          </Radio.Group>
        </Form.Item>
        <Form.Item>
          <Button type="primary" size="large" block onClick={handleGenerate} icon={<ThunderboltOutlined />}>
            Generate Test
          </Button>
        </Form.Item>
      </Form>
    </Modal >
  );
}