import React from 'react';
import { Modal, Spin, Alert, Typography, Row, Col, Radio, Tag } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const AnswerReviewItem = ({ question, index }) => {
  // The API provides 1-based indexes, so we adjust for 0-based array access.
  const userAnswer = question.chosen_idx ? question.options[question.chosen_idx - 1] : null;
  const correctAnswer = question.correct_text;

  const isCorrect = question.is_correct;
  const wasSkipped = userAnswer === null;
  let itemClassName = 'question-item review';
  if (wasSkipped) {
    itemClassName += ' skipped';
  } else if (isCorrect) {
    itemClassName += ' correct';
  } else {
    itemClassName += ' incorrect';
  }

  return (
    <div className={itemClassName}>
      <p><strong>{index + 1}. {question.question}</strong></p>
      <Radio.Group disabled value={userAnswer} className="custom-radio-group">
        <Row gutter={[16, 16]}>
          {question.options.map((opt, j) => {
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

export default function TestReviewModal({ open, onClose, loading, error, resultData }) {
  const renderContent = () => {
    if (loading) {
      return <div style={{ textAlign: 'center', padding: '48px 0' }}><Spin tip="Loading Results..." /></div>;
    }
    if (error) {
      return <Alert message="Error" description={error.message} type="error" showIcon />;
    }
    if (!resultData || !resultData.questions) {
      return <Alert message="No data available for this test." type="info" showIcon />;
    }

    // The API response has the user's answer inside each question object.
    return (
      <div className="review-answers">
        {resultData.questions.map((q, i) => (
          <AnswerReviewItem
            key={i}
            index={i}
            question={q}
          />
        ))}
      </div>
    );
  };

  return (
    <Modal open={open} onCancel={onClose} width={900} title={`Review: ${resultData?.submission?.topic || ''}`} footer={null} className="mock-test-modal">
      {renderContent()}
    </Modal>
  );
}