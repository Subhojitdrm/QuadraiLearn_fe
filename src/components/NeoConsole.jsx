import React, { useMemo } from 'react';
import { Form, Input, Radio, Select, Tooltip, Button, Typography } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import WritingAnimation from './WritingAnimation';

// --- CONSTANT OPTIONS ---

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
  { value: 'Academic', label: 'Academic Book/Study Note' },
  { value: 'Non-Technical', label: 'Non-Technical Book' },
  { value: 'Practical Guide', label: 'Practical Guide' },
  { value: 'Story-based', label: 'Story-based / Narrative' },
  { value: 'Academic Project Work', label: 'Academic Project/Thesis Report' },
];

const AUDIENCE_OPTIONS = [
  { value: 'School Academic', label: 'School Student (CBSE, State Boards, etc.)' },
  { value: 'College Academic', label: 'College Student (Engineering, Arts, Science, Commerce)' },
  { value: 'Govt Exam Aspirant', label: 'Government Exam Aspirant (UPSC, SSC, PSC)' },
  { value: 'Tech Professional', label: 'Tech Professional / Skill Up' },
  { value: 'Content Creator', label: 'Content Creator (YouTube, Video Scripts)' },
  { value: 'General Reader', label: 'General Reader (Self Knowledge)' },
];

const PURPOSE_OPTIONS = [
  { value: 'Study', label: 'General Study/Self Knowledge' },
  { value: 'Teaching', label: 'Teaching Material' },
  { value: 'Interview Prep', label: 'Job/Tech Interview Preparation' },
  { value: 'Govt Exam Prep', label: 'Govt. Exam Preparation' },
  { value: 'Competitive Exam Prep', label: 'Competitive Exam Guide (GATE, JEE, NEET)' },
  { value: 'Academic Project', label: 'Formal Academic Project/Thesis' },
  { value: 'Video Script', label: 'Video/Content Creation Script' },
  { value: 'Story', label: 'Creative Story/Narrative' },
];

const INDIAN_BOARDS = [
  { value: 'CBSE', label: 'CBSE' },
  { value: 'ICSE/ISC', label: 'ICSE/ISC' },
  { value: 'State Board', label: 'State Board' }, // Needs state selection
  { value: 'Other Indian', label: 'Other Indian Board/University' },
  { value: 'Other International', label: 'Other / International Board' },
];

const INDIAN_STATES = [
  { value: 'Andhra Pradesh', label: 'Andhra Pradesh' },
  { value: 'Assam', label: 'Assam' },
  { value: 'Bihar', label: 'Bihar' },
  { value: 'Gujarat', label: 'Gujarat' },
  { value: 'Karnataka', label: 'Karnataka' },
  { value: 'Kerala', label: 'Kerala' },
  { value: 'Maharashtra', label: 'Maharashtra' },
  { value: 'Odisha', label: 'Odisha' },
  { value: 'Punjab', label: 'Punjab' },
  { value: 'Rajasthan', label: 'Rajasthan' },
  { value: 'Tamil Nadu', label: 'Tamil Nadu' },
  { value: 'Telangana', label: 'Telangana' },
  { value: 'Uttar Pradesh', label: 'Uttar Pradesh' },
  { value: 'West Bengal', label: 'West Bengal' },
  { value: 'Other', label: 'Other State' },
];

const COLLEGE_DEPARTMENTS = [
  { value: 'Engineering/Technology', label: 'Engineering/Technology (B.Tech, M.Tech)' },
  { value: 'Science/Arts/Commerce', label: 'Science/Arts/Commerce (B.Sc, B.A., B.Com)' },
  { value: 'Medical/Paramedical', label: 'Medical/Paramedical' },
  { value: 'Management/MBA', label: 'Management/MBA' },
  { value: 'Law', label: 'Law' },
  { value: 'Other', label: 'Other Department' },
];

// 👇 DEFINITION OF CLASS_OPTIONS
const CLASS_OPTIONS = [
  // School Levels
  { value: 'Class 9', label: 'Class 9' },
  { value: 'Class 10', label: 'Class 10' },
  { value: 'Class 11', label: 'Class 11' },
  { value: 'Class 12', label: 'Class 12' },
];

