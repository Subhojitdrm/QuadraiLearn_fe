import React, { useState, useEffect, useMemo } from 'react'
import { Modal, Button, Radio, Space, Spin, Alert, Tag, Progress, notification, Row, Col } from 'antd'
import { CheckCircleOutlined, CloseCircleOutlined, BulbOutlined, ClockCircleOutlined, FormOutlined, ForwardOutlined, RedoOutlined, TrophyOutlined, DownOutlined, FieldTimeOutlined } from '@ant-design/icons';
import { submitMockTest } from '../gemini';
import { useAsyncFn } from '../hooks/useAsync';

export default function MockTestModal({
  open,
  chapter,
  onClose,
  onStartNewTest, // Replaced onGenerate
  testId, // Added testId prop
  loading,
  error,
  questions,
}) {
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(null);
  const [initialDuration, setInitialDuration] = useState(null);
  const [showDetailedResults, setShowDetailedResults] = useState(false);
  const [timeTaken, setTimeTaken] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);

  // Now counts any interaction (answered or skipped)
  const answeredQuestionsCount = useMemo(() => {
    return Object.keys(answers).length;
  }, [answers]);
  const allQuestionsAttempted = answeredQuestionsCount === questions.length && questions.length > 0;

  // Timer logic
  useEffect(() => {
    if (open && questions.length > 0 && !submitted && timeLeft === null) {
      // Set timer duration based on complexity
      const complexity = chapter?.complexity || 'Medium';
      let duration;
      switch (complexity) {
        case 'Easy':
          duration = 30 * 60; // 30 minutes
          break;
        case 'Hard':
          duration = 20 * 60; // 20 minutes
          break;
        default: // Medium
          duration = 25 * 60; // 25 minutes
          break;
      }
      setTimeLeft(duration);
      setInitialDuration(duration);
    }

    if (timeLeft > 0 && !submitted) {
      const timerId = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timerId);
    }

    if (timeLeft === 0 && !submitted) {
      handleSubmit();
    }

    // Reset timer when modal is closed or test is submitted
    if (!open || submitted) {
      setTimeLeft(null);
      setInitialDuration(null);
      setTimeTaken(null);
    }
  }, [open, questions, submitted, timeLeft]);

  // Proctoring features
  useEffect(() => {
    const isTestActive = open && questions.length > 0 && !submitted;

    if (!isTestActive) {
      return;
    }

    // 1. Inactivity timer
    let inactivityTimer;
    const resetInactivityTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        notification.warning({
          message: 'Inactivity Alert',
          description: 'We are watching you. Please remain active during the test.',
        });
      }, 15000); // 15 seconds
    };

    const activityEvents = ['mousemove', 'mousedown', 'keypress'];
    activityEvents.forEach(event => window.addEventListener(event, resetInactivityTimer));
    resetInactivityTimer(); // Start the timer initially

    // 2. Tab switch detection
    const handleVisibilityChange = () => {
      if (document.hidden) {
        notification.error({
          message: 'Warning: Tab Switch Detected',
          description: 'Switching tabs during the test is not allowed and may result in disqualification.',
          duration: 5,
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Cleanup function
    return () => {
      clearTimeout(inactivityTimer);
      activityEvents.forEach(event => window.removeEventListener(event, resetInactivityTimer));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [open, questions, submitted]);

  const handleAnswerChange = (qIndex, answer) => {
    setAnswers((prev) => ({ ...prev, [qIndex]: answer }))
  }

  const handleSkip = (qIndex) => {
    // If already skipped, un-skip it. Otherwise, skip it.
    if (answers[qIndex] === 'skipped') {
      const newAnswers = { ...answers };
      delete newAnswers[qIndex];
      setAnswers(newAnswers);
    } else {
      setAnswers((prev) => ({ ...prev, [qIndex]: 'skipped' }));
    }
  };

  const [submitState, runSubmit] = useAsyncFn(submitMockTest, []);

  const handleSubmit = async () => {
    const answersPayload = Object.entries(answers).map(([qIndex, answer]) => {
      if (answer === 'skipped') return null;
      const question = questions[qIndex];
      const choiceIndex = question.options.indexOf(answer) + 1; // API expects 1-based index
      return { index: parseInt(qIndex, 10) + 1, choiceIndex }; // API expects 1-based index
    }).filter(Boolean); // Remove skipped questions

    const duration = initialDuration - timeLeft;
    setTimeTaken(duration);

    try {
      const result = await runSubmit({
        testId,
        durationSec: duration,
        answers: answersPayload,
      });
      setSubmissionResult(result);
      setScore(result.score); // Use score from backend
      setSubmitted(true);
    } catch (e) {
      notification.error({
        message: 'Submission Failed',
        description: e.message || 'Could not submit your test results. Please try again.',
      });
    }
  };

  const handleRetake = () => {
    // Close the current modal and trigger the new test setup flow
    // in the parent component.
    onClose();
    onStartNewTest();
  }

  const renderLoader = () => (
    <div className="test-loader">
      <div className="test-loader-icon">
        <BulbOutlined />
      </div>
      <h3>Preparing Your Test...</h3>
      <p className="quote">"The expert in anything was once a beginner."</p>
      <Spin />
    </div>
  );

  const renderContent = () => {
    if (loading) {
      return renderLoader();
    }
    if (error) {
      return <Alert message="Error" description="Could not generate the test. Please try again." type="error" showIcon />
    }
    if (submitted) {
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
                {/* ... answer review tags ... */}
              </div>
            ))}</div>
          )}
        </div>
      )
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
                  disabled={answers[i] && answers[i] !== 'skipped'} // Disable if answered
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
      )
    }
    // This state should ideally not be reached with the new flow, but as a fallback:
    return <div style={{ textAlign: 'center', padding: '40px 0' }}>Preparing test environment...</div>
  }

  const formatTime = (seconds) => {
    if (seconds === null) return '';
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const renderFooter = () => (
    <Space className="mock-test-footer">
      {questions.length > 0 && !submitted && <Tag icon={<FormOutlined />}>{answeredQuestionsCount} / {questions.length} Completed</Tag>}
      <Space>
        <Button onClick={onClose} disabled={submitState.loading}>Close</Button>
        {questions.length > 0 && !submitted && <Button type="primary" onClick={handleSubmit} disabled={!allQuestionsAttempted}>Submit Answers</Button>}
        {submitted && <Button type="primary" onClick={handleRetake}>Take Another Test</Button>}
      </Space>
    </Space>
  );

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={900}
      className={`mock-test-modal proctor-active ${submitted ? 'results-mode' : ''}`}
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      title={
        <div className="mock-test-header-internal">
          <div className="mock-test-title">
            <h3>Mock Test: {chapter?.title || ''}</h3>
            <div className="timer-display">
              <ClockCircleOutlined /> {formatTime(timeLeft)}
            </div>
          </div>
          {initialDuration && <Progress percent={((timeLeft / initialDuration) * 100)} showInfo={false} className="timer-progress-bar" />}
        </div>
      }
      footer={renderFooter()}
    >
      {renderContent()}
    </Modal>
  )
}