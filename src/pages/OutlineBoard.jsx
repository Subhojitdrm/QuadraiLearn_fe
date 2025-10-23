import React from 'react';
import { List, Typography, Button, Space, Tag } from 'antd';
import { SaveOutlined, CheckCircleOutlined, LoadingOutlined } from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;

const getStatusTag = (state) => {
  switch (state) {
    case 'writing':
      return <Tag icon={<LoadingOutlined spin />} color="processing">Writing...</Tag>;
    case 'done':
      return <Tag icon={<CheckCircleOutlined />} color="success">Done</Tag>;
    default:
      return <Tag color="default">Pending</Tag>;
  }
};

export default function OutlineBoard({
  chapters,
  chapterStates,
  onSaveBook,
  saveLoading,
  isModal,
}) {
  if (!chapters || chapters.length === 0) {
    return null;
  }

  return (
    <div className="outline-board">
      <div className="outline-header">
        <Title level={4} style={{ margin: 0 }}>
          Your Book's Outline
        </Title>
        {!isModal && (
          <Button
            type="primary"
            icon={<SaveOutlined />}
            onClick={onSaveBook}
            loading={saveLoading}
            className="cta"
          >
            Save Book to Library
          </Button>
        )}
      </div>

      <List
        itemLayout="vertical"
        dataSource={chapters}
        renderItem={(chapter, index) => {
          const chapterNumber = index + 1;
          const state = chapterStates[chapterNumber]?.state || 'pending';

          return (
            <List.Item
              key={chapterNumber}
              className={`chapter-item chapter-item-${state}`}
            >
              <div className="chapter-item-header">
                <Title level={5} style={{ flex: 1, margin: 0 }}>
                  {chapterNumber}. {chapter.title}
                </Title>
                <Space>{getStatusTag(state)}</Space>
              </div>
              {chapter.subsections && chapter.subsections.length > 0 && (
                <List
                  size="small"
                  dataSource={chapter.subsections}
                  renderItem={(subsection) => (
                    <List.Item className="subsection-item">
                      <Text type="secondary">- {subsection}</Text>
                    </List.Item>
                  )}
                  className="subsection-list"
                />
              )}
            </List.Item>
          );
        }}
      />
    </div>
  );
}



