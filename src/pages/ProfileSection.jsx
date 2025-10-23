import React, { useState, useEffect } from 'react';
import { Typography, Avatar } from 'antd';
import { UserOutlined, BookOutlined, ThunderboltOutlined } from '@ant-design/icons';

export default function ProfileSection({ bookCount }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  return (
    <div className="profile-section">
      <Avatar size={64} icon={<UserOutlined />} />
      <Typography.Title level={4} style={{ margin: '12px 0 0 0' }}>{user ? (user.name || user.username) : 'User'}</Typography.Title>
      <div className="profile-stats-bar">
        <div className="profile-stat-item"><BookOutlined /> {bookCount} Books</div>
        <div className="profile-stat-item"><ThunderboltOutlined /> 30 Tokens</div>
      </div>
    </div>
  );
}