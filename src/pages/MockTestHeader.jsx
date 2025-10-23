import React from 'react';
import { Menu } from 'antd';
import { UserOutlined, EditOutlined, PlusCircleOutlined, TransactionOutlined, LogoutOutlined, LineChartOutlined, PlayCircleOutlined, FileAddOutlined } from '@ant-design/icons';
import MockTestProfileSection from './MockTestProfileSection';

export default function MockTestHeader({ onMenuSelect, onLogout }) {
    return (
        <div className="library-header-card">
            <div className="profile-banner" />
            <MockTestProfileSection />
            <Menu
                mode="inline"
                className="profile-menu"
                defaultSelectedKeys={['mock-tests']}
                onClick={({ key }) => {
                    if (key === 'logout') {
                        onLogout();
                    } else {
                        onMenuSelect(key);
                    }
                }}
                items={[
                    { key: 'performance', icon: <LineChartOutlined />, label: 'Mock Test Performance' },
                    { key: 'give-test', icon: <PlayCircleOutlined />, label: 'Give Test' },
                    { key: 'add-test', icon: <FileAddOutlined />, label: 'Add Test' },
                    { key: 'mock-tests', icon: <UserOutlined />, label: 'My Mock Tests' },
                    { key: 'edit-profile', icon: <EditOutlined />, label: 'Edit Profile' },
                    { key: 'add-token', icon: <PlusCircleOutlined />, label: 'Add Token' },
                    { key: 'transactions', icon: <TransactionOutlined />, label: 'Transactions' },
                    { key: 'logout', icon: <LogoutOutlined />, label: 'Logout', danger: true },
                ]}
            />
        </div>
    );
}