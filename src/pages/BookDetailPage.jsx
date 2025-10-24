import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Typography, Spin, Alert, Button, Tag, Space, message, Progress, Input, Tooltip } from 'antd';
import { ArrowLeftOutlined, ThunderboltOutlined, EyeOutlined, DownloadOutlined, SearchOutlined, CheckCircleOutlined } from '@ant-design/icons';
import ReactMarkdown from 'react-markdown';
import html2pdf from 'html2pdf.js';
import remarkGfm from 'remark-gfm';
import { useAsync, useAsyncFn } from '../hooks/useAsync';
import { generateSubsection } from '../gemini';
import { useUser } from './UserContext';

import WritingAnimation from '../components/WritingAnimation';
import './BookDetailPage.css';

// --- Token Deduction API Helper ---
const DEDUCTION_COST_PER_SECTION = 2;
const DEDUCTION_API_ENDPOINT = 'https://quadrailearn.quadravise.com/api/tokens/deduct.php';
const DEDUCTION_REASON = 'chapter_generation';
const DEDUCTION_KIND = 'spend';

// Safely escape any text for use inside a RegExp
const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function deductTokens({ amount, token, reason, kind }) {
  if (!token) throw new Error('Authentication required for token deduction.');
  const response = await fetch(DEDUCTION_API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ amount, reason, kind })
  });
  const result = await response.json();
  if (!response.ok || !result.ok) {
    throw new Error(result.message || 'Token deduction failed.');
  }
  return result.balance;
}

