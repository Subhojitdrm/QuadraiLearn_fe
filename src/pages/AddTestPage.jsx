import React, { useState } from 'react';
import { Form, Input, Select, Button, message, Alert, Typography, Slider, Row, Col, InputNumber, Radio } from 'antd';
import { FileAddOutlined, ExperimentOutlined, CheckCircleOutlined, RedoOutlined } from '@ant-design/icons';
import { useAsync } from '../hooks/useAsync';
import { generateMockTest } from '../gemini';
import WritingAnimation from '../components/WritingAnimation';

const { Title, Paragraph } = Typography;
const { Option } = Select;

export default function AddTestPage({ onTestAdded }) {
  const [form] = Form.useForm();
  const [tokenCost, setTokenCost] = useState(10); // Default token cost
  const [generatedTest, setGeneratedTest] = useState(null); // To store the generated test and questions

  const { run: runGenerate, loading, error } = useAsync(
    async (values) => {
      const result = await generateMockTest({
        ...values,
      });

      if (result && result.testId && result.questions) {
        message.success(`Test "${values.topic}" created successfully!`);
        // Set the result to display the questions view
        setGeneratedTest({ ...result, ...values });
      } else {
        throw new Error('Failed to create the test. The response from the server was incomplete.');
      }
    },
    []
  );

  const onFinish = (values) => {
    runGenerate(values);
  };

  const handleValuesChange = (changedValues, allValues) => {
    const { questionCount, complexity } = allValues;

    // Define complexity multipliers
    const complexityMultipliers = {
      Easy: 0.5,
      Medium: 1,
      Hard: 1.5,
    };

    const multiplier = complexityMultipliers[complexity] || 1;

    // Calculate cost: 1 token per question for Medium complexity
    const cost = Math.ceil(questionCount * multiplier);

    setTokenCost(cost);
  };

  const handleCreateAnother = () => {
    setGeneratedTest(null);
    form.resetFields();
  };

  if (loading) {
    return <WritingAnimation text="Our AI is crafting your custom test..." />;
  }

  return (
    <div className="add-test-page">
      <div className="add-test-header">
        <div className="add-test-header-icon">
          <FileAddOutlined />
        </div>
        <Title level={3} style={{ margin: 0 }}>Create a New Mock Test</Title>
        <Paragraph type="secondary" style={{ margin: '8px 0 0'}}>
          Design a custom mock test by specifying a topic and other parameters. The AI will generate a question set that will be saved to your "My Mock Tests" library.
        </Paragraph>
      </div>

      {generatedTest ? (
        <div className="generated-questions-view">
          <div className="results-header">
            <Title level={4} style={{ margin: 0 }}>
              <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 8 }} />
              Test Created: "{generatedTest.topic}"
            </Title>
            <Button icon={<RedoOutlined />} onClick={handleCreateAnother}>
              Create Another Test
            </Button>
          </div>
          <Paragraph type="secondary">
            This test has been saved to your library. You can take it from the "My Mock Tests" section.
          </Paragraph>
          <div className="question-list-preview">
            {generatedTest.questions.map((q, i) => (
              <div key={i} className="question-item-preview">
                <p><strong>{i + 1}. {q.question}</strong></p>
                <Radio.Group disabled className="custom-radio-group">
                  <Row gutter={[16, 16]}>
                    {q.options.map((opt, j) => (
                      <Col span={12} key={j}>
                        <Radio value={opt} checked={opt === q.answer}>
                          {opt}
                          {opt === q.answer && <CheckCircleOutlined style={{ marginLeft: 8, color: '#52c41a' }} />}
                        </Radio>
                      </Col>
                    ))}
                  </Row>
                </Radio.Group>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <FormRenderer
          form={form}
          onFinish={onFinish}
          onValuesChange={handleValuesChange}
          loading={loading}
          tokenCost={tokenCost}
          error={error}
        />
      )}
    </div>
  );
}

function FormRenderer({ form, onFinish, onValuesChange, loading, tokenCost, error }) {
  return (
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        onValuesChange={onValuesChange}
        initialValues={{
          complexity: 'Medium', // Default complexity
          questionCount: 10,    // Default question count
          purpose: 'Study',
        }}
      >
        <Form.Item
          name="topic"
          label="Test Topic"
          rules={[{ required: true, message: 'Please enter a topic for the test.' }]}
        >
          <Input placeholder="e.g., React Hooks, Quantum Physics, World War II" />
        </Form.Item>

        <Row gutter={24}>
          <Col xs={24} md={12}>
            <Form.Item
              name="complexity"
              label="Complexity"
              rules={[{ required: true, message: 'Please select a complexity level.' }]}
            >
              <Select>
                <Option value="Easy">Easy</Option>
                <Option value="Medium">Medium</Option>
                <Option value="Hard">Hard</Option>
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="purpose"
              label="Purpose"
              rules={[{ required: true, message: 'Please select the purpose of the test.' }]}
            >
              <Select>
                <Option value="Study">Personal Study</Option>
                <Option value="Interview Prep">Interview Preparation</Option>
                <Option value="Exam Prep">Exam Preparation</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item label="Number of Questions">
          <Row align="middle">
            <Col span={18}>
              <Form.Item name="questionCount" noStyle>
                <Slider
                  min={10}
                  max={30}
                  marks={{ 10: '10', 30: '30' }}
                />
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item name="questionCount" noStyle>
                <InputNumber min={10} max={30} style={{ margin: '0 16px' }} />
              </Form.Item>
            </Col>
          </Row>
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} icon={<ExperimentOutlined />}>
            {loading ? 'Generating Test...' : `Generate & Save (${tokenCost} Tokens)`}
          </Button>
        </Form.Item>

        {error && (
          <Form.Item>
            <Alert message="Error" description={error.message} type="error" showIcon />
          </Form.Item>
        )}
      </Form>
  );
}