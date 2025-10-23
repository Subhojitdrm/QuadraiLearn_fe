import React, { useEffect } from 'react';
import { Typography, Spin, Alert, Empty } from 'antd';
import { AimOutlined } from '@ant-design/icons';
import { useAsync } from '../hooks/useAsync';
import { listTakenMockTests } from '../gemini';
import TestHistoryCard from './TestHistoryCard';

export default function MockTestZone({ onReviewTest }) {
  const { run: fetchHistory, data: takenTests, loading, error } = useAsync(listTakenMockTests);
  
  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const renderList = () => (
    <div className="test-list-section">
      <Typography.Title level={5} style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
        <AimOutlined /> Test History
      </Typography.Title>
      {loading ? <div style={{ textAlign: 'center', padding: '40px 0' }}><Spin tip="Loading History..." /></div> : !takenTests || takenTests.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={"No completed tests yet."} />
      ) : (
        <div className="test-history-list">
          {takenTests.map(test => (
            <TestHistoryCard key={test.id} test={test} onReviewTest={onReviewTest} />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="mock-test-zone light-theme">
      {error ? (
        <Alert message="Error" description={error.message} type="error" showIcon />
      ) : (
        renderList()
      )}
    </div>
  );
}