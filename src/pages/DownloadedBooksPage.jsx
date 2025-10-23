import React from 'react';
import { Card, Typography, List, Avatar } from 'antd';
import { DownloadOutlined, BookOutlined } from '@ant-design/icons';

const mockLibrary = [
    { id: 1, title: 'Introduction to Python', style: 'Academic', level: 'Beginner' },
    { id: 2, title: 'Data Structures in Java', style: 'Textbook', level: 'Advanced' },
    { id: 3, title: 'Advanced React Patterns', style: 'Practical Guide', level: 'Advanced' },
];

export const DownloadedBooksPage = () => (
  <Card>
    <Typography.Title level={2} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
      <DownloadOutlined /> Downloaded Books
    </Typography.Title>
    <List
      dataSource={mockLibrary.slice(0, 3)} // Show first 3 as dummy downloaded books
      renderItem={item => (
        <List.Item>
          <List.Item.Meta avatar={<Avatar icon={<BookOutlined />} />} title={<a href="#">{item.title}</a>} description={`Style: ${item.style} | Level: ${item.level}`} />
          <div>Downloaded on 2024-07-22</div>
        </List.Item>
      )}
    />
  </Card>
);