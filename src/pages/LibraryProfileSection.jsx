import React, { useState, useEffect, useMemo } from 'react';
import { Typography, Avatar } from 'antd';
import { UserOutlined, ThunderboltOutlined, BookOutlined } from '@ant-design/icons';
import { useTokens } from '../context/TokenContext';

const formatDashboardDate = () =>
  new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date());

export default function LibraryProfileSection({ bookCount, user }) {
  const { balance: contextTokenBalance } = useTokens(); // Use the balance from context

  useEffect(() => {
    const handleStorageChange = () => {
      // This is a simple way to force a re-render when storage changes,
      // but the primary data now comes from the `user` prop.
      // A more advanced context-based solution could replace this.
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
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
          <div className="profile-dashboard__stat-value">{user?.tokens ?? 0}</div>
          <div className="profile-dashboard__stat-caption">Credits available for new books</div>
        </div>
      </div>

      
    </section>
  );
}
