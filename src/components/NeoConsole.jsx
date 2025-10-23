import React, { useMemo } from 'react';
import { Form, Input, Radio, Select, Tooltip, Button, Typography } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import WritingAnimation from './WritingAnimation';

const LANG_OPTIONS = [
  { value: '', label: 'English (Default)' },
  { value: 'Arabic', label: 'Arabic' },
  { value: 'Bengali', label: 'Bengali' },
  { value: 'Chinese (Simplified)', label: 'Chinese (Simplified)' },
  { value: 'Chinese (Traditional)', label: 'Chinese (Traditional)' },
  { value: 'Dutch', label: 'Dutch' },
  { value: 'French', label: 'French' },
  { value: 'German', label: 'German' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'Indonesian', label: 'Indonesian' },
  { value: 'Italian', label: 'Italian' },
  { value: 'Japanese', label: 'Japanese' },
  { value: 'Kannada', label: 'Kannada' },
  { value: 'Korean', label: 'Korean' },
  { value: 'Polish', label: 'Polish' },
  { value: 'Portuguese', label: 'Portuguese' },
  { value: 'Russian', label: 'Russian' },
  { value: 'Spanish', label: 'Spanish' },
  { value: 'Tamil', label: 'Tamil' },
  { value: 'Telugu', label: 'Telugu' },
  { value: 'Thai', label: 'Thai' },
  { value: 'Turkish', label: 'Turkish' },
  { value: 'Vietnamese', label: 'Vietnamese' },
];

const STYLE_OPTIONS = [
  { value: 'Technical', label: 'Technical Book' },
  { value: 'Academic', label: 'Academic Book' },
  { value: 'Non-Technical', label: 'Non-Technical Book' },
  { value: 'Practical Guide', label: 'Practical Guide' },
  { value: 'Story-based', label: 'Story-based / Narrative' },
];

const PURPOSE_OPTIONS = [
  { value: 'Study', label: 'Personal Study' },
  { value: 'Teaching', label: 'Teaching Material' },
  { value: 'Interview Prep', label: 'Interview Preparation' },
  { value: 'Exam Prep', label: 'Exam Preparation' },
  { value: 'Self Knowledge', label: 'General Knowledge' },
  { value: 'Story', label: 'Creative Story' },
];

