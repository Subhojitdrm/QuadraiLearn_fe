import React, { useState, useEffect } from 'react';
import { Typography, Avatar } from 'antd';
import { UserOutlined, ThunderboltOutlined, RiseOutlined } from '@ant-design/icons';

export default function MockTestProfileSection() {
    const [user, setUser] = useState(null);
    // Mock performance data for now
    const mockPerformance = 78;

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
            <div className="profile-stats-bar-v2">
                <div className="stat-card performance">
                    <div className="stat-card-value">{mockPerformance}%</div>
                    <div className="stat-card-label"><RiseOutlined /> Performance</div>
                </div>
                <div className="stat-card tokens">
                    <div className="stat-card-value">30</div>
                    <div className="stat-card-label"><ThunderboltOutlined /> Tokens</div>
                </div>
            </div>
        </div>
    );
}