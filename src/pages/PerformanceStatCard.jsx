import React from 'react';
import { Statistic, Typography } from 'antd';

const { Title } = Typography;

const cardStyles = {
  'Average Score': { background: 'linear-gradient(135deg, #e6f7ff, #f0f5ff)', color: '#096dd9', iconColor: '#1677ff' },
  'Tests Taken': { background: 'linear-gradient(135deg, #f9f0ff, #f6f2ff)', color: '#531dab', iconColor: '#722ed1' },
  'Highest Score': { background: 'linear-gradient(135deg, #f6ffed, #f1f9e9)', color: '#389e0d', iconColor: '#52c41a' },
};

export default function PerformanceStatCard({ title, value, prefix, suffix, precision }) {
  const style = cardStyles[title] || {};

  return (
    <div className="performance-stat-card" style={{ background: style.background, color: style.color }}>
      <div className="performance-stat-icon" style={{ color: style.iconColor }}>
        {prefix}
      </div>
      <Statistic title={<Title level={5} style={{ color: 'inherit', marginBottom: 0 }}>{title}</Title>} value={value} suffix={suffix} precision={precision} valueStyle={{ color: style.color, fontWeight: 600 }} />
    </div>
  );
}