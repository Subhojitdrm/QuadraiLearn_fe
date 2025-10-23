import React from 'react';
import { Button, Tooltip, Popconfirm, Space } from 'antd';
import {
  EditOutlined,
  LockOutlined,
  CheckCircleTwoTone,
  DownloadOutlined,
  SaveOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import WritingAnimation from './WritingAnimation';

export default function OutlineBoard({
  outline,
  chapters,
  onGenerateOne,
  onGenerateSubsection,
  onGenerateAll,
  onDownload,
  onMockTest,
  onSaveBook,
  saveLoading,
  isModal = false,
  isDraft,
  onClearDraft,
  onSubsectionTypeChange,
  isMobile = false,
}) {
  const rows = (outline?.chapters || []).map((ch, idx) => ({
    n: idx + 1,
    title: ch.title,
    state: chapters[idx + 1]?.state,
  }));

  const mobileStartButton = (
    <Button
      onClick={onSaveBook}
      type="primary"
      size="large"
      className="outline-mobile-card__cta"
      loading={saveLoading}
      disabled={saveLoading}
    >
      {saveLoading ? 'Creating...' : 'Start Creating Book (5 Tokens)'}
    </Button>
  );

  const desktopStartButton = (
    <Button
      onClick={onSaveBook}
      type="primary"
      size="middle"
      className={`cta ${isModal ? 'modal-cta' : ''}`}
      loading={saveLoading}
      disabled={saveLoading}
      icon={!saveLoading ? <SaveOutlined /> : null}
    >
      {saveLoading ? 'Creating...' : 'Start Creating Book (5 Tokens)'}
    </Button>
  );

  const mobileClearButton = !isDraft || saveLoading ? (
    <Button icon={<DeleteOutlined />} danger disabled className="outline-mobile-card__clear">
      Clear Draft
    </Button>
  ) : (
    <Popconfirm
      title="Clear saved draft?"
      description="This will remove the saved outline and chapters for this topic. Are you sure?"
      onConfirm={onClearDraft}
      okText="Yes, clear it"
      cancelText="No"
    >
      <Button icon={<DeleteOutlined />} danger className="outline-mobile-card__clear">
        Clear Draft
      </Button>
    </Popconfirm>
  );

  const desktopClearButton = isDraft ? (
    <Popconfirm
      title="Clear saved draft?"
      description="This will remove the saved outline and chapters for this topic. Are you sure?"
      onConfirm={onClearDraft}
      okText="Yes, clear it"
      cancelText="No"
    >
      <Button icon={<DeleteOutlined />} danger disabled={saveLoading}>
        Clear Draft
      </Button>
    </Popconfirm>
  ) : null;

  const headerActions = isMobile ? (
    <div className="outline-mobile-card__actions">
      <div className="outline-mobile-card__cta-row">
        {mobileStartButton}
        {mobileClearButton}
      </div>
      {saveLoading && (
        <div className="outline-mobile-card__loader">
          <WritingAnimation />
          <span className="outline-mobile-card__loader-text">Creating your book...</span>
        </div>
      )}
      {!isModal && (
        <Button
          block
          className="outline-mobile-card__secondary"
          onClick={onGenerateAll}
          disabled={saveLoading}
        >
          Generate All Chapters
        </Button>
      )}
    </div>
  ) : (
    <Space align="center" size="large">
      {desktopStartButton}
      {desktopClearButton}
      {!isModal && (
        <Button onClick={onGenerateAll} disabled={saveLoading}>
          Synthesize Chapters
        </Button>
      )}
    </Space>
  );

  const headerSection = (
    <div className={isMobile ? 'outline-mobile-card__header' : 'outline-board-header'}>
      <div>
        <h3 className={isMobile ? 'outline-mobile-card__title' : undefined}>Your Book's Outline</h3>
        {isMobile && (
          <p className="outline-mobile-card__subtitle">
            Preview the chapters for this topic. Generate individual chapters or complete the entire book when you are ready.
          </p>
        )}
      </div>
      {headerActions}
    </div>
  );

  const boardSection = (
    <div className={`blueprint-board${isMobile ? ' blueprint-board--mobile' : ''}`}>
      {rows.map((row, chapterIdx) => (
        <div
          key={row.n}
          className={`blueprint-item ${isMobile ? 'blueprint-item--mobile' : ''} state-${row.state || 'locked'}`}
        >
          <div className="blueprint-marker">
            <div className="blueprint-number">{row.n}</div>
          </div>
          <div className="blueprint-content">
            <div className="blueprint-header">
              <h4 className={`blueprint-title${isMobile ? ' blueprint-title--mobile' : ''}`}>
                {row.title || `Chapter ${row.n}`}
              </h4>
              <div className={`blueprint-meta${isMobile ? ' blueprint-meta--mobile' : ''}`}>
                {row.state === 'done' && !isModal && (
                  <span className="tag green">
                    <CheckCircleTwoTone twoToneColor="#52c41a" /> Ready
                  </span>
                )}
                {row.state === 'pending' && !isModal && (
                  <Button
                    size={isMobile ? 'middle' : 'small'}
                    type="primary"
                    onClick={() => onGenerateOne(row.n)}
                  >
                    Generate Chapter (5 Tokens)
                  </Button>
                )}
                {row.state === 'writing' && <span className="tag orange">Writing...</span>}
                {(!row.state || row.state === 'locked') && (
                  <span className="tag">
                    <LockOutlined /> Locked
                  </span>
                )}
              </div>
            </div>
            <div className="blueprint-subsections">
              {(outline.chapters[chapterIdx]?.subsections || []).map((sub, subIdx) => (
                <div
                  key={`${row.n}-${subIdx}`}
                  className={`subsection-item-simple${isMobile ? ' subsection-item-simple--mobile' : ''}`}
                >
                  <span className="subsection-title">{sub}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="blueprint-sider">
            <div className={`blueprint-actions${isMobile ? ' blueprint-actions--mobile' : ''}`}>
              {row.state === 'done' && !isModal && (
                <>
                  <Button
                    size={isMobile ? 'middle' : 'small'}
                    className="btn-download"
                    icon={<DownloadOutlined />}
                    onClick={() => onDownload(row.n)}
                  >
                    PDF
                  </Button>
                  <Button
                    size={isMobile ? 'middle' : 'small'}
                    onClick={() => onMockTest(row.n)}
                  >
                    Mock Test
                  </Button>
                </>
              )}
              {!isModal && !isMobile && (
                <Tooltip title="Edit Chapter Title (coming soon)">
                  <Button size="small" icon={<EditOutlined />} disabled />
                </Tooltip>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  if (isMobile) {
    return (
      <div className="outline-mobile-card">
        {headerSection}
        <div className="outline-mobile-card__body">{boardSection}</div>
      </div>
    );
  }

  return (
    <div className="surface scrollable-outline">
      {headerSection}
      {boardSection}
    </div>
  );
}






