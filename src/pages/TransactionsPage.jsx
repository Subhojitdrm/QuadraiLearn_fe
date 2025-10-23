import React, { useEffect, useState } from 'react';
import { Card, Typography, Table, Tag } from 'antd';
import { TransactionOutlined } from '@ant-design/icons';

export const TransactionsPage = () => {
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 768 : false);
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const columns = [
    { title: 'Date', dataIndex: 'date', key: 'date' },
    { title: 'Description', dataIndex: 'description', key: 'description' },
    { title: 'Amount', dataIndex: 'amount', key: 'amount' },
    { title: 'Status', key: 'status', render: (_, { status }) => <Tag color={status === 'Completed' ? 'success' : 'processing'}>{status}</Tag> },
  ];
  const data = [
    { key: '1', date: '2024-07-20', description: 'Purchase - Pro Pack (120 Tokens)', amount: '$10.00', status: 'Completed' },
    { key: '2', date: '2024-06-15', description: 'Purchase - Starter Pack (50 Tokens)', amount: '$5.00', status: 'Completed' },
  ];
  return (
    <Card>
      <Typography.Title level={2} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}><TransactionOutlined /> Transactions</Typography.Title>
      {isMobile ? (
        <div className="transactions-list">
          {data.map(item => (
            <div key={item.key} className="transaction-item">
              <div className="ti-row"><span className="ti-label">Date</span><span className="ti-value">{item.date}</span></div>
              <div className="ti-row"><span className="ti-label">Description</span><span className="ti-value">{item.description}</span></div>
              <div className="ti-row"><span className="ti-label">Amount</span><span className="ti-value">{item.amount}</span></div>
              <div className="ti-row"><span className="ti-label">Status</span><span className="ti-value"><Tag color={item.status === 'Completed' ? 'success' : 'processing'}>{item.status}</Tag></span></div>
            </div>
          ))}
        </div>
      ) : (
        <Table columns={columns} dataSource={data} pagination={false} scroll={{ x: true }} />
      )}
    </Card>
  );
};
