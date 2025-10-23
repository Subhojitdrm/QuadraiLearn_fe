import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Typography, notification, Modal } from 'antd';
import { useAsync, useAsyncFn } from '../hooks/useAsync';
import { generateMockTest, getMockTestQuestions, submitMockTest } from '../gemini';

import MockTestHeader from './MockTestHeader';
import MockTestZone from './MockTestZone';
import NewTestSetupModal from '../components/NewTestSetupModal';
import WritingAnimation from '../components/WritingAnimation';
import { AddTokenPage } from './AddTokenPage';
import { EditProfilePage } from './EditProfilePage';
import { TransactionsPage } from './TransactionsPage';
import TakeTestPage from './TakeTestPage';
import GiveTestPage from './GiveTestPage';
import TestReviewPage from './TestReviewPage';
import AddTestPage from './AddTestPage';
import MockTestPerformance from './MockTestPerformance';
import LoggedOutLibrary from '../components/LoggedOutLibrary';

export default function MockTestPage() {
    const navigate = useNavigate();
    const [activeView, setActiveView] = useState('mock-tests');
    const [setupModalVisible, setSetupModalVisible] = useState(false);
    const [currentTest, setCurrentTest] = useState(null);
    const [currentTestId, setCurrentTestId] = useState(null);
    const [currentSubmissionId, setCurrentSubmissionId] = useState(null);
    const [testQuestions, setTestQuestions] = useState([]);
    const [user, setUser] = useState(null);
    const [modal, contextHolder] = Modal.useModal();

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            setUser(JSON.parse(storedUser));
        }
    }, []);

    const [submitAbandonedState, runSubmitAbandoned] = useAsyncFn(submitMockTest, []);

    useEffect(() => {
        const abandonedTestId = sessionStorage.getItem('activeTestId');
        if (abandonedTestId) {
            sessionStorage.removeItem('activeTestId');
            runSubmitAbandoned({ testId: parseInt(abandonedTestId, 10), durationSec: 0, answers: [] })
                .then(() => {
                    notification.error({
                        message: 'Test Abandoned',
                        description: 'You refreshed the page during a test, so the attempt has been marked as failed.',
                        duration: 7,
                    });
                });
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (activeView === 'taking-test') {
            document.body.classList.add('test-in-progress');
        } else {
            document.body.classList.remove('test-in-progress');
        }
        return () => {
            document.body.classList.remove('test-in-progress');
        };
    }, [activeView]);

    const { run: runTest, loading: testLoading, error: testError } = useAsync(
        async ({ topic, complexity, language, purpose, questionCount }) => {
            const result = await generateMockTest({
                topic,
                complexity,
                language,
                purpose,
                questionCount: 30,
            });
            setCurrentTestId(result.testId);
            setTestQuestions(result.questions);
        },
        []
    );

    const { run: runGetQuestions, loading: getQuestionsLoading, error: getQuestionsError } = useAsync(
        async ({ testId }) => {
            const questions = await getMockTestQuestions({ testId });
            setTestQuestions(questions);
        },
        []
    );

    const handleGenerateTest = (values) => {
        setSetupModalVisible(false);
        setCurrentTest(values);
        setCurrentTestId(null);
        setTestQuestions([]);
        setActiveView('taking-test');
        runTest(values);
    };

    const handleTakeTest = (testConfig) => {
        // This function is triggered when a user clicks "Start Test"
        setCurrentTest(testConfig);
        setCurrentTestId(testConfig.id); // Use the existing test ID
        setTestQuestions([]); // Clear old questions first
        setActiveView('taking-test');
        // Fetch the questions for the selected test
        runGetQuestions({ testId: testConfig.id });
    };

    const handleReviewTest = (submissionId) => {
        // This function is triggered when a user clicks "Review"
        setCurrentSubmissionId(submissionId);
        setActiveView('reviewing-test');
    };

    const handleMenuSelect = (key) => {
        setActiveView(key);
    };

    const handleLogout = () => {
        window.dispatchEvent(new Event('logout'));
    };

    const renderActiveView = () => {
        switch (activeView) {
            case 'taking-test':
                return <TakeTestPage
                    test={currentTest}
                    testId={currentTestId}
                    questions={testQuestions}
                    loading={testLoading || getQuestionsLoading}
                    modal={modal}
                    error={testError || getQuestionsError}
                    onFinishTest={() => setActiveView('give-test')}
                    loadingIndicator={
                        <div style={{ textAlign: 'center', padding: '48px' }}><WritingAnimation text="Our AI is preparing your mock test..." /></div>
                    }
                />;
            case 'reviewing-test':
                return <TestReviewPage
                    submissionId={currentSubmissionId}
                    onBack={() => setActiveView('mock-tests')}
                />;
            case 'mock-tests':
                return <MockTestZone onReviewTest={handleReviewTest} />;
            case 'give-test':
                return <GiveTestPage onTakeTest={handleTakeTest} />;
            case 'add-token':
                return <AddTokenPage />;
            case 'edit-profile':
                return <EditProfilePage onMenuSelect={setActiveView} />;
            case 'transactions':
                return <TransactionsPage />;
            case 'add-test':
                return <AddTestPage onTestAdded={() => setActiveView('mock-tests')} />;
            case 'performance':
              return <MockTestPerformance />;
            default:
                return <MockTestZone />;
        }
    };

    if (!user) {
        return <LoggedOutLibrary />;
    }

    return (
        <>
            <div className="linkedin-layout">
                <aside className="linkedin-sidebar">
                    <MockTestHeader onMenuSelect={handleMenuSelect} onLogout={handleLogout} />
                </aside>
                <main className="linkedin-main-content">
                    <div className="main-content-area sticky-content">
                        {renderActiveView()}
                    </div>
                </main>
            </div>

            <NewTestSetupModal
                open={setupModalVisible}
                onCancel={() => setSetupModalVisible(false)}
                onGenerate={handleGenerateTest}
            />

            {contextHolder}
        </>
    );
}