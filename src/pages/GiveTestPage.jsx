import React, { useEffect, useMemo } from 'react';
import { Typography, Button, Spin, Alert, Empty } from 'antd';
import { PlayCircleOutlined, ExperimentOutlined } from '@ant-design/icons';
import { useAsync } from '../hooks/useAsync';
import { listMockTests, listTakenMockTests } from '../gemini';
import MockTestCard from './MockTestCard';

export default function GiveTestPage({ onTakeTest }) {
  const { run: fetchAllTests, data: allTests, loading: loadingAll, error: errorAll } = useAsync(listMockTests);
  const { run: fetchTakenTests, data: takenTests, loading: loadingTaken, error: errorTaken } = useAsync(listTakenMockTests);

  useEffect(() => {
    fetchAllTests();
    fetchTakenTests();
  }, [fetchAllTests, fetchTakenTests]);

  const untakenTests = useMemo(() => {
    if (!allTests || !takenTests) return [];
    const takenIds = new Set(takenTests.map(t => t.id));
    return allTests.filter(test => !takenIds.has(test.id));
  }, [allTests, takenTests]);

  const loading = loadingAll || loadingTaken;
  const error = errorAll || errorTaken;

  const renderContent = () => {
    if (loading) {
      return <div style={{ textAlign: 'center', padding: '40px 0' }}><Spin tip="Loading Available Tests..." /></div>;
    }

    if (error) {
      return <Alert message="Error" description={error.message} type="error" showIcon />;
    }

    if (untakenTests.length === 0) {
      return <Empty description="No new tests to take. You can create one in the 'Add Test' section." />;
    }

    return (
      <div className="library-grid-container">
        {untakenTests.map((test, index) => (
          <MockTestCard key={test.id} test={test} onTakeTest={onTakeTest} index={index} />
        ))}
      </div>
    );
  };

  return (
    <div className="give-test-page">
        <div className="mock-test-header">
            <Typography.Title level={3} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 12 }}><ExperimentOutlined /> Give a Test</Typography.Title>
        </div>
        {renderContent()}
    </div>
  );
}