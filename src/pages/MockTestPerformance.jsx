import React, { useEffect, useMemo } from 'react';
import { useAsync } from '../hooks/useAsync';
import { listMockTests } from '../gemini';
import { Spin, Alert, Row, Col, Empty, Typography } from 'antd';
import { LineChartOutlined, CheckCircleOutlined, TrophyOutlined } from '@ant-design/icons';
import PerformanceStatCard from './PerformanceStatCard';

export default function MockTestPerformance() {
  const { run: fetchHistory, data: testHistory, loading, error } = useAsync(listMockTests);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const performanceStats = useMemo(() => {
    if (!testHistory || testHistory.length === 0) {
      return { averageScore: 0, testsTaken: 0, highestScore: 0 };
    }

    const totalScore = testHistory.reduce((acc, test) => acc + (parseFloat(test.score) || 0), 0);
    const testsTaken = testHistory.length;
    const averageScore = testsTaken > 0 ? totalScore / testsTaken : 0;
    const highestScore = Math.max(...testHistory.map(test => parseFloat(test.score) || 0));

    return { averageScore, testsTaken, highestScore };
  }, [testHistory]);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '40px 0' }}><Spin tip="Loading Performance Data..." size="large" /></div>;
  }

  if (error) {
    return <Alert message="Error" description={error.message} type="error" showIcon />;
  }

  if (!testHistory || testHistory.length === 0) {
    return <Empty description="No performance data available. Take a mock test to see your stats!" />;
  }

  return (
    <div className="performance-page">
      <Typography.Title level={3} style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: 12 }}><LineChartOutlined /> Performance Overview</Typography.Title>
      <Row gutter={[24, 24]}>
        <Col xs={24} sm={8}>
          <PerformanceStatCard
            title="Average Score"
            value={performanceStats.averageScore}
            precision={2}
            prefix={<CheckCircleOutlined />}
            suffix="%"
          />
        </Col>
        <Col xs={24} sm={8}>
          <PerformanceStatCard
            title="Tests Taken"
            value={performanceStats.testsTaken}
            prefix={<CheckCircleOutlined />}
          />
        </Col>
        <Col xs={24} sm={8}>
          <PerformanceStatCard
            title="Highest Score"
            value={performanceStats.highestScore}
            precision={2} prefix={<TrophyOutlined />}
            suffix="%" />
        </Col>
      </Row>
    </div>
  );
}