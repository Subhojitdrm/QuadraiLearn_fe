import React from 'react';
import { Button, Tag, Typography } from 'antd';
import { ExperimentOutlined, StopOutlined, CalendarOutlined, BarChartOutlined, FormOutlined, AimOutlined, EyeOutlined } from '@ant-design/icons';
import ScoreRing from './ScoreRing';

const { Title, Text } = Typography;

const getScoreColor = (score) => {
  if (score >= 80) return '#52c41a'; // green
  if (score >= 50) return '#faad14'; // yellow
  return '#ff4d4f'; // red
};

export default function TestHistoryCard({ test, onReviewTest }) {
  const score = Math.round(test.score || 0);
  const scoreColor = getScoreColor(score);
  const takenDate = test.taken_at ? new Date(test.taken_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }) : 'N/A';

  return (
    <div className="test-history-card" style={{ '--card-accent-color': scoreColor }}>
      <div className="test-history-card-icon" style={{ background: `${scoreColor}1A`, color: scoreColor }}>
        <ExperimentOutlined />
      </div>
      <div className="test-history-card-details">
        <Title level={5} className="test-history-card-title" ellipsis={{ rows: 1, tooltip: test.topic }}>
          {test.topic}
        </Title>
        <div className="test-history-card-tags">
          <Tag
            icon={<BarChartOutlined />}
            data-tag-type={`complexity-${test.complexity}`}
          >
            {test.complexity}
          </Tag>
          <Tag icon={<CalendarOutlined />}>
            Taken on: {takenDate}
          </Tag>
          <Tag
            icon={<FormOutlined />}
            data-tag-type="questions"
          >
            {test.questionCount} Questions
          </Tag>
          <Tag icon={<AimOutlined />} data-tag-type="purpose">
            {test.purpose}
          </Tag>
        </div>
      </div>
      <div className="test-history-card-score">
        <ScoreRing score={score} scoreColor={scoreColor} />
        <Text type="secondary" style={{ fontSize: 12, fontWeight: 500, marginTop: 4 }}>Score</Text>
      </div>
      <div className="test-history-card-actions">
        {score > 0 ? (
          <Button type="primary" icon={<EyeOutlined />} onClick={() => onReviewTest(test.lastSubmissionId)}>Review</Button>
        ) : (
          <Tag icon={<StopOutlined />} color="default">Left in middle</Tag>
        )}
      </div>
    </div>
  );
}