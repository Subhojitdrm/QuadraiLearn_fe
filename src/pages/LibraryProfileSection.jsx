import React, { useState, useEffect, useMemo } from 'react';
import { Typography, Avatar } from 'antd';
import { UserOutlined, ThunderboltOutlined, BookOutlined } from '@ant-design/icons';

const formatDashboardDate = () =>
  new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date());

export default function LibraryProfileSection({ bookCount }) {
  const [user, setUser] = useState(null);
  const [tokenCount, setTokenCount] = useState(localStorage.getItem('token_count') || 0);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const dashboardDate = useMemo(formatDashboardDate, []);
  const displayName = user ? (user.name || user.username) : 'Explorer';

  return (
    <section className="profile-dashboard">
      <div className="profile-dashboard__header">
        <div className="profile-dashboard__heading">
          <span className="profile-dashboard__date">{dashboardDate}</span>
          <Typography.Title level={4} className="profile-dashboard__title">
            Learning Snapshot
          </Typography.Title>
          <Typography.Text className="profile-dashboard__subtitle">
            Welcome back, {displayName}. Continue building your personalised knowledge journey.
          </Typography.Text>
        </div>
        <Avatar size={72} icon={<UserOutlined />} className="profile-dashboard__avatar" />
      </div>

      <div className="profile-dashboard__stats">
        <div className="profile-dashboard__stat profile-dashboard__stat--books">
          <div className="profile-dashboard__stat-header">
            <BookOutlined />
            <span>Books</span>
          </div>
          <div className="profile-dashboard__stat-value">{bookCount}</div>
          <div className="profile-dashboard__stat-caption">AI-crafted titles in your library</div>
        </div>
        <div className="profile-dashboard__stat profile-dashboard__stat--tokens">
          <div className="profile-dashboard__stat-header">
            <ThunderboltOutlined />
            <span>Tokens</span>
          </div>
          <div className="profile-dashboard__stat-value">{tokenCount}</div>
          <div className="profile-dashboard__stat-caption">Credits available for new books</div>
        </div>
      </div>

      
    </section>
  );
}
