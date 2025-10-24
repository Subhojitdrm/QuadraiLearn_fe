import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Typography, Input, Button, Card, Segmented, Modal, Spin, Select, Alert, message, Space } from 'antd';
import { SearchOutlined, EditOutlined, DeleteOutlined, FilterOutlined, SortAscendingOutlined } from '@ant-design/icons';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import CloudDownloadOutlinedIcon from '@mui/icons-material/CloudDownloadOutlined';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import AddCircleRoundedIcon from '@mui/icons-material/AddCircleRounded';
import { useAsync } from '../hooks/useAsync';
import { generateMockTest } from '../gemini';
import NewTestSetupModal from '../components/NewTestSetupModal';
import GeneratorPage from './GeneratorPage';
import WritingAnimation from '../components/WritingAnimation';
import LoggedOutLibrary from '../components/LoggedOutLibrary';
import { EditProfilePage } from './EditProfilePage';
import { AddTokenPage } from './AddTokenPage';
import { DownloadedBooksPage } from './DownloadedBooksPage';
import { TransactionsPage } from './TransactionsPage';
import BookCard from './BookCard';
import GenerateBookPrompt from './GenerateBookPrompt';
import BookCardSkeleton from './BookCardSkeleton';
import './library.css';
import { useUser } from './UserContext';

