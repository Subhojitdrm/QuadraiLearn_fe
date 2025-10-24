import React from 'react';
import { Menu } from 'antd';
import { UserOutlined, EditOutlined, PlusCircleOutlined, DownloadOutlined, TransactionOutlined, LogoutOutlined } from '@ant-design/icons';
import LibraryProfileSection from './LibraryProfileSection';
export default function LibraryHeader({ onMenuSelect, bookCount, onLogout, user }) {
    return (
        <div className="library-header-card library-header-card--library">
            <LibraryProfileSection bookCount={bookCount} user={user} />
            <div className="profile-menu-card">
                <Menu
                    mode="inline"
                    className="profile-menu"
                    defaultSelectedKeys={['profile']}
                    onClick={({ key }) => {
                        if (key === 'logout') {
                            onLogout();
                        } else {
                            onMenuSelect(key);
                        }
                    }}
                    items={[
                        { key: 'edit-profile', icon: <EditOutlined />, label: 'Edit Profile' },
                        { key: 'add-token', icon: <PlusCircleOutlined />, label: 'Add Token' },
                        { key: 'downloads', icon: <DownloadOutlined />, label: 'My Downloads' },
                        { key: 'transactions', icon: <TransactionOutlined />, label: 'Transactions' },
                        { key: 'logout', icon: <LogoutOutlined />, label: 'Logout', danger: true },
                    ]}
                />
            </div>
        </div>
    );
}
