import React, { useEffect } from 'react';
import { Card, Spin, Alert, Typography, Row, Col, Radio, Tag, Button } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, ArrowLeftOutlined, ReadOutlined } from '@ant-design/icons';
import { useAsync } from '../hooks/useAsync';
import { getMockTestResult } from '../gemini';

const { Title } = Typography;

const AnswerReviewItem = ({ question, index }) => {
  const userAnswer = question.chosen_idx ? question.options[question.chosen_idx - 1] : null;
  const correctAnswer = question.correct_text;
  const isCorrect = question.is_correct;
  const wasSkipped = userAnswer === null;

  let itemClassName = 'question-item review';
  if (wasSkipped) itemClassName += ' skipped';
  else if (isCorrect) itemClassName += ' correct';
  else itemClassName += ' incorrect';

  return (
    <div className={itemClassName}>
      <p><strong>{index + 1}. {question.question}</strong></p>
      <Radio.Group disabled value={userAnswer} className="custom-radio-group">
        <Row gutter={[16, 16]}>
          {(question.options || []).map((opt, j) => {
            const isUserChoice = opt === userAnswer;
            const isCorrectChoice = opt === correctAnswer;
            return (
              <Col span={12} key={j}>
                <Radio value={opt}>
                  {opt}
                  {isCorrectChoice && <CheckCircleOutlined style={{ marginLeft: 8, color: '#52c41a' }} />}
                  {isUserChoice && !isCorrectChoice && <CloseCircleOutlined style={{ marginLeft: 8, color: '#ff4d4f' }} />}
                </Radio>
              </Col>
            );
          })}
        </Row>
      </Radio.Group>
      {!isCorrect && !wasSkipped && (
        <Tag color="green" style={{ marginTop: 12 }}>Correct Answer: {correctAnswer}</Tag>
      )}
    </div>
  );
};

export default function TestReviewPage({ submissionId, onBack }) {
  const { run: fetchResult, data: resultData, loading, error } = useAsync(getMockTestResult);

  useEffect(() => {
    if (submissionId) {
      fetchResult({ submissionId });
    }
  }, [submissionId, fetchResult]);

  const renderContent = () => {
    if (loading) {
      return <div style={{ textAlign: 'center', padding: '48px 0' }}><Spin tip="Loading Results..." size="large" /></div>;
    }
    if (error) {
      return <Alert message="Error" description={error.message} type="error" showIcon />;
    }
    if (!resultData || !resultData.questions) {
      return <Alert message="No data available for this test." type="info" showIcon />;
    }

    return (
      <div className="review-answers" style={{ maxHeight: 'calc(100vh - 200px)' }}>
        {resultData.questions.map((q, i) => (
          <AnswerReviewItem key={i} index={i} question={q} />
        ))}
      </div>
    );
  };

  return (
    <div className="take-test-page">
      <Card>
        <div className="mock-test-header-internal">
          <div className="mock-test-title">
            <Title level={4} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <ReadOutlined />
              Review: {resultData?.submission?.topic || 'Test'}
            </Title>
            <Button icon={<ArrowLeftOutlined />} onClick={onBack}>
              Back to Test History
            </Button>
          </div>
        </div>
        <div className="take-test-body">
          {renderContent()}
        </div>
      </Card>
    </div>
  );
}