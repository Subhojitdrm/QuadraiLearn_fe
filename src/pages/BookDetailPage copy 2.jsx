import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Typography, Spin, Alert, Button, Tag, Space, message, Progress, Input, Tooltip } from 'antd';
import { ArrowLeftOutlined, ThunderboltOutlined, ReloadOutlined, EyeOutlined, SearchOutlined, CheckCircleOutlined } from '@ant-design/icons';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAsync, useAsyncFn } from '../hooks/useAsync';
import { generateSubsection } from '../gemini';
import { useUser } from './UserContext';

import WritingAnimation from '../components/WritingAnimation';
import './BookDetailPage.css';

// --- Token Deduction API Helper (defined outside component for clarity) ---
const DEDUCTION_COST_PER_SECTION = 2;
const DEDUCTION_API_ENDPOINT = 'https://quadrailearn.quadravise.com/api/tokens/deduct.php';
const DEDUCTION_REASON = 'chapter_generation';
const DEDUCTION_KIND = 'spend';

async function deductTokens({ amount, token, reason, kind }) {
    if (!token) throw new Error('Authentication required for token deduction.');
    
    const response = await fetch(DEDUCTION_API_ENDPOINT, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            amount: amount,
            reason: reason,
            kind: kind
        })
    });

    const result = await response.json();

    if (!response.ok || !result.ok) {
        // Use result.message for specific API error, fallback otherwise
        throw new Error(result.message || 'Token deduction failed.'); 
    }
    
    // FIX: Return the new balance
    return result.balance; 
}
// -------------------------------------------------------------------------------


