import React, { useMemo, useState, useEffect, useCallback } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, Typography, Alert, Button, message, Modal } from 'antd'
import { BookOutlined } from '@ant-design/icons';
import NeoConsole from '../components/NeoConsole'
import OutlineBoard from '../components/OutlineBoard'
import OnboardingSteps from './OnboardingSteps';
import WritingAnimation from '../components/WritingAnimation'
import { generateOutline, generateSubsection } from '../gemini';
import { useAsync } from '../hooks/useAsync'
import { useTokens } from '../context/TokenContext';

// Custom hook to get window size for responsive design
const useWindowSize = () => {
  const [size, setSize] = useState([window.innerWidth, window.innerHeight]);
  useEffect(() => {
    const handleResize = () => setSize([window.innerWidth, window.innerHeight]);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return size;
};

export default function GeneratorPage({ isModal = false, onSaveSuccess }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialTopic = searchParams.get('topic') || '';

  const { balance, spendTokens, costs } = useTokens();

  // ===== Form state (left console) =====
  const [topic, setTopic] = useState(initialTopic);
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      return JSON.parse(storedUser);
    }
    return null;
  });
  const [style, setStyle] = useState('Technical') 
  const [purpose, setPurpose] = useState('Study') 
  const [level, setLevel] = useState('Beginner')
  const [language, setLanguage] = useState('')
  const [board, setBoard] = useState(''); 
  const [className, setClassName] = useState(''); 
  const [examName, setExamName] = useState(''); 

  // 👇 NEW STATE VARIABLES ADDED AND INITIALIZED
  const [audience, setAudience] = useState('School Academic'); // Default audience
  const [department, setDepartment] = useState(''); // For college students
  const [govType, setGovType] = useState(''); // Central or State for Govt Exam
  const [stateName, setStateName] = useState(''); // For State Board/State Exam
  const [techGoal, setTechGoal] = useState(''); // For Tech Professionals
  const [videoDuration, setVideoDuration] = useState(''); // For Content Creators


  // ===== Outline + chapters state =====
  const [outline, setOutline] = useState(null)
  // chapters map: { [n]: { state: 'pending'|'writing'|'done', title?, content? } }
  const [chapters, setChapters] = useState({})

  const [loginModalVisible, setLoginModalVisible] = useState(false);

  // ===== Auto-save Draft Logic =====
  const draftKey = useMemo(() => {
    // Use a single draft key per user for simplicity.
    return user ? `draft_${user.id}` : null;
  }, [user]);

  // Effect to load draft when user is identified
  useEffect(() => {
    if (draftKey) {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft && !outline) { // Only load if there's no outline in state
        try {
          const draftData = JSON.parse(savedDraft);
          message.success(`Loaded saved draft for "${draftData.topic}".`);
            
          // Load existing fields
          setTopic(draftData.topic);
          setStyle(draftData.style);
          setPurpose(draftData.purpose || 'Study');
          setLevel(draftData.level);
          setLanguage(draftData.language);
          setBoard(draftData.board || '');
          setClassName(draftData.className || '');
          setExamName(draftData.examName || '');
          
          // Load new fields (with defaults for old drafts)
          setAudience(draftData.audience || 'School Academic');
          setDepartment(draftData.department || '');
          setGovType(draftData.govType || '');
          setStateName(draftData.stateName || '');
          setTechGoal(draftData.techGoal || '');
          setVideoDuration(draftData.videoDuration || '');
          
          setOutline(draftData.outline);
          setChapters(draftData.chapters);
        } catch (e) {
          console.error("Failed to parse draft from localStorage", e);
          localStorage.removeItem(draftKey);
        }
      }
    }
  }, [draftKey, outline]); // Depend on draftKey and outline to prevent re-loading

  // Effect to auto-save draft whenever outline or chapters change
  useEffect(() => {
    if (draftKey && outline && purpose) {
      const draftData = { 
        topic, style, purpose, level, language, 
        board, className, examName, 
        // 👇 SAVE NEW FIELDS TO DRAFT
        audience, department, govType, stateName, techGoal, videoDuration,
        outline, chapters, timestamp: Date.now() 
      };
      localStorage.setItem(draftKey, JSON.stringify(draftData));
    }
  }, [
    draftKey, topic, style, purpose, level, language, board, className, examName, 
    // 👇 DEPEND ON NEW FIELDS TO TRIGGER SAVE
    audience, department, govType, stateName, techGoal, videoDuration,
    outline, chapters
  ]); 

  const clearDraft = () => {
    if (draftKey) localStorage.removeItem(draftKey);
    window.location.reload(); // Easiest way to reset the page state
  };

  const isDraft = !!(draftKey && localStorage.getItem(draftKey));

  // ===== Outline: Architect =====
  const { run: architect, loading: olLoading, error: olError } = useAsync(
    async () => {
      // Pass ALL relevant fields to the AI function
      const rawOutline = await generateOutline({ 
        topic, style, purpose, level, language, 
        board, className, examName, 
        // 👇 PASS NEW FIELDS
        audience, department, govType, stateName, techGoal, videoDuration,
        aiProvider: 'Gemini' 
      });

      // Clean and parse the JSON response
      let outlineData = rawOutline;
      if (typeof rawOutline === 'string') {
        const jsonString = rawOutline.replace(/^```json\n/, '').replace(/\n```$/, '');
        outlineData = JSON.parse(jsonString);
      }

      setOutline(outlineData);

      // initialize all chapters to pending (show all, not just 3)
      const nextChapters = {};
      outlineData.chapters.forEach((_, idx) => {
        nextChapters[idx + 1] = { state: 'pending' };
      });
      setChapters(nextChapters);
    },
    [
      topic, style, purpose, level, language, board, className, examName,
      // 👇 DEPEND ON NEW FIELDS
      audience, department, govType, stateName, techGoal, videoDuration
    ]
  )

  const handleArchitect = () => {
    if (!user) {
      setLoginModalVisible(true);
      return;
    }

    architect();
  };

  const handleGenerateOneChapter = async (chapterIndex) => {
    if (!outline || !outline.chapters[chapterIndex - 1]) {
      message.error('Invalid chapter index or outline not generated yet.');
      return;
    }

    const chapter = outline.chapters[chapterIndex - 1];
    setChapters(prev => ({ ...prev, [chapterIndex]: { ...prev[chapterIndex], state: 'writing' } }));

    try {
      let fullChapterContent = ``;
      for (const subsectionTitle of chapter.subsections) {
        const subsectionContent = await generateSubsection({
          topic,
          style,
          level,
          language,
          chapter,
          subsectionTitle,
          purpose,
        });
        fullChapterContent += subsectionContent + '\n\n';
      }

      setChapters(prev => ({
        ...prev,
        [chapterIndex]: {
          ...prev[chapterIndex],
          state: 'done',
          content: fullChapterContent,
          title: chapter.title,
        }
      }));
      message.success(`Chapter ${chapterIndex} generated successfully!`);
    } catch (error) {
      console.error('Failed to generate chapter:', error);
      message.error(`Failed to generate chapter ${chapterIndex}. See console for details.`);
      setChapters(prev => ({ ...prev, [chapterIndex]: { ...prev[chapterIndex], state: 'error' } }));
    }
  };

  const { run: saveBook, loading: saveLoading, error: saveError } = useAsync(async () => {
    const cost = costs.book.amount;
    if (balance < cost) {
      Modal.error({
        title: "Insufficient Tokens",
        content: `You need ${cost} tokens to create a book, but you only have ${balance}. Please purchase more tokens.`,        okText: "Add Tokens",
        onOk: () => navigate('/add-token'),
      });
      return;
    }

    const { ok } = spendTokens(cost, { label: `Created book: ${topic}` });
    if (!ok) {
      message.error("An unexpected error occurred with your token balance. Please try again.");
      return;
    }

    const token = localStorage.getItem('token');
    if (!token || !outline) {
      message.error('You must be logged in and have an outline to save a book.');
      return;
    }

    // Include ALL relevant state fields in the payload for API storage
    const payload = {
      title: `${topic} - ${level}`,
      topic,
      style,
      purpose,
      level,
      language: language || 'English',
      board,
      className,
      examName,
      // 👇 ADD NEW FIELDS TO PAYLOAD
      audience,
      department,
      govType,
      stateName,
      techGoal,
      videoDuration,
      outline: outline.chapters.map((ch, i) => ({ index: i + 1, title: ch.title, sections: ch.subsections })),
      // chapters: chapters,
    };

    const response = await fetch('https://quadrailearn.quadravise.com/api/books/save.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok || !result.ok) {
      throw new Error(result.message || 'Failed to save the book.');
    }

    // On success, clear the draft and navigate
    if (draftKey) {
      localStorage.removeItem(draftKey);
      localStorage.removeItem('cached_books'); // Invalidate book cache
    }
    message.success('Book saved to your library!');

    // Try to determine the newly created book's ID from different possible response shapes
    const possibleIds = [
      result.bookId,
      result.book_id,
      result.id,
      result.book?.id,
      result.book?.bookId,
      result.book?.book_id,
      result.data?.bookId,
      result.data?.book_id,
      result.data?.id,
      result.data?.book?.id,
    ];
    const rawBookId = possibleIds.find((value) => value !== undefined && value !== null && `${value}`.trim() !== '');
    const newBookId = rawBookId !== undefined ? String(rawBookId) : null;

    if (newBookId && result.book) {
      // Cache the freshly created book so the detail page has instant data
      localStorage.setItem(`book_${newBookId}`, JSON.stringify(result.book));
    }

    if (isModal && onSaveSuccess) {
      // Pass the new book's ID to the success handler
      onSaveSuccess({ newBookId });
    } else if (newBookId) {
      // If not in a modal, navigate directly to the new book's detail page
      navigate(`/book/${newBookId}`);
    } else {
      navigate('/library');
    }
  }, [
    draftKey, topic, style, level, language, outline, chapters, navigate, purpose, board, className, examName,
    // 👇 DEPEND ON NEW FIELDS
    audience, department, govType, stateName, techGoal, videoDuration
  ]);

  // Effect to handle session timeouts from API calls
  useEffect(() => {
    const anyError = olError || saveError;
    if (anyError) {
      const authErrorMessages = ['Authentication required.', 'Invalid token', 'Expired token'];
      if (authErrorMessages.some(msg => anyError.message.includes(msg))) {
        message.error('Your session has expired. Please log in again.');
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        navigate('/auth');
      }
    }
  }, [olError, saveError, navigate]);

  const [windowWidth] = useWindowSize();
  const isMobile = windowWidth < 768;
  const [helpVisible, setHelpVisible] = useState(false);
  const showMobileWizard = isMobile && !outline;

  return (
    <>
      {showMobileWizard && (
        <div className="create-book-mobile-screen">
          <NeoConsole
            topic={topic}
            setTopic={setTopic}
            style={style}
            setStyle={setStyle}
            purpose={purpose}
            setPurpose={setPurpose}
            board={board}
            setBoard={setBoard}
            className={className}
            setClassName={setClassName}
            examName={examName}
            setExamName={setExamName}
            level={level}
            setLevel={setLevel}
            language={language}
            setLanguage={setLanguage}
            onArchitect={handleArchitect}
            disabled={olLoading || !!outline}
            onShowHelp={() => setHelpVisible(true)}
            variant="mobile"
            isLoading={olLoading}
            // 👇 PASS NEW PROPS
            audience={audience} setAudience={setAudience}
            department={department} setDepartment={setDepartment}
            govType={govType} setGovType={setGovType}
            stateName={stateName} setStateName={setStateName}
            techGoal={techGoal} setTechGoal={setTechGoal}
            videoDuration={videoDuration} setVideoDuration={setVideoDuration}
          />
        </div>
      )}
      {!showMobileWizard && (
      <div className="container gen-grid">
        {/* LEFT: Dark console */}
        {(!isMobile || !outline) && (
        <Card styles={{ body: { padding: 0 } }}>
          <NeoConsole
              topic={topic}
              setTopic={setTopic}
              style={style}
              setStyle={setStyle}
              purpose={purpose}
              setPurpose={setPurpose}
              board={board}
              setBoard={setBoard}
              className={className}
              setClassName={setClassName}
              examName={examName}
              setExamName={setExamName}
              level={level}
              setLevel={setLevel}
              language={language}
            setLanguage={setLanguage}
            onArchitect={handleArchitect}
            disabled={olLoading || !!outline}
            onShowHelp={() => setHelpVisible(true)}
            isLoading={olLoading}
            // 👇 PASS NEW PROPS
            audience={audience} setAudience={setAudience}
            department={department} setDepartment={setDepartment}
            govType={govType} setGovType={setGovType}
            stateName={stateName} setStateName={setStateName}
            techGoal={techGoal} setTechGoal={setTechGoal}
            videoDuration={videoDuration} setVideoDuration={setVideoDuration}
          />
        </Card>
        )}

        {/* RIGHT: Outline board & generation controls */}
        <div>
          {(!isMobile || outline) && (
            isMobile ? (
              <div className="outline-mobile-screen">
                {olError ? (
                  <Alert
                    style={{ marginTop: 12 }}
                    type="warning"
                    showIcon
                    message={olError?.message || "Outline couldn't be created. Try again."}
                    description={olError?.message || 'An unknown error occurred. Please check your connection and try again.'}
                    action={<Button size="small" type="primary" onClick={architect}>Try Again</Button>}
                  />
                ) : olLoading ? (
                  <div style={{ textAlign: 'center', padding: '48px 0' }}>
                    <WritingAnimation />
                    <Typography.Title level={4} style={{ marginTop: 24 }}>Creating Chapters...</Typography.Title>
                  </div>
                ) : !outline ? null : (
                  <OutlineBoard
                    outline={outline}
                    chapters={chapters}
                    onGenerateOne={handleGenerateOneChapter}
                    onSaveBook={saveBook}
                    saveLoading={saveLoading}
                    isDraft={isDraft}
                    onClearDraft={clearDraft}
                    isModal={isModal}
                    isMobile
                  />
                )}
                {outline && saveError && (
                  <Alert
                    style={{ marginTop: 12 }}
                    type="error"
                    showIcon
                    message="Failed to Save Book"
                    description={saveError.message}
                  />
                )}
              </div>
            ) : (
              <Card styles={{ body: { padding: 0 } }}>
                {olError ? (
                  <Alert
                    style={{ marginTop: 12 }}
                    type="warning"
                    showIcon
                    message={olError?.message || "Outline couldn't be created. Try again."}
                    description={olError?.message || 'An unknown error occurred. Please check your connection and try again.'}
                    action={<Button size="small" type="primary" onClick={architect}>Try Again</Button>}
                  />
                ) : olLoading ? (
                  <div style={{ textAlign: 'center', padding: '48px 0' }}>
                    <WritingAnimation />
                    <Typography.Title level={4} style={{ marginTop: 24 }}>Creating Chapters...</Typography.Title>
                  </div>
                ) : !outline ? null : null}

                {outline && (
                  <>
                    <OutlineBoard
                      outline={outline}
                      chapters={chapters}
                      onGenerateOne={handleGenerateOneChapter}
                      onSaveBook={saveBook}
                      saveLoading={saveLoading}
                      isDraft={isDraft}
                      onClearDraft={clearDraft}
                      isModal={isModal}
                    />
                    {saveError && (
                      <Alert
                        style={{ marginTop: 12 }}
                        type="error"
                        showIcon
                        message="Failed to Save Book"
                        description={saveError.message}
                      />
                    )}
                  </>
                )}
              </Card>
            )
          )}
        </div>
      </div>
      )}

      <Modal
        open={loginModalVisible}
        onCancel={() => setLoginModalVisible(false)}
        centered
        width={isMobile ? '90%' : 480}
        footer={null}
        className="login-required-modal"
        closable={true}
      >
        <div className="login-modal-content text-center">
          <div className="login-modal-icon"><BookOutlined /></div>
          <Typography.Title level={3} style={{ marginBottom: 8 }}>
            Unlock Full Access
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 24 }}>
            Create an account to save your books, track your progress, and access your personal library.
          </Typography.Paragraph>
          <Button
            type="primary"
            size="large"
            block
            onClick={() => navigate('/auth')}
           >
            Login / Register
          </Button>
        </div>
      </Modal>

      {/* Mobile-only help modal for steps */}
      <Modal
        open={helpVisible}
        onCancel={() => setHelpVisible(false)}
        footer={null}
        className="help-steps-modal"
        width={isMobile ? '100vw' : 560}
        style={isMobile ? { top: 0, padding: 0 } : {}}
        bodyStyle={isMobile ? { padding: 0 } : {}}
        closeIcon={<span className="modal-close-icon">×</span>}
      >
        <div className="help-steps-modal__body">
          {isMobile && (
            <button
              type="button"
              className="help-steps-modal__mobile-close"
              onClick={() => setHelpVisible(false)}
              aria-label="Close help"
            >
              ×
            </button>
          )}
          <OnboardingSteps />
        </div>
      </Modal>
    </>
  )
}