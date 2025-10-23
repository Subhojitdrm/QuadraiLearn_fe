import React from 'react';
import { Card, Skeleton } from 'antd';

export default function BookCardSkeleton() {
  return (
    <Card className="book-card-redesigned">
      <div className="book-card-horizontal">
        <Skeleton.Avatar active size={80} shape="circle" />

        <div className="book-card-info">
          <div className="book-card-title-row">
            <Skeleton.Input active size="default" style={{ width: 200, height: 24 }} />
          </div>
          <div className="book-card-tags" style={{ gap: 8 }}>
            <Skeleton.Button active size="small" style={{ width: 90, borderRadius: 8 }} />
            <Skeleton.Button active size="small" style={{ width: 70, borderRadius: 8 }} />
          </div>
          <div className="book-card-progress-row">
            <Skeleton.Button
              active
              block
              style={{ height: 10, borderRadius: 999 }}
            />
            <Skeleton.Input active size="small" style={{ width: 60, height: 14 }} />
          </div>
        </div>

        <Skeleton.Button active shape="circle" size="large" />
      </div>
    </Card>
  );
}
