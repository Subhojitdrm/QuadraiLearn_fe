import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Typography, Button } from 'antd';
import { BookOutlined, ThunderboltOutlined } from '@ant-design/icons';

export default function GenerateBookPrompt({ searchTerm }) {
  const navigate = useNavigate();

  const handleGenerateClick = () => {
    navigate(`/generator?topic=${encodeURIComponent(searchTerm)}`);
  };

  return (
    <div className="generate-book-prompt">
      <div className="generate-book-icon">
        <BookOutlined />
      </div>
      <Typography.Title level={5}>No results for "{searchTerm}"</Typography.Title>
      <Typography.Text type="secondary" style={{ marginBottom: 16 }}>Would you like to generate a new book on this topic?</Typography.Text>
      <Button type="primary" icon={<ThunderboltOutlined />} onClick={handleGenerateClick}>Generate Book (1 Token)</Button>
    </div>
  );
}