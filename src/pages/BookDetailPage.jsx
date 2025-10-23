import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Typography, Spin, Alert, Button, Tag, Space, Modal, message, Tooltip, Progress, Input, Watermark } from 'antd';
import { ArrowLeftOutlined, ThunderboltOutlined, ReloadOutlined, EyeOutlined, DownloadOutlined, CheckCircleOutlined, SearchOutlined } from '@ant-design/icons';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import { createRoot } from 'react-dom/client';
import ReactDOMServer from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAsync, useAsyncFn } from '../hooks/useAsync';
import { generateSubsection } from '../gemini';

import WritingAnimation from '../components/WritingAnimation';
import './BookDetailPage.css';
// Import print-only components and styles
import PdfCoverPage from '../components/PdfCoverPage';
import PdfTableOfContents from '../components/PdfTableOfContents';
import '../components/print.css';

export default function BookDetailPage({ user }) {
  const { bookId: id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);

  // State for the generation modal
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalContent, setModalContent] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  // State for the full chapter view modal
  const [isChapterModalVisible, setIsChapterModalVisible] = useState(false);  
  const [chapterPages, setChapterPages] = useState([]);
  const [chapterModalTitle, setChapterModalTitle] = useState('');
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 768 : false);

  // State to track which sections have generated content
  // e.g., { '1-Introduction to JavaScript': true }
  const [generatedSections, setGeneratedSections] = useState({});
  const [isContentLoading, setIsContentLoading] = useState(false);
  const [isChapterLoading, setIsChapterLoading] = useState(null); // null or chapter.index
  const [chapterSearchTerm, setChapterSearchTerm] = useState('');
  const [expandedChapter, setExpandedChapter] = useState(null);

  const { run: fetchBook, data: fetchedBook, loading, error } = useAsync(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication required.');
    }

    // NOTE: This API endpoint is assumed to exist.
    // It should return book details including the outline.
    const response = await fetch(`https://quadrailearn.quadravise.com/api/books/view.php?id=${id}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    const result = await response.json();

    if (!response.ok || !result.ok) {
      throw new Error(result.message || 'Failed to fetch book details.');
    }

    // The API returns the chapter list inside book.outline.
    // We need to map it to the `chapters` property for the component to use.
    if (result.book && result.book.outline) {
      result.book.chapters = result.book.outline;
      // delete result.book.outline; // Optional: clean up the original property
    }

    // Cache the fetched book data
    if (result.book) {
      localStorage.setItem(`book_${id}`, JSON.stringify(result.book));
    }

    return result.book;
  }, [id]);

  useEffect(() => {
    // 1. Try to load from local storage for a fast initial render
    const cachedBook = localStorage.getItem(`book_${id}`);
    if (cachedBook) {
      setBook(JSON.parse(cachedBook));
    }

    // 2. Fetch from the API to get the latest version
    fetchBook();
  }, [fetchBook, id]);

  // 3. When fresh data arrives from the API, update the state
  useEffect(() => {
    if (fetchedBook) {
      setBook(fetchedBook);
    }
  }, [fetchedBook]);

  // Track viewport to toggle mobile behaviors (e.g., disable ellipsis)
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Effect to handle session timeouts or auth errors
  useEffect(() => {
    if (error) {
      // Check for specific messages that indicate a session/auth failure
      const authErrorMessages = ['Authentication required.', 'Invalid token', 'Expired token'];
      if (authErrorMessages.some(msg => error.message.includes(msg))) {
        message.error('Your session has expired. Please log in again.');
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        navigate('/auth');
      }
    }
  }, [error, navigate]);

  // Effect to load generated content status from localStorage when book loads
  useEffect(() => {
    const loadGeneratedContent = async () => {
      if (!book) return;

      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const response = await fetch(`https://quadrailearn.quadravise.com/api/sections/list.php?bookId=${book.id}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const result = await response.json();

        if (response.ok && result.ok && result.sections) {
          const newGeneratedSections = {};
          result.sections.forEach(sectionData => {
            // Save to localStorage
            const storageKey = `content_${book.id}_${sectionData.chapter_index}_${sectionData.title}`;
            localStorage.setItem(storageKey, sectionData.content);

            // Update state for UI rendering
            const stateKey = `${sectionData.chapter_index}-${sectionData.title}`;
            newGeneratedSections[stateKey] = true;
          });
          setGeneratedSections(newGeneratedSections);
          message.success('Synced latest content from your library.');
        }
      } catch (e) {
        message.error('Could not sync content from library: ' + e.message);
      }
    }
    loadGeneratedContent();
  }, [book]); // This effect runs when the book data is loaded

  // Use useAsyncFn for event-driven generation
  const [generateSectionState, runGenerateSection] = useAsyncFn(generateSubsection, []);

  // New async function to save section content to the API
  const [saveSectionState, saveSection] = useAsyncFn(async ({ bookData, bookId, chapterIndex, sectionTitle, content }) => {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Authentication required.');

    // Find the section index within the chapter
    const chapter = bookData.chapters.find(c => c.index === chapterIndex);
    const sectionIndex = chapter?.sections.indexOf(sectionTitle);

    if (sectionIndex === -1 || !chapter) {
      throw new Error("Could not find the section index to save.");
    }

    const payload = {
      bookId: parseInt(bookId, 10),
      chapterIndex: parseInt(chapterIndex, 10),
      sectionIndex: sectionIndex + 1, // Convert 0-based to 1-based for the API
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

  const handleGenerateClick = async (chapter, sectionTitle, isRegenerate = false) => {
    setModalTitle(`Generating: ${sectionTitle}`);
    setModalContent(''); // Clear previous content
    if (!isRegenerate) setIsModalVisible(true);

    try {
      const content = await runGenerateSection({
        topic: book.topic,
        style: book.style,
        level: book.level,
        language: book.language,
        chapter: chapter,
        subsectionTitle: sectionTitle,
      });
      setModalContent(content);

      // Save to localStorage
      const key = `content_${book.id}_${chapter.index}_${sectionTitle}`;
      localStorage.setItem(key, content);

      // Also save to the backend API
      await saveSection({
        bookData: book, // Pass the current book data directly
        bookId: book.id,
        chapterIndex: chapter.index,
        sectionTitle: sectionTitle,
        content: content,
      });

      // Update state to re-render buttons
      setGeneratedSections(prev => ({ ...prev, [getSectionKey(chapter, sectionTitle)]: true }));
      message.success(`Content for "${sectionTitle}" generated and saved to your library.`);

    } catch (e) {
      setModalContent(`Failed to generate content: ${e.message}`);
      message.error(`Failed to generate content: ${e.message}`);
    }
  };

  const handleShowContent = async (chapter, sectionTitle) => {
    setModalTitle(sectionTitle);
    setModalContent(''); // Clear previous content
    setIsModalVisible(true);
    setIsContentLoading(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentication required.');

      const sectionIndex = (chapter.sections || []).indexOf(sectionTitle) + 1;
      if (sectionIndex === 0) {
        throw new Error('Could not determine section index.');
      }

      const response = await fetch(`https://quadrailearn.quadravise.com/api/sections/view.php?bookId=${book.id}&chapterIndex=${chapter.index}&sectionIndex=${sectionIndex}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(result.message || 'Failed to fetch section content.');
      }

      let content = result.section?.content_md;
      if (content) {
        // Remove redundant title from the beginning of the content
        const titlePattern = new RegExp(`^#+\\s*${sectionTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\n+`, 'i');
        if (titlePattern.test(content)) {
          content = content.replace(titlePattern, '');
        }

        setModalContent(content);
        // Also update local storage to keep it in sync
        const storageKey = `content_${book.id}_${chapter.index}_${sectionTitle}`;
        localStorage.setItem(storageKey, content);

      } else {
        throw new Error('Content not found in API response.');
      }
    } catch (e) {
      setModalContent(`### Error\n\nCould not load content: ${e.message}`);
      message.error(e.message);
    } finally {
      setIsContentLoading(false);
    }
  };

  const handleChapterView = async (chapter) => {
    if (!chapter || !chapter.sections) return;
    setIsChapterLoading(chapter.index);

    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentication required.');

      const response = await fetch(`https://quadrailearn.quadravise.com/api/chapters/view.php?bookId=${book.id}&chapterIndex=${chapter.index}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(result.message || 'Failed to fetch chapter content.');
      }

      if (!result.sections || result.sections.length === 0) {
        message.warn('No content has been generated for this chapter yet.');
        return;
      }

      // Use the pre-compiled markdown from the top level of the API response
      let chapterContent = result.compiled_md;
      if (!chapterContent) throw new Error('Chapter content is missing from the API response.');

      // Remove the main chapter title from the content to avoid duplication in the modal
      chapterContent = chapterContent
        .replace(/^#\s.*?\n+/m, '') // Remove main chapter title
        // Remove duplicate subsection titles (e.g., ## Title\n\n### Title)
        .replace(/^(##\s.*)\n+###\s.*\n+/gm, '$1\n\n');


      const cleanTitle = (title, index) => {
        return title.replace(new RegExp(`^Chapter ${index}:\\s*`, 'i'), '');
      };
      setChapterModalTitle(`Chapter ${chapter.index}: ${cleanTitle(chapter.title, chapter.index)}`);
      setChapterPages([chapterContent]); // Set as a single page
      setIsChapterModalVisible(true);

    } catch (e) {
      message.error(`Could not load chapter: ${e.message}`);
    } finally {
      setIsChapterLoading(null);
      return;
    }
  };

  const downloadChapterPdf = (chapter, chapterContent) => {
    setIsDownloading(true);

    // Split the full chapter content by subsection headings (###)
    const subsections = chapterContent.split(/(?=^###\s)/m).filter(s => s.trim() !== '');

    setTimeout(() => {
      // --- Watermark Generation Logic ---
      const getWatermarkDataUrl = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const text = 'QuadraiLearn';
        const fontSize = 20;
        const font = `${fontSize}px Inter`;

        ctx.font = font;
        const textMetrics = ctx.measureText(text);
        const canvasWidth = textMetrics.width + 100;
        const canvasHeight = 80;

        canvas.width = canvasWidth;
        canvas.height = canvasHeight;

        ctx.font = font;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.translate(canvasWidth / 2, canvasHeight / 2);
        ctx.rotate(-22 * Math.PI / 180);
        ctx.fillText(text, 0, 0);

        return canvas.toDataURL();
      };
      const watermarkDataUrl = getWatermarkDataUrl();

      // Create HTML for each subsection with a header
      const subsectionsHtml = subsections.map(content => {        
        // Extract subsection title
        const titleMatch = content.match(/^###\s*(.*)/);
        const subTitle = titleMatch ? titleMatch[1].trim() : 'Section';

        // Use ReactDOMServer.renderToString for synchronous HTML generation of the content
        const renderedContentHtml = ReactDOMServer.renderToString(<ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>);
        
        return `
          <div class="sub-chapter-block">
            <div class="sub-chapter-header">
              <span>Chapter No: ${chapter.index}</span>
              <span>Chapter Title: ${cleanChapterTitle(chapter.title, chapter.index)}</span>
              <span>Sub Module Name: ${subTitle}</span>
            </div>
            <div class="print-content">${renderedContentHtml}</div>
          </div>
        `;
      }).join('');

      // Open a new window to create a clean print environment
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
        <html>
          <head>
            <title>${chapter.title}</title>
            <link rel="preconnect" href="https://fonts.googleapis.com">
            <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Merriweather:wght@400;700&display=swap" rel="stylesheet">
            <style>
              body { 
                font-family: 'Merriweather', serif; line-height: 1.7; background: #f8f9fa; color: #212529; margin: 0;
                background-image: url('${watermarkDataUrl}');
                background-repeat: repeat;
              }
              .print-container { max-width: 800px; margin: 2rem auto; padding: 2rem; background: #fff; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
              .print-header h1 { font-family: 'Inter', sans-serif; font-size: 2.5rem; margin-bottom: 0.5rem; color: #000; }
              .print-content { font-size: 1.1rem; }
              .print-content h1, .print-content h2, .print-content h3 { font-family: 'Inter', sans-serif; }
              .print-content pre { background-color: #f6f8fa; border: 1px solid #dee2e6; border-radius: 6px; padding: 16px; overflow-x: auto; white-space: pre-wrap; word-wrap: break-word; }
              .print-content code { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace; }
              
              .sub-chapter-block { page-break-after: always; }
              .sub-chapter-header {
                font-family: 'Inter', sans-serif;
                font-size: 9pt;
                color: #555;
                background-color: #f0f2f5;
                padding: 8px 12px;
                border-radius: 4px;
                margin-bottom: 1.5rem;
                display: flex;
                justify-content: space-between;
                border: 1px solid #e0e0e0;
              }

              .print-footer { 
                position: fixed; bottom: 0; left: 0; right: 0; text-align: center; 
                font-family: 'Inter', sans-serif; font-size: 0.8rem; color: #6c757d; 
                padding: 8px; background-color: white; border-top: 1px solid #dee2e6;
              }

              @media print {
                body { 
                  background-color: #fff !important; /* Ensure white background for content */
                  background-image: url('${watermarkDataUrl}') !important; /* Keep watermark */
                  -webkit-print-color-adjust: exact; /* Important for Chrome to print backgrounds */
                }
                .print-container { 
                  background: transparent !important; /* Make container transparent to show watermark */
                  margin: 0; padding: 0; box-shadow: none; border: none; 
                }
                .print-footer { display: block; }
              }
            </style>
          </head>
          <body>
            <div class="print-container">
              <div class="print-header"><h1>${chapter.title}</h1></div>
              ${subsectionsHtml}
            </div>
            <div class="print-footer">This is AI generated content by QuadraiLearn via Gemini</div>
            <${'script'}>
              window.onload = function() { 
                setTimeout(function() { 
                  window.print(); 
                  window.onafterprint = function() { window.close(); };
                }, 100); // A small delay ensures all content and fonts are loaded
              };
            </${'script'}>
          </body>
        </html>
      `);
        printWindow.document.close();
        printWindow.focus();
      } else {
        alert('Please allow popups for this site to download chapters.');
      }
      setIsDownloading(false);
    }, 100); // A small delay is usually sufficient
  };

  const downloadChapterPdf_old = (chapter, chapterContent) => {
    setIsDownloading(true);

    // Split the full chapter content by subsection headings (###)
    const subsections = chapterContent.split(/(?=^###\s)/m).filter(s => s.trim() !== '');

    setTimeout(() => {
      // Create HTML for each subsection with a header
      const subsectionsHtml = subsections.map(content => {        
        // Extract subsection title
        const titleMatch = content.match(/^###\s*(.*)/);
        const subTitle = titleMatch ? titleMatch[1].trim() : 'Section';

        // Use ReactDOMServer.renderToString for synchronous HTML generation
        const renderedHtml = ReactDOMServer.renderToString(<ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>);
        
        return `
          <div class="sub-chapter-block">
            <div class="sub-chapter-header">
              <span>Chapter No: ${chapter.index}</span>
              <span>Chapter Title: ${cleanChapterTitle(chapter.title, chapter.index)}</span>
              <span>Sub Module Name: ${subTitle}</span>
            </div>
            <div class="print-content">${renderedHtml}</div>
          </div>
        `;
      }).join('');

      // Open a new window to create a clean print environment
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
        <html>
          <head>
            <title>${chapter.title}</title>
            <link rel="preconnect" href="https://fonts.googleapis.com">
            <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Merriweather:wght@400;700&display=swap" rel="stylesheet">
            <style>
              body { font-family: 'Merriweather', serif; line-height: 1.7; background: #f8f9fa; color: #212529; margin: 0; }
              .print-container { max-width: 800px; margin: 2rem auto; padding: 2rem; background: #fff; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
              .print-header h1 { font-family: 'Inter', sans-serif; font-size: 2.5rem; margin-bottom: 0.5rem; color: #000; }
              .print-content { font-size: 1.1rem; }
              .print-content h1, .print-content h2, .print-content h3 { font-family: 'Inter', sans-serif; }
              .print-content pre { background-color: #f6f8fa; border: 1px solid #dee2e6; border-radius: 6px; padding: 16px; overflow-x: auto; white-space: pre-wrap; word-wrap: break-word; }
              .print-content code { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace; }
              
              .sub-chapter-block { page-break-after: always; }
              .sub-chapter-header {
                font-family: 'Inter', sans-serif;
                font-size: 9pt;
                color: #555;
                background-color: #f0f2f5;
                padding: 8px 12px;
                border-radius: 4px;
                margin-bottom: 1.5rem;
                display: flex;
                justify-content: space-between;
                border: 1px solid #e0e0e0;
              }

              .print-footer { 
                position: fixed; bottom: 0; left: 0; right: 0; text-align: center; 
                font-family: 'Inter', sans-serif; font-size: 0.8rem; color: #6c757d; 
                padding: 8px; background-color: white; border-top: 1px solid #dee2e6;
              }

              .watermark {
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%) rotate(-45deg);
                font-size: 72pt;
                color: rgba(0, 0, 0, 0.05);
                font-weight: bold;
                pointer-events: none;
                z-index: -1;
              }

              @media print {
                body { background: #fff; }
                .print-container { margin: 0; padding: 0; box-shadow: none; border: none; }
                .print-footer { display: block; }
              }
            </style>
          </head>
          <body>
            <div class="print-container">
              <div class="print-header"><h1>${chapter.title}</h1></div>
              ${subsectionsHtml}
            </div>
            <div class="print-footer">This is AI generated content by QuadraiLearn via Gemini</div>
            <${'script'}>
              window.onload = function() { 
                setTimeout(function() { 
                  window.print(); 
                  window.onafterprint = function() { window.close(); };
                }, 100); // A small delay ensures all content and fonts are loaded
              };
            </${'script'}>
          </body>
        </html>
      `);
        printWindow.document.close();
        printWindow.focus();
      } else {
        alert('Please allow popups for this site to download chapters.');
      }
      setIsDownloading(false);
    }, 100); // A small delay is usually sufficient
  };

  const genLoading = generateSectionState.loading;
  const displayTitle = book?.title.replace(/[\u2014-] (Beginner|Advanced)$/i, '').trim().toUpperCase();

  const handleModalClose = () => {
    setIsChapterModalVisible(false);
  };

  const cleanChapterTitle = (title, index) => {
    return title.replace(new RegExp(`^Chapter ${index}:\\s*`, 'i'), '');
  };

  const filteredChapters = (book?.chapters || []).filter(chapter => {
    const cleanedTitle = cleanChapterTitle(chapter.title, chapter.index);
    return cleanedTitle.toLowerCase().includes(chapterSearchTerm.toLowerCase());
  });

  const totalSections = (book?.chapters || []).reduce(
    (count, chapter) => count + ((chapter.sections || []).length),
    0
  );
  const completedSections = book ? Object.keys(generatedSections).length : 0;
  const completionPercent = totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0;
  const totalChapters = book?.chapters?.length || 0;
  const completedChaptersCount = (book?.chapters || []).filter((chapter) => {
    const sections = chapter.sections || [];
    return sections.length > 0 && sections.every((section) => generatedSections[getSectionKey(chapter, section)]);
  }).length;
  const lastUpdated = book?.updated_at
    ? new Date(book.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : null;
  const statusLabel = book?.status ? book.status.replace(/_/g, ' ') : null;

  const handleGenerateAll = () => {
    if (!book || !book.chapters?.length) {
      message.info('No chapters available to generate yet.');
      return;
    }
    message.info('Use the section generate buttons to create content chapter by chapter.');
  };

  return (
    <>
      <div className="container book-detail-page">
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/library')}
        style={{ marginBottom: 24, paddingLeft: 0 }}
      >
        Back to Library
      </Button>

      {loading && <div className="spinner-container"><Spin size="large" /></div>}

      {error && <Alert message="Error" description={error.message} type="error" showIcon />}

      {book && (
        <div className="book-detail-content">
          {/* Book summary card */}
          <section className="book-hero-card surface">
            <div className="book-hero-card__meta">
              <Typography.Text className="book-hero-card__eyebrow" type="secondary">
                Staff Pick
              </Typography.Text>
              <Typography.Title level={3} className="book-hero-card__title">
                {displayTitle}
              </Typography.Title>
              <Typography.Text className="book-hero-card__subtitle" type="secondary">
                {completedChaptersCount}/{totalChapters} chapters completed
              </Typography.Text>
              {statusLabel && (
                <Typography.Text className="book-hero-card__meta-note">
                  Status: {statusLabel}
                </Typography.Text>
              )}
              {lastUpdated && (
                <Typography.Text className="book-hero-card__meta-note">
                  Updated {lastUpdated}
                </Typography.Text>
              )}
            </div>
            <div className="book-hero-card__progress">
              <Progress percent={completionPercent} showInfo={false} />
              <Typography.Text className="book-hero-card__progress-value">
                {completionPercent}%
              </Typography.Text>
            </div>
            <Space size={[8, 8]} wrap className="book-hero-card__tags">
              {book.topic ? <Tag color="blue">{book.topic}</Tag> : null}
              {book.level ? <Tag>{book.level}</Tag> : null}
              {book.style ? <Tag>{book.style}</Tag> : null}
              {book.purpose ? <Tag>{book.purpose}</Tag> : null}
            </Space>
          </section>

          {/* Chapter list card */}
          <section className="chapter-timeline-card">
            {!(isModalVisible || isChapterModalVisible) && (
              <div className="chapter-toolbar">
                <div className="chapter-toolbar__meta">
                  <Typography.Title level={4} style={{ margin: 0 }}>Chapters</Typography.Title>
                  <Typography.Text type="secondary">
                    {(book?.chapters || []).length} total - {filteredChapters.length} shown
                  </Typography.Text>
                </div>
                <Space size={12} wrap className="chapter-toolbar__controls">
                  <Input
                    placeholder="Search chapters..."
                    prefix={<SearchOutlined />}
                    value={chapterSearchTerm}
                    onChange={(e) => setChapterSearchTerm(e.target.value)}
                    allowClear
                    className="chapter-search-input"
                  />
                  <Button
                    icon={<ThunderboltOutlined />}
                    onClick={handleGenerateAll}
                    disabled={genLoading}
                  >
                    Generate All
                  </Button>
                </Space>
              </div>
            )}
            <div className="chapter-timeline">
              {filteredChapters.map((chapter, index) => {
                const chapterId = String(chapter.index ?? index + 1);
                const totalChapterSections = chapter.sections?.length || 0;
                const generatedCount = (chapter.sections || []).filter(
                  (section) => generatedSections[getSectionKey(chapter, section)]
                ).length;
                const percent = totalChapterSections
                  ? Math.round((generatedCount / totalChapterSections) * 100)
                  : 0;
                const chapterState =
                  generatedCount === totalChapterSections && totalChapterSections > 0
                    ? 'complete'
                    : generatedCount > 0
                      ? 'progress'
                      : 'upcoming';
                const isExpanded = expandedChapter === chapterId;
                const toggleExpand = () => setExpandedChapter(isExpanded ? null : chapterId);

                return (
                  <div
                    key={chapterId}
                    className={`chapter-timeline-item chapter-timeline-item--${chapterState}${
                      isExpanded ? ' is-expanded' : ''
                    }`}
                  >
                    <div className="chapter-card">
                      <div
                        className="chapter-card-header"
                        role="button"
                        tabIndex={0}
                        onClick={toggleExpand}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleExpand();
                          }
                        }}
                      >
                        <div className="chapter-card-heading">
                          <span className="chapter-card-step">Chapter {chapter.index || index + 1}</span>
                          <Typography.Title level={5} className="chapter-card-title">
                            {cleanChapterTitle(chapter.title, chapter.index)}
                          </Typography.Title>
                          <Typography.Text type="secondary" className="chapter-card-summary">
                            {generatedCount}/{totalChapterSections} sections generated
                          </Typography.Text>
                        </div>
                        <div className="chapter-card-progress">
                          <Typography.Text type="secondary" className="chapter-card-percent">
                            {percent}%
                          </Typography.Text>
                          <Progress percent={percent} showInfo={false} size="small" />
                        </div>
                      </div>
                      <div className="chapter-card-actions">
                        <Button
                          type="primary"
                          ghost
                          icon={<EyeOutlined />}
                          className="view-chapter-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleChapterView(chapter);
                          }}
                          disabled={!Object.keys(generatedSections).some((key) =>
                            key.startsWith(`${chapter.index}-`)
                          )}
                          loading={isChapterLoading === chapter.index}
                        >
                          View Chapter
                        </Button>
                      </div>
                      {isExpanded && (
                        <div className="chapter-card-sections">
                          {(chapter.sections || []).map((section) => {
                            const isGenerated = !!generatedSections[getSectionKey(chapter, section)];
                            return (
                              <div
                                key={getSectionKey(chapter, section)}
                                className={`chapter-section-row${isGenerated ? ' is-generated' : ''}`}
                              >
                                <div className="chapter-section-info">
                                  <span className={`chapter-section-dot${isGenerated ? ' is-generated' : ''}`} />
                                  <span className="chapter-section-title">{section}</span>
                                </div>
                                <Space size={8} className="chapter-section-actions">
                                  {isGenerated ? (
                                    <>
                                      <Button
                                        icon={<EyeOutlined />}
                                        size="small"
                                        onClick={() => handleShowContent(chapter, section)}
                                      >
                                        Show
                                      </Button>
                                      <Button
                                        className="btn-regenerate-section"
                                        icon={<ReloadOutlined />}
                                        size="small"
                                        onClick={() => handleGenerateClick(chapter, section, true)}
                                        loading={genLoading && modalTitle.includes(section)}
                                      />
                                    </>
                                  ) : (
                                    <Button
                                      type="primary"
                                      className="cta generate-section-btn"
                                      icon={<ThunderboltOutlined />}
                                      size="small"
                                      onClick={() => handleGenerateClick(chapter, section)}
                                      loading={genLoading && modalTitle.includes(section)}
                                    >
                                      Generate (1 Token)
                                    </Button>
                                  )}
                                </Space>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {filteredChapters.length === 0 && (
                <div className="chapter-empty-state">
                  <Typography.Text type="secondary">No chapters match your search yet.</Typography.Text>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
      </div>
      {/* App footer: mobile bottom navigation */}
      <nav className="mobile-bottom-nav" aria-label="App Navigation">
        <button
          className="mobile-nav-item active"
          onClick={() => navigate('/library')}
          aria-label="Library"
          aria-current="page"
        >
          <LibraryBooksOutlinedIcon />
          <span>Library</span>
        </button>
        <button className="mobile-nav-item" onClick={() => navigate('/mock-tests')} aria-label="Mock Tests">
          <ScienceOutlinedIcon />
          <span>Mock Tests</span>
        </button>
        <button className="mobile-nav-item cta" onClick={() => navigate('/generator')} aria-label="Create">
          <AddCircleOutlineIcon />
          <span>Create</span>
        </button>
        <button className="mobile-nav-item" onClick={() => navigate(user ? '/library' : '/auth')} aria-label="Profile">
          <AccountCircleOutlinedIcon />
          <span>{user ? 'Profile' : 'Login'}</span>
        </button>
      </nav>

      <Modal
        title={modalTitle}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        zIndex={5500}
        footer={[          
          <Button key="close" type="primary" onClick={() => setIsModalVisible(false)}>Close</Button>,
        ]}
        width={1200}
        className="content-modal"
      >
        {(genLoading || isContentLoading) && !modalContent ? (
          <div style={{ textAlign: 'center', padding: '48px' }}>
            <WritingAnimation />
            <Typography.Text styewle={{ marginTop: 24, display: 'block' }} type="secondary">
              Our AI is writing the content, this may take a moment...
            </Typography.Text>
          </div>
        ) : (
          <div className="markdown-body">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{modalContent}</ReactMarkdown>
          </div>
        )}
      </Modal>
      <Modal
        title={chapterModalTitle}
        open={isChapterModalVisible}
        onCancel={handleModalClose}
        zIndex={5500}
        footer={[
          !isMobile && (
            <Button key="download" className="btn-download" icon={<DownloadOutlined />} type="primary" onClick={() => downloadChapterPdf(filteredChapters.find(c => `Chapter ${c.index}: ${cleanChapterTitle(c.title, c.index)}` === chapterModalTitle), chapterPages.join('\n\n---\n\n'))} loading={isDownloading}>
              Download
            </Button>
          ),
          <Button key="close" onClick={handleModalClose}>Close</Button>,
        ]}
        width={1200}
        className="content-modal"
      >
        <div id="chapter-modal-content" className="markdown-body" style={{ padding: '10px 14px',marginTop:'-40px', maxHeight: '78vh', overflowY: 'auto' }}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {chapterPages.join('\n\n---\n\n')}
          </ReactMarkdown>
        </div>
        {isMobile && (
          <Button
            type="primary"
            shape="circle"
            size="large"
            className="fab-download"
            
            aria-label="Download Chapter"
            icon={<DownloadOutlined />}
            onClick={() => downloadChapterPdf(filteredChapters.find(c => `Chapter ${c.index}: ${cleanChapterTitle(c.title, c.index)}` === chapterModalTitle), chapterPages.join('\n\n---\n\n'))}
            loading={isDownloading}
          />
        )}
      </Modal>
    </>
  );
};