const COLLEGE_YEAR_SEMESTER = [
  { value: '1st Year/1st-2nd Sem', label: '1st Year / 1st-2nd Sem' },
  { value: '2nd Year/3rd-4th Sem', label: '2nd Year / 3rd-4th Sem' },
  { value: '3rd Year/5th-6th Sem', label: '3rd Year / 5th-6th Sem' },
  { value: '4th Year/7th-8th Sem', label: '4th Year / 7th-8th Sem' },
  { value: 'Post-Graduate', label: 'Post-Graduate (M.Tech, M.Sc, etc.)' },
];

const CENTRAL_EXAMS = [
  { value: 'UPSC Civil Services (IAS/IPS)', label: 'UPSC Civil Services (IAS/IPS)' },
  { value: 'SSC CGL/CHSL', label: 'SSC CGL/CHSL' },
  { value: 'Railway Recruitment Board (RRB)', label: 'Railway Recruitment Board (RRB)' },
  { value: 'IBPS/SBI Bank Exams', label: 'IBPS/SBI Bank Exams' },
  { value: 'Other Central Govt Exam', label: 'Other Central Govt Exam' },
];

const TECH_GOAL_OPTIONS = [
  { value: 'Interview Preparation', label: 'Interview Preparation' },
  { value: 'Skill Up/Certification', label: 'Skill Up/Certification' },
];

const VIDEO_DURATION_OPTIONS = [
  { value: 'Short (1-5 min)', label: 'Short (1-5 min) Video Script' },
  { value: 'Medium (5-15 min)', label: 'Medium (5-15 min) Video Script' },
  { value: 'Long (15+ min)', label: 'Long (15+ min) Video Script' },
];

// --- COMPONENT PROPS AND LOGIC ---

