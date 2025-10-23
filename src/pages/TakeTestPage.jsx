import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Button, Radio, Space, Spin, Alert, Tag, Progress, notification, Row, Col, Typography, Card, Modal } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, BulbOutlined, ClockCircleOutlined, FormOutlined, ForwardOutlined, RedoOutlined, TrophyOutlined, DownOutlined, FieldTimeOutlined, ArrowLeftOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { submitMockTest } from '../gemini';
import { useAsyncFn } from '../hooks/useAsync';
import WritingAnimation from '../components/WritingAnimation';

const { Title, Text } = Typography;

export default function TakeTestPage({
  test,
  onFinishTest,
  testId,
  loading,
  error,
  questions,
  modal,
  loadingIndicator,
}) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(null);
  const [initialDuration, setInitialDuration] = useState(null);
  const [showDetailedResults, setShowDetailedResults] = useState(false);
  const [timeTaken, setTimeTaken] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);

  const answeredQuestionsCount = useMemo(() => Object.keys(answers).length, [answers]);
  const allQuestionsAttempted = answeredQuestionsCount === questions.length && questions.length > 0;

  const [submitState, runSubmit] = useAsyncFn(submitMockTest, []);

  const handleSubmit = useCallback(async () => {
    // Prevent multiple submissions
    if (submitted || submitState.loading) return;

    // Ensure a payload is created for every question, marking unanswered ones as skipped.
    const answersPayload = questions.map((q, i) => {
      const answer = answers[i];
      if (answer && answer !== 'skipped') {
        const choiceIndex = q.options.indexOf(answer) + 1;
        // API expects 1-based index for choice.
        return { index: i + 1, choiceIndex };
      }
      // Mark as skipped/unanswered with choiceIndex 0.
      return { index: i + 1, choiceIndex: 0 };
    });

    const duration = initialDuration - (timeLeft ?? 0);
    setTimeTaken(duration);

    try {
      const result = await runSubmit({ testId, durationSec: duration, answers: answersPayload });
      setSubmissionResult(result);
      setScore(result.score);
      setSubmitted(true);
    } catch (e) {
      notification.error({
        message: 'Submission Failed',
        description: e.message || 'Could not submit your test results. Please try again.',
      });
    }
  }, [answers, initialDuration, questions, runSubmit, submitState.loading, submitted, testId, timeLeft]);

  // Handle refresh: If user refreshes, the test is considered abandoned.
  useEffect(() => {
    if (testId && !submitted) {
      sessionStorage.setItem('activeTestId', testId);
      const handleBeforeUnload = (event) => {
        event.preventDefault();
        event.returnValue = 'Are you sure you want to leave? Your test progress will be lost and the test will be marked as failed.';
      };
      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
        sessionStorage.removeItem('activeTestId');
      };
    }
  }, [testId, submitted]);


  useEffect(() => {
    if (questions.length > 0 && !submitted && timeLeft === null) {
      const complexity = test?.complexity || 'Medium';
      let duration;
      switch (complexity) {
        case 'Easy': duration = 30 * 60; break;
        case 'Hard': duration = 20 * 60; break;
        default: duration = 25 * 60; break;
      }
      setTimeLeft(duration);
      setInitialDuration(duration);
    }

    if (timeLeft > 0 && !submitted) {
      const timerId = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timerId);
    }

    if (timeLeft === 0 && !submitted) {
      notification.info({
        message: "Time's Up!",
        description: 'Your test is being automatically submitted.',
        duration: 5,
      });
      handleSubmit();
    }

    if (submitted) {
      setTimeLeft(null);
      setInitialDuration(null);
    }
  }, [questions, submitted, timeLeft, test, handleSubmit]);

  const handleAnswerChange = (qIndex, answer) => {
    setAnswers((prev) => ({ ...prev, [qIndex]: answer }));
  };

  const handleSkip = (qIndex) => {
    if (answers[qIndex] === 'skipped') {
      const newAnswers = { ...answers };
      delete newAnswers[qIndex];
      setAnswers(newAnswers);
    } else {
      setAnswers((prev) => ({ ...prev, [qIndex]: 'skipped' }));
    }
  };

  const formatTime = (seconds) => {
    if (seconds === null) return '';
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleQuit = () => {
    modal.confirm({
      title: 'Are you sure you want to quit?',
      icon: <ExclamationCircleOutlined />,
      content: 'Your progress will not be saved, and this attempt will be marked as failed.',
      okText: 'Yes, Quit',
      okType: 'danger',
      cancelText: 'No, Continue Test',
      onOk() {
        return new Promise(async (resolve, reject) => {
          // When quitting, create a payload where all answers are marked as skipped.
          const answersPayload = questions.map((q, i) => ({
            index: i + 1,
            choiceIndex: 0, // Mark as skipped/unanswered.
          }));
          try {
            // Directly submit the "all skipped" payload.
            await runSubmit({ testId, durationSec: initialDuration - (timeLeft ?? 0), answers: answersPayload });
            onFinishTest();
            resolve();
          } catch (e) {
            notification.error({ message: 'Failed to quit test', description: e.message });
            reject(e);
          }
        });
      },
    });
  };

  const renderHeader = () => (
    <div className="mock-test-header-internal">
      <div className="mock-test-title">
        <Title level={4} style={{ margin: 0 }}>Mock Test: {test?.topic || ''}</Title>
        {timeLeft !== null && (
          <Space>
            <div className="timer-display"><ClockCircleOutlined /> {formatTime(timeLeft)}</div>
            {submitted ? (
              <Button type="primary" onClick={onFinishTest}>Back to Test List</Button>
            ) : (
              <Button danger onClick={handleQuit}>Quit Test</Button>
            )}
          </Space>
        )}
      </div>
      {initialDuration && <Progress percent={((timeLeft / initialDuration) * 100)} showInfo={false} className="timer-progress-bar" />}
    </div>
  );

  const renderFooter = () => (
    <div className="take-test-footer">
      <Space>
        {questions.length > 0 && !submitted && <Tag icon={<FormOutlined />}>{answeredQuestionsCount} / {questions.length} Completed</Tag>}
      </Space>
      <Space>
        {questions.length > 0 && !submitted && <Button type="primary" size="large" onClick={handleSubmit} disabled={!allQuestionsAttempted} loading={submitState.loading}>Submit Answers</Button>}
      </Space>
    </div>
  );

  const renderContent = () => {
    if (loading) {
      return loadingIndicator || <div style={{ textAlign: 'center', padding: '40px 0' }}><Spin size="large" /></div>;
    }
    if (error) {
      return <Alert message="Error" description={error.message || "Could not load the test. Please try again."} type="error" showIcon />;
    }
    if (submitted && submissionResult) {
      const correctCount = submissionResult?.correctCount ?? 0;
      const wrongCount = submissionResult?.wrongCount ?? 0;
      const attemptedCount = correctCount + wrongCount;
      const skippedCount = questions.length - attemptedCount - (submissionResult?.unansweredCount ?? 0);
      const accuracy = submissionResult?.accuracy ?? 0;
      const scorePercentage = questions.length > 0 ? (score / questions.length) * 100 : 0;

      const improvementTopics = questions
        .filter((q, i) => answers[i] && answers[i] !== 'skipped' && answers[i] !== q.answer)
        .map(q => q.sub_topic)
        .filter(Boolean);

      const uniqueImprovementTopics = [...new Set(improvementTopics)];
      const improvementText = uniqueImprovementTopics.length > 0
        ? `Based on your answers, focus on reviewing these topics: ${uniqueImprovementTopics.join(', ')}.`
        : "Excellent work! You've shown a strong understanding across all topics in this test.";

      return (
        <div className="results-view">
          <div className="results-summary-card">
            <div className="results-score-circle">
              <Progress type="dashboard" percent={scorePercentage < 0 ? 0 : scorePercentage} format={() => `${score.toFixed(2)}`} />
              <div className="score-label">Score / {questions.length}</div>
            </div>
            <div className="results-details">
              <h2 className="results-title">Test Complete!</h2>
              <div className="results-stats">
                <div className="stat-item"><span>{correctCount}</span> Correct</div>
                <div className="stat-item"><span>{wrongCount}</span> Incorrect</div>
                <div className="stat-item"><span>{skippedCount}</span> Skipped</div>
                <div className="stat-item"><span>{accuracy.toFixed(1)}%</span> Accuracy</div>
                {timeTaken !== null && <div className="stat-item time-taken"><span>{formatTime(timeTaken)}</span> Time Taken</div>}
              </div>
              <div className="improvement-area">
                <h4>Improvement Area</h4>
                <p>{improvementText}</p>
              </div>
              <Button type="link" icon={<DownOutlined />} onClick={() => setShowDetailedResults(!showDetailedResults)}>
                {showDetailedResults ? 'Hide Detailed Results' : 'View Detailed Results'}
              </Button>
            </div>
          </div>

          {showDetailedResults && (
            <div className="review-answers">{questions.map((q, i) => (
              <div
                key={i}
                className={`question-item review ${answers[i] === q.answer ? 'correct' : (answers[i] && answers[i] !== 'skipped' ? 'incorrect' : 'skipped')}`}
              >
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
            ))}</div>
          )}
        </div>
      );
    }
    if (questions.length > 0) {
      return (
        <div className="question-list">
          {questions.map((q, i) => (
            <div key={i} className={`question-item ${answers[i] ? 'answered' : ''}`}>
              {answers[i] === 'skipped' ? (
                <Button className="skip-button retry" type="primary" ghost icon={<RedoOutlined />} onClick={() => handleSkip(i)}>
                  Retry
                </Button>
              ) : (
                <Button
                  className="skip-button"
                  type="text"
                  icon={<ForwardOutlined />}
                  onClick={() => handleSkip(i)}
                  disabled={answers[i] && answers[i] !== 'skipped'}
                >
                  Skip
                </Button>
              )}
              <p><strong>{i + 1}. {q.question}</strong></p>
              {answers[i] !== 'skipped' && (
                <Radio.Group className="custom-radio-group" onChange={(e) => handleAnswerChange(i, e.target.value)} value={answers[i]}>
                  <Row gutter={[16, 16]}>
                    {q.options.map((opt, j) => (
                      <Col span={12} key={j}><Radio value={opt}>{opt}</Radio></Col>
                    ))}
                  </Row>
                </Radio.Group>
              )}
            </div>
          ))}
        </div>
      );
    }
    return <div style={{ textAlign: 'center', padding: '40px 0' }}>Preparing test environment...</div>;
  };

  return (
    <div className="take-test-page">
      <Card>
        {renderHeader()}
        <div className="take-test-body">
          {renderContent()}
        </div>
        {renderFooter()}
      </Card>
    </div>
  );
}