export default function BookDetailPage() {
  const { bookId: id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [generatedSections, setGeneratedSections] = useState({});
  const [chapterSearchTerm, setChapterSearchTerm] = useState('');
  const [selectedView, setSelectedView] = useState({ type: 'summary' }); // 'summary' | 'section' | 'chapter'
  const [activeContent, setActiveContent] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [contentTitle, setContentTitle] = useState('');
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);

  // Visual feedback
  const [activeChapterIndex, setActiveChapterIndex] = useState(null);
  const [activeSectionKey, setActiveSectionKey] = useState(null);

  // ref for printable content
  const printRef = useRef(null);

  // user context
  const { user, updateUser } = useUser();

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
  }, [fetchBook, id]);

  useEffect(() => {
    if (fetchedBook) setBook(fetchedBook);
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

  const [, runGenerateSection] = useAsyncFn(generateSubsection, []);
  const [, saveSection] = useAsyncFn(async ({ bookData, bookId, chapterIndex, sectionTitle, content }) => {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Authentication required.');
    const chapter = bookData.chapters.find(c => c.index === chapterIndex);
    const sectionIndex = chapter?.sections.indexOf(sectionTitle);
    if (sectionIndex === -1 || !chapter) throw new Error('Could not find the section index to save.');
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
  const cleanChapterTitle = (title, index) => title.replace(new RegExp(`^Chapter ${index}:\\s*`, 'i'), '');

  // Download as PDF (via print) — clones rendered markdown HTML and opens native print dialog
  const handleDownloadPDF = async () => {
    setIsDownloadingPDF(true);
    try {
      if (!activeContent) {
        message.warning('No content to download yet.');
        return;
      }

      const node = printRef.current;
      if (!node) {
        message.warning('Unable to capture content for PDF generation.');
        return;
      }

      const title = contentTitle || book?.title || 'Chapter';
      // Sanitize filename to remove special characters and replace spaces with underscores
      const filename = `${title.replace(/[^a-z0-9\s]/gi, '').replace(/\s+/g, '_')}.pdf`;

      // Create a temporary container to include the title and content for PDF
      const tempContainer = document.createElement('div');
      tempContainer.innerHTML = `
        <div class="cover-page" style="display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100vh; text-align: center; font-family: sans-serif; page-break-after: always;">
          <div style="border: 2px solid #333; padding: 40px; width: 80%;">
            <h1 style="font-size: 2.5rem; margin: 0 0 20px 0; color: #1a237e;">${book?.topic || 'Topic'}</h1>
            <p style="font-size: 1.2rem; margin: 0 0 40px 0; color: #555;">An In-depth Guide</p>
            <h2 style="font-size: 1.8rem; margin: 0; color: #333;">${title}</h2>
          </div>
        </div>
        <div class="pdf-content-wrapper" style="padding: 25mm 20mm 25mm 20mm;">
          <div class="markdown-body">${node.innerHTML}</div>
        </div>
      `;

      // html2pdf.js options
      const options = {
        // Set margins to 0. We will control the content padding via CSS on the wrapper div.
        // This prevents conflicts between the library's margin and our manual padding.
        margin: 0,
        // Ensure the page break from our cover page's CSS is respected.
        pagebreak: { mode: 'css' },
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2, // Higher scale for better resolution
          useCORS: true, // Important for images from external sources
          logging: false, // Disable html2canvas logging
        },
        jsPDF: {
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait'
        }
      };

      message.success('PDF download started.');

      // Use the promise-based API to add a footer and save
      html2pdf().set(options).from(tempContainer).toPdf().get('pdf').then(function (pdf) {
        const totalPages = pdf.internal.getNumberOfPages();
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        // Start loop from page 2 to skip the cover page
        for (let i = 2; i <= totalPages; i++) {
          pdf.setPage(i);
          pdf.setFontSize(10);
          pdf.setTextColor(150);

          // Add header with the book's title on the left
          pdf.text(book?.title || 'Document', 20, 18);

          // Add chapter/section title on the right
          pdf.text(contentTitle, pageWidth - 20, 18, { align: 'right' });

          // Page number on the right
          pdf.text(`Page ${i} of ${totalPages}`, pageWidth - 20, pageHeight - 18, { align: 'right' });
          // Branding on the left
          pdf.text('Generated by QuadraiLearn', 20, pageHeight - 18);
        }
      }).save();

    } catch (err) {
      console.error(err);
      message.error('Failed to prepare PDF.');
    } finally {
      setIsDownloadingPDF(false);
    }
  };

  // Single section
  const handleGenerateClick = async (chapter, sectionTitle) => {
    const key = getSectionKey(chapter, sectionTitle);
    const token = localStorage.getItem('token');
    const totalCost = 1 * DEDUCTION_COST_PER_SECTION;

    if (user?.tokens < totalCost) {
      message.warning(`You need ${totalCost} tokens to generate this section. Current balance: ${user?.tokens ?? 0}.`);
      return;
    }

    setSelectedView({ type: 'section', key });
    setContentTitle(`Generating: ${sectionTitle}`);
    setActiveContent('');
    setIsGenerating(true);
    setActiveSectionKey(key);
    setActiveChapterIndex(chapter.index);

    try {
      const newBalance = await deductTokens({
        amount: totalCost, token, reason: DEDUCTION_REASON, kind: DEDUCTION_KIND
      });
      updateUser({ ...user, tokens: newBalance });
      message.info(`Deducted ${totalCost} tokens for section generation.`);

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
          sectionTitle,
          content,
        });

        setGeneratedSections(prev => ({ ...prev, [key]: true }));

        const titlePattern = new RegExp(`^#+\\s*${escapeRegExp(sectionTitle)}\\s*\\n+`, 'i');
        setActiveContent(content.replace(titlePattern, ''));

        setContentTitle(sectionTitle);
        message.success(`Content for "${sectionTitle}" generated and saved.`);
      } else {
        throw new Error('Generated content is not valid.');
      }
    } catch (e) {
      setActiveContent(`Failed to generate content: ${e.message}`);
      message.error(`Failed to generate content: ${e.message}`);
    } finally {
      setIsGenerating(false);
      setActiveSectionKey(null);
      setActiveChapterIndex(null);
    }
  };

  // Chapter generation
  const handleGenerateChapter = async (chapter) => {
    const chapterIndex = chapter.index;
    const cleanedChapterTitle = cleanChapterTitle(chapter.title, chapterIndex);
    const sectionsToGenerate = chapter.sections.filter(section => !generatedSections[getSectionKey(chapter, section)]);
    const totalCost = sectionsToGenerate.length * DEDUCTION_COST_PER_SECTION;
    const token = localStorage.getItem('token');

    if (sectionsToGenerate.length === 0) {
      message.info('Chapter is already fully generated. Displaying content.');
      return handleViewChapter(chapter);
    }

    if (user?.tokens < totalCost) {
      message.warning(`You need ${totalCost} tokens to generate the remaining ${sectionsToGenerate.length} sections. Current balance: ${user?.tokens ?? 0}.`);
      return;
    }

    setSelectedView({ type: 'chapter', key: chapterIndex });
    setContentTitle(`Chapter ${chapterIndex}: ${cleanedChapterTitle}`);
    setActiveContent('');
    setIsGenerating(true);
    setActiveChapterIndex(chapterIndex);

    try {
      const newBalance = await deductTokens({
        amount: totalCost, token, reason: DEDUCTION_REASON, kind: DEDUCTION_KIND
      });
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

      if (!generatedSections[sectionKey]) {
        try {
          setContentTitle(`Writing: ${sectionTitle} (${i + 1} of ${chapter.sections.length})`);
          setActiveSectionKey(sectionKey);

          const content = await runGenerateSection({
            topic: book.topic,
            style: book.style,
            level: book.level,
            language: book.language,
            chapter,
            subsectionTitle: sectionTitle,
          });

          if (typeof content === 'string') {
            const storageKey = `content_${book.id}_${chapterIndex}_${sectionTitle}`;
            localStorage.setItem(storageKey, content);

            await saveSection({
              bookData: book,
              bookId: book.id,
              chapterIndex,
              sectionTitle,
              content,
            });

            setGeneratedSections(prev => ({ ...prev, [sectionKey]: true }));

            if (i === 0) {
              setIsGenerating(false);
              message.success('First section generated! Continuing chapter in the background.');
            }
          } else {
            throw new Error('Generated content is not valid.');
          }
        } catch (e) {
          if (i === 0) {
            setIsGenerating(false);
            message.error('Failed to generate the first section. Generation stopped.');
            break;
          } else {
            message.error(`Failed to generate section ${i + 1} of Chapter ${chapterIndex}. Skipping.`);
          }
        }
      }

      // Rebuild chapter content view
      fullChapterContent = '';
      chapter.sections.forEach((sec, idx) => {
        const contentKey = `content_${book.id}_${chapterIndex}_${sec}`;
        const raw = localStorage.getItem(contentKey);
        const secIdx = idx + 1;
        if (raw) {
          const titlePattern = new RegExp(`^#+\\s*${escapeRegExp(sec)}\\s*\\n+`, 'i');
          const cleaned = raw.replace(titlePattern, '');
          fullChapterContent += `\n\n### ${chapterIndex}.${secIdx} ${sec}\n\n${cleaned}`;
        }
      });
      setActiveContent(fullChapterContent);

      if (!isGenerating) {
        setContentTitle(`Chapter ${chapterIndex}: ${cleanedChapterTitle} (${i + 1}/${chapter.sections.length} Sections Generated)`);
      }
    }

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

    try {
      (chapter.sections || []).forEach((section, sectionIndex) => {
        const sectionKey = getSectionKey(chapter, section);
        const contentKey = `content_${book.id}_${chapterIndex}_${section}`;
        if (generatedSections[sectionKey]) {
          let content = localStorage.getItem(contentKey);
          if (content && section) {
            const titlePattern = new RegExp(`^#+\\s*${escapeRegExp(section)}\\s*\\n+`, 'i');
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
      return handleGenerateClick(chapter, sectionTitle);
    }

    setSelectedView({ type: 'section', key: sectionKey });
    setContentTitle(sectionTitle);

    const titlePattern = new RegExp(`^#+\\s*${escapeRegExp(sectionTitle)}\\s*\\n+`, 'i');
    if (titlePattern.test(content)) {
      content = content.replace(titlePattern, '');
    }
    setActiveContent(content);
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

  const isAnyChapterGenerating = activeChapterIndex !== null;

  return (
    <div className="book-detail-layout">

      {/* Left Panel: Table of Contents */}
      <div className="left-panel">
        <div className="toc-header">
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/library')}>
            Library
          </Button>
          <Typography.Title level={4} style={{ margin: 0 }}>{book?.title}</Typography.Title>
          <Input
            placeholder="Search chapters..."
            prefix={<SearchOutlined />}
            value={chapterSearchTerm}
            onChange={(e) => setChapterSearchTerm(e.target.value)}
            allowClear
          />
        </div>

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
            const isChapterFullyGenerated = sectionsToGenerateCount === 0;

            return (
              <div key={chapterKey} className="toc-chapter">
                <div className="toc-chapter-header">
                  <Typography.Text strong>{`Chapter ${chapter.index}: ${cleanChapterTitle(chapter.title, chapter.index)}`}</Typography.Text>
                  {isCurrentChapterGenerating && <Spin size="small" style={{ marginRight: 8 }} />}
                  <Space>
                    <Tooltip
                      title={
                        isChapterFullyGenerated ? "Chapter fully generated" :
                        (user?.tokens < totalChapterCost ? `Not enough tokens. Need ${totalChapterCost}.` :
                        `Generate remaining ${sectionsToGenerateCount} sections (${totalChapterCost} tokens)`)
                      }
                    >
                      <Button
                        size="small"
                        type="primary"
                        ghost
                        onClick={() => handleGenerateChapter(chapter)}
                        icon={<ThunderboltOutlined />}
                        disabled={user?.tokens < totalChapterCost || isAnyChapterGenerating || isChapterFullyGenerated}
                        className="cta-prominent"
                      >
                        {isCurrentChapterGenerating ? 'Writing...' : `Generate (${totalChapterCost})`}
                      </Button>
                    </Tooltip>
                    <Button
                      size="small"
                      onClick={() => handleViewChapter(chapter)}
                      icon={<EyeOutlined />}
                      disabled={!isAnySectionGenerated || isAnyChapterGenerating}
                      className="cta-prominent-secondary"
                    >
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
                          {isGenerated ? (
                            <Button
                              size="small"
                              onClick={() => handleShowContent(chapter, section)}
                              icon={<EyeOutlined />}
                              disabled={isAnyChapterGenerating}
                              className="cta-prominent-secondary"
                            >
                              <span className="btn-text">View</span>
                            </Button>
                          ) : (
                            <Tooltip title={user?.tokens < DEDUCTION_COST_PER_SECTION ? "Not enough tokens" : `Generate this section (${DEDUCTION_COST_PER_SECTION} tokens)`}>
                              <Button
                                size="small"
                                type="primary"
                                onClick={() => handleGenerateClick(chapter, section)}
                                icon={isCurrentSectionGenerating ? <Spin size="small" /> : <ThunderboltOutlined />}
                                disabled={user?.tokens < DEDUCTION_COST_PER_SECTION || isAnyChapterGenerating || isCurrentSectionGenerating}
                                className="cta-prominent"
                              >
                                <span className="btn-text">{isCurrentSectionGenerating ? 'Writing' : 'Generate'}</span>
                              </Button>
                            </Tooltip>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Panel: Content Display */}
      <div className="right-panel">
        {/* Summary / Stats View */}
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

        {/* Mobile sheet (popup) header + backdrop + floating actions */}
        {(selectedView.type === 'section' || selectedView.type === 'chapter') && (
          <>
            <div
              className="mobile-sheet-backdrop"
              onClick={() => setSelectedView({ type: 'summary' })}
              role="button"
              aria-label="Close"
            />
          </>
        )}

        {/* Content / Outline List View */}
        <div className="book-content-display">
          {(selectedView.type === 'summary' || !book) && (
            <div className="summary-view-content">
              <div
                className="full-outline-list"
                style={{
                  maxHeight: 'calc(100vh - 550px)',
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
                          <li
                            key={section}
                            className={generatedSections[getSectionKey(chapter, section)] ? 'generated-section' : ''}
                          >
                            {section}
                            {generatedSections[getSectionKey(chapter, section)] && (
                              <CheckCircleOutlined style={{ color: 'green', marginLeft: 8 }} />
                            )}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {(selectedView.type === 'section' || selectedView.type === 'chapter') && (
            <div className="section-view">
              <div className="mobile-sheet-header">
                <Button
                  className="mobile-header-btn"
                  type="text"
                  shape="circle"
                  icon={<ArrowLeftOutlined />}
                  aria-label="Back to chapters"
                  onClick={() => setSelectedView({ type: 'summary' })}
                />
                <Typography.Title level={3} className="mobile-sheet-title" ellipsis>
                  {contentTitle}
                </Typography.Title>
                <Button
                  className="mobile-header-btn"
                  type="text"
                  shape="circle"
                  icon={<DownloadOutlined />}
                  aria-label="Download as PDF"
                  onClick={handleDownloadPDF}
                  loading={isDownloadingPDF}
                />
              </div>

              {isGenerating && (
                <div style={{ textAlign: 'center', padding: '48px' }}>
                  <WritingAnimation />
                  <Typography.Text style={{ marginTop: 24, display: 'block' }} type="secondary">
                    Our AI is writing the content, this may take a moment...
                  </Typography.Text>
                </div>
              )}

              {activeContent && (
                <div
                  className="markdown-body"
                  ref={printRef}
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