export default function NeoConsole({
  topic, setTopic,
  style, setStyle,
  purpose, setPurpose,
  board, setBoard,
  className, setClassName, // Reused for Year/Semester
  examName, setExamName,
  level, setLevel,
  language, setLanguage,
  onArchitect,
  disabled: formDisabled = false,
  onShowHelp,
  variant = 'default',
  isLoading = false,
  // All state props (ensured these are passed from parent)
  audience, setAudience, 
  department, setDepartment, 
  govType, setGovType, 
  stateName, setStateName, 
  techGoal, setTechGoal, 
  videoDuration, setVideoDuration, 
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
    // Keep existing style/purpose sync for 'Story'
    if (newPurpose === 'Story') {
      setStyle('Story-based');
    } else if (style === 'Story-based' && newPurpose !== 'Story') {
      setStyle('Technical');
    }
    // Sync Project Work style/purpose
    if (newPurpose === 'Academic Project' && style !== 'Academic Project Work') {
      setStyle('Academic Project Work');
    }
  };

  // Helper flags for conditional rendering
  const isSchoolStudent = audience === 'School Academic';
  const isCollegeStudent = audience === 'College Academic';
  const isGovtAspirant = audience === 'Govt Exam Aspirant';
  const isTechProfessional = audience === 'Tech Professional';
  const isContentCreator = audience === 'Content Creator';

  const isAcademicTarget = isSchoolStudent || isCollegeStudent;
  const isGovtExamPurpose = purpose === 'Govt Exam Prep' || isGovtAspirant;
  const isExamPurpose = isGovtExamPurpose || purpose === 'Competitive Exam Prep' || purpose === 'Interview Prep';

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
    
      {/* Target Audience: Crucial for context */}
      <Form.Item label="Target Audience" required>
        <Select value={audience} onChange={setAudience} options={AUDIENCE_OPTIONS} disabled={isFieldDisabled} />
      </Form.Item>

      {/* --- CONDITIONAL FIELDS FOR SCHOOL STUDENTS --- */}
      {isSchoolStudent && (
        <>
          <Form.Item label="Board Name" required>
            <Select
              value={board}
              onChange={setBoard}
              options={INDIAN_BOARDS}
              placeholder="e.g., CBSE, State Board"
              disabled={isFieldDisabled}
            />
          </Form.Item>
          {board === 'State Board' && (
            <Form.Item label="State Name" required>
              <Select value={stateName} onChange={setStateName} options={INDIAN_STATES} disabled={isFieldDisabled} />
            </Form.Item>
          )}
          <Form.Item label="Class" required>
            <Select
              value={className}
              onChange={setClassName}
              // 👇 CLASS_OPTIONS is used here
              options={CLASS_OPTIONS.filter(o => o.value.startsWith('Class'))}
              placeholder="e.g., Class 10 or Class 12"
              disabled={isFieldDisabled}
            />
          </Form.Item>
        </>
      )}

      {/* --- CONDITIONAL FIELDS FOR COLLEGE STUDENTS --- */}
      {isCollegeStudent && (
        <>
          <Form.Item label="Department/Course" required>
            <Select value={department} onChange={setDepartment} options={COLLEGE_DEPARTMENTS} disabled={isFieldDisabled} />
          </Form.Item>
          <Form.Item label="Year / Semester" required>
            <Select value={className} onChange={setClassName} options={COLLEGE_YEAR_SEMESTER} disabled={isFieldDisabled} />
          </Form.Item>
        </>
      )}

      {/* --- CONDITIONAL FIELDS FOR GOVT EXAM ASPIRANTS/PURPOSE --- */}
      {isGovtExamPurpose && (
        <>
          <Form.Item label="Target Government Level" required>
            <Radio.Group value={govType} onChange={(e) => setGovType(e.target.value)} disabled={isFieldDisabled}>
              <Radio value="Central">Central (UPSC, SSC, IBPS)</Radio>
              <Radio value="State">State (PSC, State Police, etc.)</Radio>
            </Radio.Group>
          </Form.Item>

          {govType === 'Central' && (
            <Form.Item label="Central Exam Name" required>
              <Select value={examName} onChange={setExamName} options={CENTRAL_EXAMS} disabled={isFieldDisabled} />
            </Form.Item>
          )}

          {govType === 'State' && (
            <>
              <Form.Item label="Target State" required>
                <Select value={stateName} onChange={setStateName} options={INDIAN_STATES} disabled={isFieldDisabled} />
              </Form.Item>
              <Form.Item label="State Exam Name" required>
                <Input value={examName} onChange={(e) => setExamName(e.target.value)} placeholder="e.g., WBPSC, TNPSC Group 4" disabled={isFieldDisabled} />
              </Form.Item>
            </>
          )}
        </>
      )}

      {/* --- CONDITIONAL FIELDS FOR TECH PROFESSIONAL --- */}
      {isTechProfessional && (
        <Form.Item label="Goal Focus" required>
          <Select value={techGoal} onChange={setTechGoal} options={TECH_GOAL_OPTIONS} disabled={isFieldDisabled} />
        </Form.Item>
      )}

      {/* --- CONDITIONAL FIELDS FOR CONTENT CREATOR --- */}
      {isContentCreator && (
        <Form.Item label="Video Duration Goal" required>
          <Select value={videoDuration} onChange={setVideoDuration} options={VIDEO_DURATION_OPTIONS} disabled={isFieldDisabled} />
        </Form.Item>
      )}

      {/* --- STANDARD FIELDS --- */}
      
      <Form.Item label="Book Style" required>
        <Select value={style} onChange={handleStyleChange} options={STYLE_OPTIONS} disabled={isFieldDisabled} />
      </Form.Item>

      <Form.Item label="Purpose" required>
        <Select value={purpose} onChange={handlePurposeChange} options={purposeOptionsWithTooltips} disabled={isFieldDisabled} />
      </Form.Item>

      {/* Show general Exam/Certification name if not covered by Govt Exam section */}
      {isExamPurpose && !isGovtExamPurpose && (
        <Form.Item label="Target Exam / Certification Name" required>
          <Input
            value={examName}
            onChange={(e) => setExamName(e.target.value)}
            placeholder="e.g., GATE, JEE Mains, AWS Cloud Practitioner"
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
        {showLoadingState ? 'Preparing your outline...' : 'Create the Chapters'}
      </Button>
    </Form>
  );

  // --- Mobile and Desktop UI structure remains the same ---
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