export default function LibraryPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [books, setBooks] = useState([]);
  const { user, fetchAndUpdateTokenBalance, setUser } = useUser();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeView, setActiveView] = useState('profile');
  const [setupModalVisible, setSetupModalVisible] = useState(false);
  const [testModalVisible, setTestModalVisible] = useState(false);
  const [currentTest, setCurrentTest] = useState(null);
  const [currentTestId, setCurrentTestId] = useState(null);
  const [testQuestions, setTestQuestions] = useState([]);
  const [modal, contextHolder] = Modal.useModal(); // Hook for context-aware modals
  const [isGeneratorModalVisible, setIsGeneratorModalVisible] = useState(false);
  const [sortBy, setSortBy] = useState('updated_at'); // State for sorting
  const [levelFilter, setLevelFilter] = useState('All'); // State for the level filter
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [bookToDelete, setBookToDelete] = useState(null);

  const { run: fetchBooks, loading: booksLoading, error: booksError } = useAsync(async () => {
    const token = localStorage.getItem('token');
    // Throw an error if the token is missing, so the error handling effect can catch it.
    if (!token) {
      throw new Error('Authentication required.');
    }

    const response = await fetch('https://quadrailearn.quadravise.com/api/books/list.php', {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    const result = await response.json();

    if (!response.ok || !result.ok) {
      throw new Error(result.message || 'Failed to fetch books.');
    }

    // Map API response to include calculated progress
    const userBooks = result.books.map(book => ({
      ...book,
      progress: (() => {
        if (book.status === 'completed') return 100;
        if (!book.outline || book.outline.length === 0) return 0;

        let totalSections = 0;
        let generatedSections = 0;

        book.outline.forEach(chapter => {
          if (chapter.sections && Array.isArray(chapter.sections)) {
            totalSections += chapter.sections.length;
            chapter.sections.forEach(section => {
              const key = `content_${book.id}_${chapter.index}_${section}`;
              if (localStorage.getItem(key) !== null) {
                generatedSections++;
              }
            });
          }
        });

        return totalSections > 0 ? Math.round((generatedSections / totalSections) * 100) : 0;
      })()
    }));

    // Cache the fetched books
    localStorage.setItem('cached_books', JSON.stringify(userBooks));
    return userBooks;
  }, []);

  useEffect(() => {
    if (user) {
      // Load cached books if available
      const cachedBooks = localStorage.getItem('cached_books');
      if (cachedBooks) setBooks(JSON.parse(cachedBooks));

      // Fetch fresh data on mount
      fetchBooks().then(booksData => {
        if (booksData) setBooks(booksData);
      });
      fetchAndUpdateTokenBalance();
    } else {
      setBooks([]); // Clear books if user logs out or is not present
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]); // Rerun only when the user ID changes (login/logout)


  // Effect to handle session timeouts from fetching books
  useEffect(() => {
    if (booksError) {
      const authErrorMessages = ['Authentication required.', 'Invalid token', 'Expired token'];
      if (authErrorMessages.some(msg => booksError.message.includes(msg))) {
        // Clear local state to prevent showing stale data before redirect
        setUser(null);
        // Dispatch a global logout event that App.jsx will handle
        window.dispatchEvent(new Event('logout'));
      }
    }
  }, [booksError, navigate]);

  const { run: runTest, loading: testLoading, error: testError } = useAsync(
    async ({ topic, complexity, language, purpose, questionCount }) => {
      // First, get the new testId and questions from the API.
      const result = await generateMockTest({
        topic,
        complexity,
        language,
        purpose,
        questionCount: 30, // Generate 30 questions as requested
      });
      // IMPORTANT: Set the testId *before* setting the questions.
      setCurrentTestId(result.testId);
      setTestQuestions(result.questions);
    },
    []
  );

  const sortedAndFilteredBooks = useMemo(() => {
    let filtered = books;

    // 1. Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(book =>
        book.title.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // 2. Filter by level
    if (levelFilter !== 'All') {
      filtered = filtered.filter(book => book.level === levelFilter);
    }

    // 3. Sort the results
    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'updated_at') {
        // Assuming updated_at is a date string; newest first
        return new Date(b.updated_at) - new Date(a.updated_at);
      }
      return 0;
    });
    return sorted;
  }, [searchTerm, books, levelFilter, sortBy]);

  const showDeleteModal = (book) => {
    console.log("trying to delete22");
    setBookToDelete(book);
    setIsDeleteModalVisible(true);
  };

  const { run: runDeleteBook, loading: deleteLoading } = useAsync(async () => {
    if (!bookToDelete) return;

    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication required.');
    }

    const response = await fetch(`https://quadrailearn.quadravise.com/api/books/delete.php?id=${bookToDelete.id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const result = await response.json();
    if (!response.ok || !result.ok) {
      throw new Error(result.message || 'Failed to delete book.');
    }

    return bookToDelete;
  }, [bookToDelete]);

  const confirmDeleteBook = async () => {
    const deletedBook = await runDeleteBook();
    if (deletedBook) {
      message.success(`Book "${deletedBook.title}" deleted successfully.`);
      localStorage.removeItem('cached_books'); // Invalidate the cache
      localStorage.removeItem(`book_${deletedBook.id}`); // Remove book details

      // Remove all content associated with the book
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith(`content_${deletedBook.id}_`)) {
          localStorage.removeItem(key);
        }
      });

      setBooks(currentBooks => currentBooks.filter(b => b.id !== deletedBook.id));
      setIsDeleteModalVisible(false);
      setBookToDelete(null);
    }
  };

  const handleGenerateTest = (values) => {
    setSetupModalVisible(false);
    setCurrentTest(values); // Store all setup values, including complexity
    setCurrentTestId(null); // Clear old test ID
    setTestQuestions([]); // Clear old questions
    setTestModalVisible(true); // Open the test modal immediately
    runTest(values);
  };
  const handleSelectBook = (book) => {
    navigate(`/book/${book.id}`);
  };

  const booksContent = (
    <>
      <div className="library-toolbar">
        <div className="toolbar-left">
          <Input
            className="library-main-search"
            size="large"
            placeholder="Search my books..."
            prefix={<SearchOutlined />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            allowClear
            disabled={!booksLoading && books.length === 0}
          />
        </div>
        <div className="toolbar-right">
          <Button
            className="btn-create-book-toolbar"
            type="primary"
            icon={<AddCircleRoundedIcon />}
            onClick={() => setIsGeneratorModalVisible(true)}
          >
            Generate Book
          </Button>
          <Segmented
            options={[{ label: 'All', value: 'All', icon: <FilterOutlined /> }, 'Beginner', 'Advanced']}
            value={levelFilter}
            onChange={setLevelFilter}
          />
          <Select value={sortBy} onChange={setSortBy} className="sort-select" popupMatchSelectWidth={false}>
            <Select.Option value="updated_at"><Space><SortAscendingOutlined />Last Updated</Space></Select.Option>
            <Select.Option value="title"><Space><SortAscendingOutlined />Title (A-Z)</Space></Select.Option>
          </Select>
        </div>
      </div>
      {booksLoading && (
        <div className="library-grid-container">
          {Array.from({ length: 6 }).map((_, index) => <BookCardSkeleton key={index} />)}
        </div>
      )}
      {booksError && <Alert message="Error" description={booksError.message} type="error" showIcon />}
      {!booksLoading && !booksError && (
        sortedAndFilteredBooks.length > 0 ? (
          <div className="library-grid-container">
            {sortedAndFilteredBooks.map(book => (
              <BookCard
                key={book.id}
                book={book}
                onSelect={handleSelectBook}
                onDelete={showDeleteModal}
              />
            ))}
          </div>
        ) : (
          <div className="library-empty-state">
            <div className="library-empty-card">
              <div className="library-empty-icon">
                <LibraryBooksOutlinedIcon />
              </div>
              <Typography.Title level={4}>No books yet</Typography.Title>
              <Typography.Paragraph type="secondary">
                You haven't generated any books yet. Create your first AI-crafted study book to kickstart your learning journey.
              </Typography.Paragraph>
              <Button
                type="primary" 
                size="large"
                icon={<AddCircleOutlineIcon />}
                onClick={() => setIsGeneratorModalVisible(true)}
              >
                Generate Book
              </Button>
            </div>
          </div>
        )
      )}
    </>
  );

  if (!user) {
    return <LoggedOutLibrary />;
  }

  return (
    <div className="library-page main-content-area sticky-content">
      {booksContent}
      <Modal
        open={isGeneratorModalVisible}
        onCancel={() => setIsGeneratorModalVisible(false)}
        footer={null}
        destroyOnHidden
        width="95vw"
        style={{ top: 20, maxWidth: 1600 }}
        className="creative-modal generator-modal"
        bodyStyle={{ padding: 0 }}
      >
        <GeneratorPage
          isModal
          onSaveSuccess={({ newBookId }) => {
            setIsGeneratorModalVisible(false);
            fetchBooks(); // Refresh the book list in the background and update local storage
            if (newBookId) navigate(`/book/${newBookId}`);
          }} />
      </Modal>

      <NewTestSetupModal
        open={setupModalVisible}
        onCancel={() => setSetupModalVisible(false)}
        onGenerate={handleGenerateTest}
      />

      <MockTestModal
        open={testModalVisible}
        onClose={() => setTestModalVisible(false)}
        chapter={currentTest}
        testId={currentTestId}
        onStartNewTest={() => setSetupModalVisible(true)} // For retakes
        loading={testLoading}
        error={testError}
        loadingIndicator={
          <div style={{ textAlign: 'center', padding: '48px' }}>
            <WritingAnimation />
            <Typography.Text style={{ marginTop: 24, display: 'block' }} type="secondary">
              Our AI is preparing your mock test, this may take a moment...
            </Typography.Text>
          </div>
        }
        questions={testQuestions}
      />

      <Modal
        open={isDeleteModalVisible}
        onCancel={() => setIsDeleteModalVisible(false)}
        footer={null}
        className="creative-modal"
        width={480}
        centered
      >
        <div className="creative-modal-header delete-modal-header">
          <div className="creative-modal-icon delete-icon">
            <DeleteOutlined />
          </div>
          <h2>Delete Book</h2>
          <p>Are you sure you want to permanently delete this book? This action cannot be undone.</p>
        </div>
        <div className="creative-modal-form">
          <Typography.Text strong>Book Title:</Typography.Text>
          <Typography.Paragraph ellipsis style={{ background: '#f5f5f5', padding: '8px 12px', borderRadius: '6px', marginTop: '4px' }}>
            {bookToDelete?.title}
          </Typography.Paragraph>
          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <Button size="large" block onClick={() => setIsDeleteModalVisible(false)}>Cancel</Button>
            <Button type="primary" danger size="large" block onClick={confirmDeleteBook} loading={deleteLoading}>Yes, Delete</Button>
          </div>
        </div>
      </Modal>

      {/* This contextHolder is necessary for the modal hook to work. */}
      {contextHolder}

      {/* Floating Create Book button (hidden while modal open) */}
      {!isGeneratorModalVisible && (
        <button
          className="fab-create-book"
          aria-label="Create Book"
          onClick={() => setIsGeneratorModalVisible(true)}
        >
          <AddCircleRoundedIcon />
        </button>
      )}

    </div>
  );
}