import React from 'react';
import { Button, Progress, Tag, Typography, theme } from 'antd';
import { PlayCircleOutlined, ExperimentOutlined, CheckCircleOutlined, BarChartOutlined, FormOutlined, AimOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;
const { useToken } = theme;

const complexityColors = {
  Easy: {
    gradient: 'linear-gradient(135deg, #f6ffed 0%, #e9f8d7 100%)',
    color: '#389e0d',
  },
  Medium: {
    gradient: 'linear-gradient(135deg, #e6f4ff 0%, #dbeeff 100%)',
    color: '#096dd9',
  },
  Hard: {
    gradient: 'linear-gradient(135deg, #fff1f0 0%, #ffeadb 100%)',
    color: '#cf1322',
  },
};

export default function MockTestCard({ test, onTakeTest, onReviewTest, index }) {
  const { token } = useToken();
  const isTaken = test.status === 'completed' || test.score != null;

  const handleAction = () => {
    if (isTaken) {
      // onReviewTest(test); // This can be implemented later
    } else {
      onTakeTest(test);
    }
  };

  const cardStyle = complexityColors[test.complexity] || complexityColors.Medium;

  const animationStyle = {
    animation: `fadeIn 0.5s ease-out forwards`,
    animationDelay: `${index * 75}ms`,
    opacity: 0, // Start hidden
  };

  return (
    <div
      className="mock-test-card-v5"
      style={{ ...animationStyle, '--card-accent-color': cardStyle.color, '--card-bg-gradient': cardStyle.gradient }}
    >
      <div className="mock-test-card-v5-header">
        <div className="mock-test-card-v5-icon">
          <ExperimentOutlined />
        </div>
        <div className="mock-test-card-v5-title-group">
          <Title level={5} className="mock-test-card-v5-title" ellipsis={{ rows: 2, tooltip: test.topic }}>
            {test.topic}
          </Title>
          <Tag icon={<AimOutlined />} data-tag-type="purpose">
            {test.purpose}
          </Tag>
        </div>
      </div>
      <div className="mock-test-card-v5-body">
        <div className="mock-test-card-v4-tags">
          <Tag
            icon={<BarChartOutlined />}
            data-tag-type={`complexity-${test.complexity}`}
          >
            {test.complexity}
          </Tag>
          <Tag
            icon={<FormOutlined />}
            data-tag-type="questions"
          >
            {test.questionCount} Questions
          </Tag>
        </div>
        <Button type="primary" icon={<PlayCircleOutlined />} onClick={handleAction} style={{ marginTop: 'auto' }}>
          {isTaken ? 'Review Test' : 'Start Test'}
        </Button>
        {isTaken && <div className="mock-test-card-v4-taken-overlay"><CheckCircleOutlined /><span>Completed</span></div>}
      </div>
    </div>
  );
}