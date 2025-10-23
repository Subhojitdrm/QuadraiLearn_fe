import React from 'react';
import { Card } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';

export default function BookCard({ book, onSelect, onDelete }) {
  const cleanTitle = book.title?.replace(/ - (Beginner|Advanced)$/i, '').trim() || 'Untitled Study Guide';
  const authorName = book.author || book.created_by || 'QuadraiLearn AI';
  const authorInitial = authorName.trim().charAt(0).toUpperCase() || 'Q';
  const totalChapters = Array.isArray(book.outline) ? book.outline.length : 0;
  const progress = Number.isFinite(book.progress) ? Math.min(Math.max(book.progress, 0), 100) : 0;

  const cardId = parseInt(book.id, 10) || 0;
  const palette = [
    {
      cardBg: '#dbeafe',
      avatarBg: 'linear-gradient(135deg, #facc15 0%, #f97316 100%)',
      trackBg: '#bfdbfe',
      fillBg: 'linear-gradient(90deg, #f97316 0%, #fb923c 100%)',
    },
    {
      cardBg: '#fef3c7',
      avatarBg: 'linear-gradient(135deg, #fbbf24 0%, #fb923c 100%)',
      trackBg: '#fde68a',
      fillBg: 'linear-gradient(90deg, #fb923c 0%, #f59e0b 100%)',
    },
  ];
  const paletteChoice = palette[Math.abs(cardId) % palette.length];

  const progressSummary = totalChapters
    ? `${Math.min(totalChapters, Math.round((progress / 100) * totalChapters))}/${totalChapters}`
    : `${progress}%`;

  return (
    <Card
      className="book-card-redesigned"
      hoverable
      style={{
        background: paletteChoice.cardBg,
        '--book-progress-track': paletteChoice.trackBg,
        '--book-progress-fill': paletteChoice.fillBg,
      }}
      styles={{ body: { padding: 0 } }}
      onClick={() => onSelect(book)}
    >
      <div className="book-card-horizontal">
        <div
          className="book-card-avatar"
          style={{ background: paletteChoice.avatarBg }}
        >
          {authorInitial}
        </div>

        <div className="book-card-info">
          <div className="book-card-title-row">
            <div className="book-card-title">{cleanTitle}</div>
          </div>
          <div className="book-card-tags">
            {book.style && <span className="book-card-tag">{book.style}</span>}
            {book.level && <span className="book-card-tag">{book.level}</span>}
          </div>
          <div className="book-card-progress-row">
            <div className="book-card-progress-bar">
              <span
                className="book-card-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="book-card-progress-count">{progressSummary}</span>
          </div>
        </div>

        <button
          type="button"
          className="book-card-delete-fab"
          aria-label="Delete book"
          onClick={(e) => { e.stopPropagation(); onDelete(book); }}
        >
          <DeleteOutlined />
        </button>
      </div>
    </Card>
  );
}