export default function NeoConsole({
  topic, setTopic,
  style, setStyle,
  purpose, setPurpose,
  board, setBoard,
  className, setClassName,
  examName, setExamName,
  level, setLevel,
  language, setLanguage,
  onArchitect,
  disabled: formDisabled = false,
  onShowHelp,
  variant = 'default',
  isLoading = false,
}) {
  const purposeOptionsWithTooltips = useMemo(() => {
    if (style === 'Story-based') {
      return PURPOSE_OPTIONS.map((opt) =>
        opt.value === 'Story'
          ? opt
          : { ...opt, disabled: true, title: "The 'Story-based' style is best for the 'Creative Story' purpose." },
      );
    }
    return PURPOSE_OPTIONS;
  }, [style]);

  const handleStyleChange = (newStyle) => {
    setStyle(newStyle);
    if (newStyle === 'Story-based') {
      setPurpose('Story');
    }
  };

  const handlePurposeChange = (newPurpose) => {
    setPurpose(newPurpose);
    if (newPurpose === 'Story') {
      setStyle('Story-based');
    } else if (style === 'Story-based' && newPurpose !== 'Story') {
      setStyle('Technical');
    }
  };

  const isSubmitDisabled = !topic || topic.trim().length < 3;
  const isMobileVariant = variant === 'mobile';
  const showLoadingState = isMobileVariant && isLoading;
  const isFieldDisabled = formDisabled || isLoading;
  const isButtonDisabled = isSubmitDisabled || formDisabled || isLoading;

  const renderForm = () => (
    <Form
      layout="vertical"
      className={[
        isMobileVariant ? 'create-book-mobile-card__form' : '',
        showLoadingState ? 'is-loading' : '',
      ].filter(Boolean).join(' ')}
    >
      <Form.Item label="Topic" required>
        <Tooltip title="Examples: CNNs vs Transformers, Indian History 1200-1700, Renaissance Art">
          <Input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            size="large"
            disabled={isFieldDisabled}
          />
        </Tooltip>
        <div className="hint">3-120 characters</div>
      </Form.Item>

      <Form.Item label="Book Style" required>
        <Select value={style} onChange={handleStyleChange} options={STYLE_OPTIONS} disabled={isFieldDisabled} />
      </Form.Item>

      {style === 'Academic' && (
        <>
          <Form.Item label="Board (e.g., CBSE, ICSE)">
            <Input value={board} onChange={(e) => setBoard(e.target.value)} placeholder="Optional" disabled={isFieldDisabled} />
          </Form.Item>
          <Form.Item label="Class (e.g., 10, 12)">
            <Input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="Optional" disabled={isFieldDisabled} />
          </Form.Item>
        </>
      )}

      <Form.Item label="Purpose" required>
        <Select value={purpose} onChange={handlePurposeChange} options={purposeOptionsWithTooltips} disabled={isFieldDisabled} />
      </Form.Item>

      {purpose === 'Exam Prep' && (
        <Form.Item label="Exam Name (e.g., UPSC, NEET)" required>
          <Input
            value={examName}
            onChange={(e) => setExamName(e.target.value)}
            placeholder="Name of the exam"
            disabled={isFieldDisabled}
          />
        </Form.Item>
      )}

      <Form.Item label="Level" required>
        <Radio.Group className="creative-radio" value={level} onChange={(e) => setLevel(e.target.value)} disabled={isFieldDisabled}>
          <Radio.Button value="Beginner">Beginner</Radio.Button>
          <Radio.Button value="Advanced">Advanced</Radio.Button>
        </Radio.Group>
      </Form.Item>

      <Form.Item label="Language">
        <Select
          showSearch
          value={language}
          onChange={setLanguage}
          options={LANG_OPTIONS}
          placeholder="Search or select a language"
          filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
          disabled={isFieldDisabled}
        />
      </Form.Item>

      <Button
        type="primary"
        size="large"
        block
        disabled={isButtonDisabled}
        onClick={onArchitect}
        className={[
          isMobileVariant ? 'create-book-mobile-card__cta' : '',
          showLoadingState ? 'is-loading' : '',
        ].filter(Boolean).join(' ')}
      >
        {showLoadingState ? 'Preparing your outline...' : 'Create the Chapters (5 Tokens)'}
      </Button>
    </Form>
  );

  if (isMobileVariant) {
    return (
      <div className={`create-book-mobile-card${formDisabled ? ' is-disabled' : ''}`}>
        <div className="create-book-mobile-card__banner">
          <div className="create-book-mobile-card__banner-text">
            <Typography.Title level={3} className="create-book-mobile-card__title">
              Create a New Book
            </Typography.Title>
            <Typography.Paragraph className="create-book-mobile-card__caption">
              Transform any topic into a personalised study guide in just a few taps.
            </Typography.Paragraph>
          </div>
          {onShowHelp && (
            <button type="button" className="create-book-mobile-card__help" onClick={onShowHelp}>
              <InfoCircleOutlined /> How it works
            </button>
          )}
        </div>
        <div className="create-book-mobile-card__content">
          {showLoadingState && (
            <div className="create-book-mobile-card__loader">
              <WritingAnimation />
              <Typography.Text type="secondary" className="create-book-mobile-card__loader-text">
                Give us a moment while we draft your study blueprint.
              </Typography.Text>
            </div>
          )}
          {renderForm()}
        </div>
        <div className="create-book-mobile-card__shadow" />
      </div>
    );
  }

  return (
    <div className={`console ${formDisabled ? 'console-disabled' : ''}`}>
      <div
        className="scrollable-outline"
        style={{
          padding: '16px 24px 0',
          maxHeight: '70vh',
          overflowY: 'auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 16 }}>
          <Typography.Title level={4} style={{ margin: 0 }}>Create a New Book</Typography.Title>
          {onShowHelp && (
            <Button size="small" type="default" className="help-inline-btn" icon={<InfoCircleOutlined />} onClick={onShowHelp}>
              How it works
            </Button>
          )}
        </div>
        {renderForm()}
      </div>
      <div className="console-footer" style={{ padding: '12px 24px' }} />
    </div>
  );
}