export default function BookDetailPage() {
  const { bookId: id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [generatedSections, setGeneratedSections] = useState({});
  const [chapterSearchTerm, setChapterSearchTerm] = useState('');
  
  // New state for the two-panel layout
  const [selectedView, setSelectedView] = useState({ type: 'summary' }); // 'summary', 'section', 'chapter'
  const [activeContent, setActiveContent] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [contentTitle, setContentTitle] = useState('');

  // NEW STATE FOR VISUAL FEEDBACK
  const [activeChapterIndex, setActiveChapterIndex] = useState(null);
  const [activeSectionKey, setActiveSectionKey] = useState(null);

  // Assuming useUser provides user object and a refresh method (updateUser)
  const { user, updateUser, fetchAndUpdateTokenBalance } = useUser(); 

  const { run: fetchBook, data: fetchedBook, loading, error } = useAsync(async () => {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Authentication required.');
    const response = await fetch(`https://quadrailearn.quadravise.com/api/books/view.php?id=${id}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.message || 'Failed to fetch book details.');
    if (result.book && result.book.outline) {
      result.book.chapters = result.book.outline;
    }
    if (result.book) {
      localStorage.setItem(`book_${id}`, JSON.stringify(result.book));
    }
    return result.book;
  }, [id]);

  useEffect(() => {
    const cachedBook = localStorage.getItem(`book_${id}`);
    if (cachedBook) {
      setBook(JSON.parse(cachedBook));
    }
    fetchBook();
    fetchAndUpdateTokenBalance(); // Fetch latest token balance
  }, [fetchBook, id]);

  useEffect(() => {
    if (fetchedBook) {
      setBook(fetchedBook);
    }
  }, [fetchedBook]);

  useEffect(() => {
    if (error) {
      const authErrorMessages = ['Authentication required.', 'Invalid token', 'Expired token'];
      if (authErrorMessages.some(msg => error.message.includes(msg))) {
        message.error('Your session has expired. Please log in again.');
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        navigate('/auth');
      }
    }
  }, [error, navigate]);

  useEffect(() => {
    const loadGeneratedContent = async () => {
      if (!book) return;

      // First, check localStorage to quickly update the UI
      const newGeneratedSections = {};
      book.chapters.forEach(chapter => {
        (chapter.sections || []).forEach(section => {
          const key = `content_${book.id}_${chapter.index}_${section}`;
          if (localStorage.getItem(key)) {
            const stateKey = `${chapter.index}-${section}`;
            newGeneratedSections[stateKey] = true;
          }
        });
      });
      setGeneratedSections(newGeneratedSections);

      // Then, sync with the API to get the latest updates
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const response = await fetch(`https://quadrailearn.quadravise.com/api/sections/list.php?bookId=${book.id}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const result = await response.json();
        if (response.ok && result.ok && result.sections) {
          const apiGeneratedSections = {};
          result.sections.forEach(sectionData => {
            const stateKey = `${sectionData.chapter_index}-${sectionData.title}`;
            apiGeneratedSections[stateKey] = true;
          });
          setGeneratedSections(apiGeneratedSections);
        }
      } catch (e) {
        console.error('Could not sync content from library:', e);
      }
    };
    loadGeneratedContent();
  }, [book]);

  const [generateSectionState, runGenerateSection] = useAsyncFn(generateSubsection, []);
  const [saveSectionState, saveSection] = useAsyncFn(async ({ bookData, bookId, chapterIndex, sectionTitle, content }) => {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Authentication required.');
    const chapter = bookData.chapters.find(c => c.index === chapterIndex);
    const sectionIndex = chapter?.sections.indexOf(sectionTitle);
    if (sectionIndex === -1 || !chapter) throw new Error("Could not find the section index to save.");
    const payload = {
      bookId: parseInt(bookId, 10),
      chapterIndex: parseInt(chapterIndex, 10),
      sectionIndex: sectionIndex + 1,
      sectionTitle,
      content,
    };
    const response = await fetch(`https://quadrailearn.quadravise.com/api/sections/save.php`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.message || 'Failed to save section.');
  });

  const getSectionKey = (chapter, sectionTitle) => `${chapter.index}-${sectionTitle}`;

  // -------------------------------------------------------------------
  // Single Section Generation Handler (Used primarily for manual clicks)
  // -------------------------------------------------------------------
  const handleGenerateClick = async (chapter, sectionTitle) => {
    const key = getSectionKey(chapter, sectionTitle);
    const token = localStorage.getItem('token');
    const totalSectionsToGenerate = 1; // Only one section for a single click
    const totalCost = totalSectionsToGenerate * DEDUCTION_COST_PER_SECTION;
    
    if (user?.tokens < totalCost) {
        message.warning(`You need ${totalCost} tokens to generate this section. Current balance: ${user.tokens}.`);
        return;
    }

    setSelectedView({ type: 'section', key: key });
    setContentTitle(`Generating: ${sectionTitle}`);
    setActiveContent('');
    setIsGenerating(true);
    setActiveSectionKey(key); // Set active section key for local spinner
    setActiveChapterIndex(chapter.index); // Disable other controls temporarily

    try {
        // API DEDUCTION CALL FOR SINGLE SECTION GENERATION
        const newBalance = await deductTokens({ 
            amount: totalCost, 
            token: token, 
            reason: DEDUCTION_REASON, 
            kind: DEDUCTION_KIND 
        });
        
        // Update user context with new balance
        updateUser({ ...user, tokens: newBalance });
        message.info(`Deducted ${totalCost} tokens for section generation.`);
      
      // Start generation
      const content = await runGenerateSection({
        topic: book.topic,
        style: book.style,
        level: book.level,
        language: book.language,
        chapter: chapter,
        subsectionTitle: sectionTitle,
      });
      
      if (typeof content === 'string') {
        const storageKey = `content_${book.id}_${chapter.index}_${sectionTitle}`;
        localStorage.setItem(storageKey, content);
        
        await saveSection({
          bookData: book,
          bookId: book.id,
          chapterIndex: chapter.index,
          sectionTitle: sectionTitle,
          content: content,
        });
        
        setGeneratedSections(prev => ({ ...prev, [key]: true }));
        setActiveContent(content);
        setContentTitle(sectionTitle);
        message.success(`Content for "${sectionTitle}" generated and saved.`);

      } else {
        throw new Error('Generated content is not valid.');
      }
    } catch (e) {
      setActiveContent(`Failed to generate content: ${e.message}`);
      message.error(`Failed to generate content: ${e.message}`);
      // If deduction succeeded but generation failed, consider logging or attempting a refund API call here.
    } finally {
      setIsGenerating(false);
      setActiveSectionKey(null); // Clear active section key
      setActiveChapterIndex(null); // Enable chapter buttons
    }
  };

  // -------------------------------------------------------------------
  // Chapter Generation Handler (Sequential Appending with First Section Loader Control)
  // -------------------------------------------------------------------
  const handleGenerateChapter = async (chapter) => {
    const chapterIndex = chapter.index;
    const cleanedChapterTitle = cleanChapterTitle(chapter.title, chapterIndex);
    const sectionsToGenerate = chapter.sections.filter(section => !generatedSections[getSectionKey(chapter, section)]);
    const totalCost = sectionsToGenerate.length * DEDUCTION_COST_PER_SECTION;
    const token = localStorage.getItem('token');

    if (sectionsToGenerate.length === 0) {
        message.info("Chapter is already fully generated. Displaying content.");
        return handleViewChapter(chapter);
    }

    if (user?.tokens < totalCost) {
        message.warning(`You need ${totalCost} tokens to generate the remaining ${sectionsToGenerate.length} sections. Current balance: ${user.tokens}.`);
        return;
    }
    
    setSelectedView({ type: 'chapter', key: chapterIndex });
    setContentTitle(`Chapter ${chapterIndex}: ${cleanedChapterTitle}`);
    setActiveContent(''); 
    setIsGenerating(true); 
    setActiveChapterIndex(chapterIndex); // Disable other chapter buttons

    try {
        // API DEDUCTION CALL FOR CHAPTER GENERATION
        const newBalance = await deductTokens({ 
            amount: totalCost, 
            token: token, 
            reason: DEDUCTION_REASON, 
            kind: DEDUCTION_KIND 
        });
        
        // Update user context with new balance
        updateUser({ ...user, tokens: newBalance });
        message.info(`Deducted ${totalCost} tokens for chapter generation.`);
        
    } catch (e) {
        message.error(`Token deduction failed: ${e.message}. Generation aborted.`);
        setIsGenerating(false);
        setActiveChapterIndex(null);
        return;
    }

    let fullChapterContent = '';
    
    for (let i = 0; i < chapter.sections.length; i++) {
      const sectionTitle = chapter.sections[i];
      const sectionKey = getSectionKey(chapter, sectionTitle);
      const sectionIndex = i + 1;
      
      // Skip already generated sections for generation, but continue the loop for rendering
      if (generatedSections[sectionKey]) {
        // Do nothing, content will be re-rendered below
      } else {
        // GENERATE NEW CONTENT
        try {
          setContentTitle(`Writing: ${sectionTitle} (${sectionIndex} of ${chapter.sections.length})`);
          setActiveSectionKey(sectionKey); // Show spinner next to current section
          
          const content = await runGenerateSection({
            topic: book.topic,
            style: book.style,
            level: book.level,
            language: book.language,
            chapter: chapter,
            subsectionTitle: sectionTitle,
          });
          
          if (typeof content === 'string') {
            // content saving logic
            const storageKey = `content_${book.id}_${chapterIndex}_${sectionTitle}`;
            localStorage.setItem(storageKey, content);

            await saveSection({
              bookData: book,
              bookId: book.id,
              chapterIndex: chapterIndex,
              sectionTitle: sectionTitle,
              content: content,
            });

            setGeneratedSections(prev => ({ ...prev, [sectionKey]: true }));
            
            // --- CRITICAL UX CHANGE: Turn off GLOBAL loader after the FIRST successful section ---
            if (i === 0) {
              setIsGenerating(false); // Global loader off
              message.success(`First section generated! Continuing chapter in the background.`);
            }
          } else {
            throw new Error('Generated content is not valid.');
        }
        } catch (e) {
          // Handle generation failure
          if (i === 0) {
            // If first section fails, stop and show error
            setIsGenerating(false); 
            message.error(`Failed to generate the first section. Generation stopped.`);
            break; 
          } else {
            message.error(`Failed to generate section ${sectionIndex} of Chapter ${chapterIndex}. Skipping.`);
          }
        }
      }
      
      // RENDER STEP: Re-read all generated content and update the UI (after every step/section)
      fullChapterContent = '';
      chapter.sections.forEach((section, idx) => {
        const contentKey = `content_${book.id}_${chapterIndex}_${section}`;
        const content = localStorage.getItem(contentKey);
        const sectionIdx = idx + 1;
        
        if (content) {
          // Clean generated title from content before display
          const titlePattern = new RegExp(`^#+\s*${section.replace(/[.*+?^${}()|[\]\\]/g, '\$&')}\s*\n+`, 'i');
          const cleanedContent = content.replace(titlePattern, '');

          fullChapterContent += `\n\n### ${chapterIndex}.${sectionIdx} ${section}\n\n${cleanedContent}`;
        } 
      });
      setActiveContent(fullChapterContent);
      
      // Update the main content title to show overall progress (only if global loader is off)
      if (!isGenerating) {
        setContentTitle(`Chapter ${chapterIndex}: ${cleanedChapterTitle} (${i + 1}/${chapter.sections.length} Sections Generated)`);
      }
    }

    // Final state cleanup
    setActiveChapterIndex(null); 
    setActiveSectionKey(null); 
    setIsGenerating(false); 
    setContentTitle(`Chapter ${chapterIndex}: ${cleanedChapterTitle} (Generation Finished)`);
    message.info(`Chapter ${chapterIndex} generation process finished!`);
  };

  const handleViewChapter = async (chapter) => {
    let chapterContent = '';
    const chapterIndex = chapter.index;
    setSelectedView({ type: 'chapter', key: chapterIndex });
    setContentTitle(`Chapter ${chapterIndex}: ${cleanChapterTitle(chapter.title, chapterIndex)}`);
    setActiveContent('');
    // No global loading state here

    try {
      (chapter.sections || []).forEach((section, sectionIndex) => {
        const sectionKey = getSectionKey(chapter, section);
        const contentKey = `content_${book.id}_${chapterIndex}_${section}`;
        if (generatedSections[sectionKey]) {
          let content = localStorage.getItem(contentKey);
          if (content && section) {
            // Clean generated title from content before display
            const titlePattern = new RegExp(`^#+\s*${section.replace(/[.*+?^${}()|[\]\\]/g, '\$&')}\s*\n+`, 'i');
            content = content.replace(titlePattern, '');
            
            chapterContent += `\n\n### ${chapterIndex}.${sectionIndex + 1} ${section}\n\n${content}`;
          }
          
        }
      });

      if (chapterContent) {
        setActiveContent(chapterContent);
      } else {
        throw new Error('No generated content found for this chapter.');
      }
    } catch (e) {
      setActiveContent(`### Error\n\nCould not load chapter content: ${e.message}`);
      message.error(e.message);
    } 
  };

  const handleShowContent = async (chapter, sectionTitle) => {
    const key = `content_${book.id}_${chapter.index}_${sectionTitle}`;
    let content = localStorage.getItem(key);
    const sectionKey = getSectionKey(chapter, sectionTitle);

    if (content === null || content === undefined || content === 'undefined') {
      // If content is invalid, regenerate it
      return handleGenerateClick(chapter, sectionTitle);
    }

    // If content is valid, display it
    setSelectedView({ type: 'section', key: sectionKey });
    setContentTitle(sectionTitle);
    const titlePattern = new RegExp(`^#+\s*${sectionTitle.replace(/[.*+?^${}()|[\]\\]/g, '\$&')}\s*\n+`, 'i');
    if (titlePattern.test(content)) {
      content = content.replace(titlePattern, '');
    }
    setActiveContent(content);
  };

  const cleanChapterTitle = (title, index) => {
    return title.replace(new RegExp(`^Chapter ${index}:\s*`, 'i'), '');
  };

  const filteredChapters = (book?.chapters || []).filter(chapter => {
    const cleanedTitle = cleanChapterTitle(chapter.title, chapter.index);
    return cleanedTitle.toLowerCase().includes(chapterSearchTerm.toLowerCase());
  });

  const totalSections = (book?.chapters || []).reduce((count, chapter) => count + (chapter.sections || []).length, 0);
  const completedSections = book ? Object.keys(generatedSections).length : 0;
  const completionPercent = totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0;
  const lastUpdated = book?.updated_at ? new Date(book.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Not updated yet';

  if (loading && !book) {
    return <div className="spinner-container"><Spin size="large" /></div>;
  }

  if (error) {
    return <Alert message="Error" description={error.message} type="error" showIcon />;
  }
  
  // Global flag to disable all chapter generation controls (if ANY chapter is generating)
  const isAnyChapterGenerating = activeChapterIndex !== null;
  
  return (
    <div className="book-detail-layout">
            {/* Left Panel: Table of Contents */}
            <div className="left-panel">
        <div className="toc-header">
          <Typography.Title level={4} style={{ margin: 0 }}>{book?.title}</Typography.Title>
          <Input
            placeholder="Search chapters..."
            prefix={<SearchOutlined />}
            value={chapterSearchTerm}
            onChange={(e) => setChapterSearchTerm(e.target.value)}
            allowClear
          />
        </div>
              <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/library')} className="back-to-library-btn">
                Back to Library
              </Button>
        <div className="toc-body">
          <div
            className={`toc-item summary-link ${selectedView.type === 'summary' ? 'active' : ''}`}
            onClick={() => setSelectedView({ type: 'summary' })}
          >
            Book Summary
          </div>
          {filteredChapters.map((chapter, index) => {
            const chapterKey = chapter.index || index;
            const isAnySectionGenerated = (chapter.sections || []).some(section => generatedSections[getSectionKey(chapter, section)]);
            const isCurrentChapterGenerating = activeChapterIndex === chapterKey;
            
            const sectionsToGenerateCount = chapter.sections.filter(section => !generatedSections[getSectionKey(chapter, section)]).length;
            const totalChapterCost = sectionsToGenerateCount * DEDUCTION_COST_PER_SECTION;
            
            // Disable generate button if all sections are done
            const isChapterFullyGenerated = sectionsToGenerateCount === 0;

            return (
              <div key={chapterKey} className="toc-chapter">
                <div className="toc-chapter-header">
                  <Typography.Text strong>{`Chapter ${chapter.index}: ${cleanChapterTitle(chapter.title, chapter.index)}`}</Typography.Text>
                  {isCurrentChapterGenerating && <Spin size="small" style={{ marginRight: 8 }} />}
                  <Space>
                    <Tooltip title={
                      isChapterFullyGenerated ? "Chapter fully generated" : 
                      user?.tokens < totalChapterCost ? `Not enough tokens. Need ${totalChapterCost}.` : 
                      `Generate remaining ${sectionsToGenerateCount} sections (${totalChapterCost} tokens)`
                    }>
                      <Button 
                        size="small" 
                        type="primary" 
                        ghost onClick={() => handleGenerateChapter(chapter)} 
                        icon={<ThunderboltOutlined />}
                        disabled={user?.tokens < totalChapterCost || isAnyChapterGenerating || isChapterFullyGenerated}> 
                        {isCurrentChapterGenerating ? 'Writing...' : `Generate (${totalChapterCost})`}
                      </Button>
                    </Tooltip>
                    <Button 
                      size="small" 
                      onClick={() => handleViewChapter(chapter)} 
                      icon={<EyeOutlined />} 
                      disabled={!isAnySectionGenerated || isAnyChapterGenerating}> 
                      View
                    </Button>
                  </Space>
                </div>
                <div className="toc-sections">
                  {(chapter.sections || []).map((section) => {
                    const sectionKey = getSectionKey(chapter, section);
                    const isGenerated = !!generatedSections[sectionKey];
                    const isCurrentSectionGenerating = activeSectionKey === sectionKey;
                    
                    return (
                      <div
                        key={sectionKey}
                        className={`toc-item ${selectedView.key === sectionKey ? 'active' : ''}`}
                      >
                        <span 
                          className="toc-item-title" 
                          onClick={() => isGenerated && !isAnyChapterGenerating && handleShowContent(chapter, section)}
                        >
                          {section}
                        </span>
                        <div className="toc-item-actions">
                          {/* The view/generate button logic is enclosed here */}
                          {isGenerated ? (
                              <Button 
                                size="small" 
                                onClick={() => handleShowContent(chapter, section)} 
                                icon={<EyeOutlined />}
                                disabled={isAnyChapterGenerating}> 
                                View
                              </Button>
                            ) : (
                              <Tooltip title={user?.tokens < DEDUCTION_COST_PER_SECTION ? "Not enough tokens" : `Generate this section (${DEDUCTION_COST_PER_SECTION} tokens)`}>
                                <Button 
                                  size="small" 
                                  type="primary" 
                                  onClick={() => handleGenerateClick(chapter, section)} 
                                  icon={isCurrentSectionGenerating ? <Spin size="small" /> : <ThunderboltOutlined />} 
                                  disabled={user?.tokens < DEDUCTION_COST_PER_SECTION || isAnyChapterGenerating || isCurrentSectionGenerating}>
                                  {isCurrentSectionGenerating ? 'Writing' : 'Generate'}
                              </Button>
                              
                            </Tooltip>
                            )
                          }
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          })}
        </div>
            </div>

            {/* Right Panel: Content Display */}
            <div className="right-panel">
        {/* Summary / Stats View (Always show the stats part) */}
        {book && (
          <div className="summary-stats-header">
            <Typography.Title level={2}>{book.title}</Typography.Title>
            <Space wrap style={{ marginBottom: 16 }}>
              <Tag color="blue">{book.topic}</Tag>
              <Tag>{book.level}</Tag>
              <Tag>{book.style}</Tag>
              <Tag color="green">{book.purpose}</Tag>
            </Space>
            <div className="book-stats">
              <div className="stat-item">
                <Typography.Text strong>Progress</Typography.Text>
                <Progress percent={completionPercent} size="small" />
              </div>
              <div className="stat-item">
                <Typography.Text strong>Sections Complete</Typography.Text>
                <Typography.Text>{completedSections} / {totalSections}</Typography.Text>
              </div>
              <div className="stat-item">
                <Typography.Text strong>Last Updated</Typography.Text>
                <Typography.Text>{lastUpdated}</Typography.Text>
              </div>
            </div>
          </div>
        )}
        
        {/* Content / Outline List View (Only visible below the stats header) */}
        <div className="book-content-display">
          {/* 👇 FIX: Added scrolling to the full outline list in summary view */}
          {(selectedView.type === 'summary' || !book) && (
            <div className="summary-view-content">
              <div 
                className="full-outline-list" 
                style={{ 
                    maxHeight: 'calc(137vh - 550px)', 
                    overflowY: 'auto',
                    paddingRight: '15px'
                }}
            >
                <Typography.Title level={4}>Full Outline</Typography.Title>
                <ol>
                  {book?.chapters.map(chapter => (
                    <li key={chapter.index}>
                      <strong>{chapter.title}</strong>
                      <ul>
                        {chapter.sections.map(section => (
                          <li key={section} className={generatedSections[getSectionKey(chapter, section)] ? 'generated-section' : ''}>
                            {section}
                            {generatedSections[getSectionKey(chapter, section)] && <CheckCircleOutlined style={{ color: 'green', marginLeft: 8 }} />}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {/* Section/Chapter View */}
          {(selectedView.type === 'section' || selectedView.type === 'chapter') && (
            <div className="section-view">
              <Typography.Title level={3}>{contentTitle}</Typography.Title>
              
              {/* Show loader ONLY if global isGenerating is true (meaning: first section is loading) */}
              {isGenerating && (
                <div style={{ textAlign: 'center', padding: '48px' }}>
                  <WritingAnimation />
                  <Typography.Text style={{ marginTop: 24, display: 'block' }} type="secondary">
                    Our AI is writing the content, this may take a moment...
                  </Typography.Text>
                </div>
              )}
              
              {/* Show content if available (even if generating in background) */}
              {activeContent && (
                <div 
                  className="markdown-body" 
                  style={{ 
                        maxHeight: 'calc(100vh - 350px)', 
                        overflowY: 'auto',
                        paddingRight: '15px'
                    }}
                >
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeContent}</ReactMarkdown>
              </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}