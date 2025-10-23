import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Typography, Spin, Alert, Button, List, Tag } from 'antd';
import { ArrowLeftOutlined, BookOutlined } from '@ant-design/icons';
import { useAsync } from '../hooks/useAsync';

import './BookDetailPage.css';

export default function BookDetailPage() {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);

  // Fetch book details by ID
  const { run: fetchBook, loading: bookLoading, error: bookError } = useAsync(async () => {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Authentication required.');

    const response = await fetch(`/api/books/get.php?id=${bookId}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const result = await response.json();

    if (!response.ok || !result.ok) {
      throw new Error(result.message || 'Failed to fetch book details.');
    }

    setBook(result.book);
    return result.book;
  }, [bookId]);

  useEffect(() => {
    fetchBook();
  }, [fetchBook]);

  if (bookLoading) {
    return (
      <div className="book-detail-page spinner-container">
        <Spin size="large" />
      </div>
    );
  }

  if (bookError) {
    return (
      <div className="book-detail-page container">
        <Alert message="Error" description={bookError.message} type="error" showIcon />
      </div>
    );
  }

  if (!book) {
    return null; // Or a "Book not found" component
  }

  return (
    <div className="book-detail-page container">
      <div className="book-detail-header">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/library')}>
          Back to Library
        </Button>
      </div>

      <Card>
        <div className="book-title-header">
          <Typography.Title level={2} style={{ margin: 0 }}>{book.topic}</Typography.Title>
          <div>
            <Tag>{book.style}</Tag>
            <Tag color={book.level?.toLowerCase() === 'advanced' ? 'red' : 'geekblue'}>{book.level}</Tag>
          </div>
        </div>

        <Typography.Title level={4} style={{ marginTop: 32, marginBottom: 16 }}>Outline</Typography.Title>
        <List
          className="outline-list"
          dataSource={book.outline}
          renderItem={(chapter) => (
            <List.Item>
              <List.Item.Meta
                avatar={<Avatar>{chapter.index}</Avatar>}
                title={chapter.title}
                description={
                  chapter.sections && chapter.sections.length > 0
                    ? `Subsections: ${chapter.sections.join(', ')}`
                    : 'No subsections'
                }
              />
            </List.Item>
          )}
        />
        <Alert
          style={{ marginTop: 24 }}
          type="info"
          message="Chapter Content"
          description="Displaying full chapter content is coming soon! Currently, the content for each chapter is not saved to the database."
          showIcon
        />
      </Card>
    </div>
  );
}