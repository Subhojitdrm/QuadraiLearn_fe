import React from 'react';
import { Button, Typography, Card, Avatar, Collapse, Rate } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ThunderboltOutlined, EditOutlined, BookOutlined, DownloadOutlined, GlobalOutlined, QuestionCircleOutlined, PlusOutlined, MinusOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { motion, useReducedMotion } from 'motion/react';
import './home.css'; // Assume this file will be updated with the new styles

const { Title, Paragraph } = Typography;

// --- Helper for Thematic Coloring/Styling ---

// A helper component to give the cards a more dynamic, unique look
const StyledCard = ({ children, className = '', hoverEffect = false, ...props }) => (
    <Card
        className={`styled-card ${className} ${hoverEffect ? 'hover-shadow' : ''}`}
        variant="borderless"
        {...props}
    >
        {children}
    </Card>
);

const MotionSection = ({ children, className = '', delay = 0.05 }) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <section className={className}>{children}</section>;
  }

  return (
    <motion.section
      className={className}
      initial={{ opacity: 0, y: 42 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.35, margin: '0px 0px -80px' }}
      transition={{ duration: 0.9, delay, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </motion.section>
  );
};

const AnimatedStatValue = ({ end, decimals = 0, suffix = '' }) => {
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = React.useState(() => Number(end).toFixed(decimals));

  React.useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(Number(end).toFixed(decimals));
      return;
    }

    const start = 0;
    const duration = 1200;
    const startTime = performance.now();

    let frameId;
    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      const current = start + (end - start) * eased;
      setDisplayValue(current.toFixed(decimals));
      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [end, decimals, prefersReducedMotion]);

  return (
    <span className="stat-card-value">
      {Number(displayValue).toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
};

// --- Section Components ---

const heroHighlights = [
  {
    key: 'books',
    icon: ThunderboltOutlined,
    title: 'Books in minutes',
    description: 'Turn any subject into a ready-to-study book featuring summaries, glossaries, and practice questions.',
  },
  {
    key: 'personalise',
    icon: EditOutlined,
    title: 'Personalised structure',
    description: 'Remix chapters, difficulty, and tone in real time with your edits syncing across the full outline.',
  },
  {
    key: 'mock-tests',
    icon: QuestionCircleOutlined,
    title: 'Mock tests auto-linked',
    description: 'Auto-generate adaptive mock tests that mirror the book and track knowledge gaps chapter by chapter.',
  },
];

const heroMetrics = [
  { key: 'time', value: '6 min', label: 'Avg. book build time' },
  { key: 'teams', value: '200+', label: 'Learning teams onboard' },
  { key: 'rating', value: '4.9/5', label: 'Learner satisfaction score' },
];

const coreStats = [
  {
    key: 'books-launched',
    end: 18,
    decimals: 0,
    suffix: 'k+',
    label: 'Books launched',
    description: 'Delivered across 73 disciplines in the last twelve months.',
  },
  {
    key: 'hours-saved',
    end: 120,
    decimals: 0,
    suffix: 'k',
    label: 'Authoring hours saved',
    description: 'Teams accelerate knowledge delivery with automated drafting.',
  },
  {
    key: 'learner-impact',
    end: 1.1,
    decimals: 1,
    suffix: 'M',
    label: 'Learners reached',
    description: 'Employees, students, and creators studying with QuadraiLearn.',
  },
];

const workflowSteps = [
  {
    key: 'describe',
    title: 'Describe the outcome you need',
    description: 'Capture a subject, certification, or upskilling goal. Add tone, reading level, and audience to inform the AI.',
  },
  {
    key: 'shape',
    title: 'Shape the structure with co-authoring',
    description: 'Review and remix chapter outlines instantly. Drag sections, add constraints, and lock in what matters.',
  },
  {
    key: 'enrich',
    title: 'Enrich with practice and visuals',
    description: 'Auto-generate examples, case studies, and mock tests that link back to the chapter concepts that inspired them.',
  },
  {
    key: 'publish',
    title: 'Publish anywhere in one click',
    description: 'Export branded guides, push to your learning hub, or share via library links with usage analytics built-in.',
  },
];

const experienceHighlights = [
  'Instant alignment: AI suggestions stay within the guardrails you set.',
  'Live collaboration: invite SMEs, editors, and reviewers into the same workspace.',
  'Continuous updates: regenerate chapters as knowledge evolves, without starting over.',
];

const capabilityCards = [
  {
    key: 'outline',
    icon: BookOutlined,
    title: 'Adaptive outline engine',
    description: 'Generate full chapter plans and tweak them in-line with instant AI upgrades as you edit.',
  },
  {
    key: 'assessments',
    icon: QuestionCircleOutlined,
    title: 'Assessment studio',
    description: 'Author diagnostic quizzes, timed exams, and scenario-based exercises tied to learning goals.',
  },
  {
    key: 'insights',
    icon: GlobalOutlined,
    title: 'Insight dashboards',
    description: 'Track learner engagement, completion trends, and concept mastery in real time.',
  },
  {
    key: 'distribution',
    icon: DownloadOutlined,
    title: 'Flexible distribution',
    description: 'Export to PDF, ePub, or deliver directly inside your LMS and knowledge base.',
  },
];

const testimonialStories = [
  {
    key: 'priya',
    name: 'Priya S.',
    role: 'UPSC Aspirant',
    quote: 'QuadraiLearn let me transform dense civics topics into digestible chapters and mock tests in a weekend. It freed up weeks that I spent reinforcing concepts instead of compiling notes.',
    avatar: 'https://i.pravatar.cc/150?img=1',
    rating: 5,
  },
  {
    key: 'rahul',
    name: 'Rahul K.',
    role: 'Engineering Enablement Lead · NovaTech Labs',
    quote: 'We roll out new internal tooling every quarter. The platform helps our SMEs codify best practices and produce launch-ready playbooks complete with skill checks for dev onboarding.',
    avatar: 'https://i.pravatar.cc/150?img=2',
    rating: 5,
  },
  {
    key: 'anjali',
    name: 'Anjali M.',
    role: 'Head of Learning Experience · Luma Academy',
    quote: 'Every cohort receives a tailored curriculum. AI keeps our content fresh and turns feedback into continuous chapter improvements without reinventing the wheel.',
    avatar: 'https://i.pravatar.cc/150?img=3',
    rating: 5,
  },
];

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <section className="hero-section">
      <div className="hero-gradient" aria-hidden="true" />
      <div className="hero-ambient" aria-hidden="true" />

      <div className="container hero-inner">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 70, damping: 18, delay: 0.05 }}
        >
          <div className="hero-badge">
            <span className="hero-badge-dot" />
            QuadraiLearn 2.0 is live
          </div>

          <Title level={1} className="hero-title">
            <span className="hero-title-text">Build immersive study books with AI-crafted clarity.</span>
          </Title>

          <Paragraph className="hero-subtitle">
            Give us a topic and we will architect an entire learning journey - chapters, visuals, practise sets, and mock
            exams - ready for your learners in minutes. Designed for subject experts, teachers, and ambitious self-learners.
          </Paragraph>

          <div className="hero-actions">
            <Button
              type="primary"
              size="large"
              className="hero-cta"
              icon={<ThunderboltOutlined />}
              onClick={() => navigate('/auth?redirect=/generator')}
            >
              Start Generating for Free
            </Button>
            
          </div>

          <div className="hero-social-proof">
            <Avatar.Group maxCount={4} size="large">
              <Avatar style={{ backgroundColor: '#f97316' }}>AL</Avatar>
              <Avatar style={{ backgroundColor: '#6366f1' }}>MK</Avatar>
              <Avatar style={{ backgroundColor: '#0ea5e9' }}>RD</Avatar>
              <Avatar style={{ backgroundColor: '#22c55e' }}>PT</Avatar>
            </Avatar.Group>
            <div className="hero-social-copy">
              <span className="hero-social-rating">Trusted by 1,500+ fast-growing teams</span>
              <span className="hero-social-sub">Educators report faster prep and higher learner completion.</span>
            </div>
          </div>

          <div className="hero-highlight-grid">
            {heroHighlights.map(({ key, icon: Icon, title, description }, index) => (
              <div
                key={key}
                className="hero-highlight-card"
                style={{ '--card-delay': `${0.32 + index * 0.12}s` }}
              >
                <div className="hero-highlight-icon">
                  <Icon />
                </div>
                <div>
                  <h4 className="hero-highlight-title">{title}</h4>
                  <p className="hero-highlight-description">{description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="hero-metrics">
            {heroMetrics.map(({ key, value, label }) => (
              <div key={key} className="hero-metric">
                <span className="hero-metric-value">{value}</span>
                <span className="hero-metric-label">{label}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="hero-visual"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 65, damping: 17, delay: 0.18 }}
        >
          <motion.div
            className="hero-orb hero-orb--one"
            animate={{ y: ['0%', '6%', '0%'], x: ['0%', '8%', '0%'] }}
            transition={{ duration: 18, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
          />
          <motion.div
            className="hero-orb hero-orb--two"
            animate={{ y: ['0%', '-8%', '0%'], x: ['0%', '-10%', '0%'] }}
            transition={{ duration: 20, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
          />

          <motion.div
            className="hero-visual-card hero-visual-card--primary"
            animate={{ y: ['0%', '4%', '0%'] }}
            transition={{ duration: 16, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
          >
            <div className="hero-visual-card-header">
              <BookOutlined />
              <span>Outline snapshot</span>
            </div>
            <div className="hero-visual-card-body">
              <div>
                <span className="hero-visual-metric-value">12</span>
                <span className="hero-visual-metric-label">Chapters</span>
              </div>
              <div>
                <span className="hero-visual-metric-value">38</span>
                <span className="hero-visual-metric-label">Practice sets</span>
              </div>
            </div>
            <ul className="hero-visual-list">
              <li>Lesson visuals auto-generated</li>
              <li>Glossary &amp; key concepts tagged</li>
            </ul>
          </motion.div>

          <motion.div
            className="hero-visual-card hero-visual-card--secondary"
            animate={{ y: ['0%', '-5%', '0%'] }}
            transition={{ duration: 15, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut', delay: 0.8 }}
          >
            <div className="hero-progress-header">
              <GlobalOutlined />
              <span>Mock test readiness</span>
              <span className="hero-progress-value">82%</span>
            </div>
            <div className="hero-progress-track">
              <motion.div
                className="hero-progress-fill"
                initial={{ width: 0 }}
                animate={{ width: '82%' }}
                transition={{ delay: 0.8, type: 'spring', stiffness: 90, damping: 20 }}
              />
            </div>
            <p className="hero-progress-caption">Question pools updated 2 mins ago</p>
          </motion.div>

          <motion.div
            className="hero-floating-chip"
            animate={{ y: ['0%', '-4%', '0%'] }}
            transition={{ duration: 12, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut', delay: 0.6 }}
          >
            <CheckCircleOutlined />
            <span>Auto-publish to your learner hub</span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

// **Design Change:** Apply a subtle background/gradient to this section to make it feel like a "ribbon"
const StatsSection = () => (
  <MotionSection className="stats-section section-padded" delay={0.1}>
    <div className="container">
      <div className="section-header">
        <span className="section-kicker">Impact snapshot</span>
        <Title level={2} className="section-title">Learning velocity that compounds</Title>
        <Paragraph className="section-subtitle">
          Every organisation using QuadraiLearn replaces manual authoring with structured, adaptive knowledge streams.
        </Paragraph>
      </div>
      <div className="stats-grid">
        {coreStats.map(({ key, end, decimals, suffix, label, description }) => (
          <div key={key} className="stat-card">
            <AnimatedStatValue end={end} decimals={decimals} suffix={suffix} />
            <h4 className="stat-card-label">{label}</h4>
            <p className="stat-card-description">{description}</p>
          </div>
        ))}
      </div>
    </div>
  </MotionSection>
);

// **Design Change:** Use the StyledCard with a hover effect and a distinctive step number style.
const HowItWorksSection = () => (
  <MotionSection className="workflow-section section-padded" delay={0.12}>
    <div className="container">
      <div className="section-header">
        <span className="section-kicker">Workflow</span>
        <Title level={2} className="section-title">From idea to launch in four guided moves</Title>
        <Paragraph className="section-subtitle">
          QuadraiLearn pairs human intent with AI assistance so your expertise stays central while the platform handles the heavy lift.
        </Paragraph>
      </div>
      <div className="workflow-grid">
        {workflowSteps.map(({ key, title, description }, index) => (
          <div key={key} className="workflow-card">
            <span className="workflow-step-index">{`0${index + 1}`}</span>
            <div className="workflow-card-body">
              <h4>{title}</h4>
              <p>{description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </MotionSection>
);

// **Design Change:** A new dedicated section for the mock test feature.
const MockTestSection = () => (
  <MotionSection className="experience-section section-padded" delay={0.14}>
    <div className="container experience-layout">
      <div className="experience-copy">
        <span className="section-kicker">Learning suite</span>
        <Title level={2} className="section-title">A studio built to launch and iterate knowledge products</Title>
        <Paragraph className="section-subtitle">
          Authoring, assessment, and distribution work together. Keep your experts focused on what to teach while QuadraiLearn operationalises the rest.
        </Paragraph>
        <ul className="experience-points">
          {experienceHighlights.map((item) => (
            <li key={item}>
              <CheckCircleOutlined />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="experience-visual">
        <div className="experience-card experience-card--primary">
          <div className="experience-card-header">
            <BookOutlined />
            <span>Outline snapshot</span>
          </div>
          <div className="experience-metrics">
            <div>
              <span className="experience-metric-value">12</span>
              <span className="experience-metric-label">Chapters</span>
            </div>
            <div>
              <span className="experience-metric-value">38</span>
              <span className="experience-metric-label">Practice sets</span>
            </div>
          </div>
          <ul className="experience-list">
            <li>Lesson visuals auto-generated</li>
            <li>Glossary &amp; key concepts tagged</li>
          </ul>
        </div>
        <div className="experience-card experience-card--secondary">
          <div className="experience-progress">
            <div className="experience-progress-header">
              <GlobalOutlined />
              <span>Mock test readiness</span>
              <span className="experience-progress-value">82%</span>
            </div>
            <div className="experience-progress-track">
              <div className="experience-progress-fill" style={{ width: '82%' }} />
            </div>
            <p className="experience-progress-caption">Question pools updated 2 mins ago</p>
          </div>
          <div className="experience-chip">
            <CheckCircleOutlined />
            <span>Auto-publish to your learner hub</span>
          </div>
        </div>
      </div>
    </div>
  </MotionSection>
);

// **Design Change:** Use a two-column grid inside the feature item for icon and text separation, making it feel cleaner and more professional.
// const FeaturesSection = () => (
//   <MotionSection className="capabilities-section section-padded" delay={0.16}>
//     <div className="container">
//       <div className="section-header">
//         <span className="section-kicker">Capabilities</span>
//         <Title level={2} className="section-title">Everything teams need to create, assess, and improve</Title>
//         <Paragraph className="section-subtitle">
//           Modular tools slot into your existing workflows. Start with book generation and expand into assessments, analytics, and distribution when you are ready.
//         </Paragraph>
//       </div>
//       <div className="capabilities-grid">
//         {capabilityCards.map(({ key, icon: Icon, title, description }) => (
//           <StyledCard key={key} className="capability-card" hoverEffect>
//             <div className="capability-icon">
//               <Icon />
//             </div>
//             <h4>{title}</h4>
//             <p>{description}</p>
//           </StyledCard>
//         ))}
//       </div>
//     </div>
//   </MotionSection>
// );


// **Design Change:** Use a background texture/pattern and a distinct shadow for the testimonial cards to simulate a physical element.
const TestimonialsSection = () => (
  <MotionSection className="testimonials-section section-padded" delay={0.18}>
    <div className="container">
      <div className="section-header">
        <span className="section-kicker">Customer stories</span>
        <Title level={2} className="section-title">Experts, educators, and enablement teams love the outcomes</Title>
        <Paragraph className="section-subtitle">
          From exam prep to enterprise enablement, QuadraiLearn helps teams deliver knowledge products that learners actually finish.
        </Paragraph>
      </div>
      <div className="testimonial-grid">
        {testimonialStories.map(({ key, name, role, quote, avatar, rating }) => (
          <StyledCard key={key} className="testimonial-card" hoverEffect>
            <div className="testimonial-card-header">
              <Avatar size={56} src={avatar} />
              <div>
                <h4>{name}</h4>
                <span>{role}</span>
              </div>
            </div>
            <Paragraph className="testimonial-quote">“{quote}”</Paragraph>
            <Rate disabled defaultValue={rating} className="testimonial-rating" />
          </StyledCard>
        ))}
      </div>
    </div>
  </MotionSection>
);

// **Design Change:** Make the collapse component highly stylized with bold headers and clean transitions.
const FAQSection = () => {
  const [activeKey, setActiveKey] = React.useState('1');

  return (
    <MotionSection className="faq-section section-padded" delay={0.2}>
      <div className="container faq-layout">
        <div className="faq-content">
          <Title level={2} className="section-title">Frequently Asked Questions</Title>
          <Collapse
            accordion
            bordered={false}
            activeKey={activeKey}
            onChange={setActiveKey}
            expandIcon={({ isActive }) => isActive ? <MinusOutlined /> : <PlusOutlined />}
            className="faq-collapse"
            items={[
              {
                key: '1',
                label: 'How many books can I generate?',
                children: <Paragraph>The number of books you can generate depends on your token balance. Each new book outline consumes one token. You can purchase more tokens or view your balance from your library dashboard.</Paragraph>,
              },
              {
                key: '2',
                label: 'Is the generated content accurate and reliable?',
                children: <Paragraph>Our advanced AI models are trained on vast, reliable data to provide accurate and relevant information. However, for highly critical or specialized fields, we always recommend cross-referencing information with other trusted sources.</Paragraph>,
              },
              {
                key: '3',
                label: 'Can I use QuadraiLearn for my business or team training?',
                children: <Paragraph>Absolutely! QuadraiLearn is a powerful tool for corporate training and knowledge management. We offer dedicated enterprise plans with team licenses and advanced customization. Please contact our sales team for more details.</Paragraph>,
              },
              {
                key: '4',
                label: 'What file formats can I download the books in?',
                children: <Paragraph>Currently, you can download your generated books and chapters in PDF format for easy reading and printing. We are working on adding ePub and other popular digital formats soon.</Paragraph>,
              },
            ]}
          />
        </div>
        <div className="faq-illustration">
          {/* This div will hold the background image based on the active key */}
          <div className={`illustration-bg illustration-for-key-${activeKey || 'none'}`}></div>
        </div>
      </div>
    </MotionSection>
  );
};

// **Design Change:** A clean, focused section for users to ask their own questions.
const AskQuestionSection = () => (
  <MotionSection className="ask-question-section section-padded" delay={0.22}>
    <div className="container ask-question-container">
      <div className="ask-question-grid">
        <div className="ask-question-content">
          <span className="section-kicker">Need a human?</span>
          <Title level={2} className="ask-question-title">Still have questions?</Title>
          <Paragraph className="ask-question-copy">
            Can’t find the answer you’re looking for? Our support specialists respond in under 24 hours with personalised guidance.
          </Paragraph>
          <div className="ask-question-actions">
            <Button
              type="primary"
              size="large"
              className="contact-support-btn"
              icon={<QuestionCircleOutlined />}
              onClick={() => console.log('Navigate to contact page')}
            >
              Talk to support
            </Button>
            <Button
              size="large"
              className="contact-secondary-btn"
              onClick={() => console.log('Open help docs')}
            >
              Browse help centre
            </Button>
          </div>
        </div>
        <div className="ask-question-card">
          <div className="ask-question-card-header">
            <Avatar src="https://i.pravatar.cc/120?img=68" size={56} />
            <div>
              <h4>Live concierge</h4>
              <span>Real people · Real answers</span>
            </div>
          </div>
          <ul className="ask-question-list">
            <li>
              <CheckCircleOutlined />
              <span>Average response time under 6 hours.</span>
            </li>
            <li>
              <CheckCircleOutlined />
              <span>Guided onboarding for teams of every size.</span>
            </li>
            <li>
              <CheckCircleOutlined />
              <span>Priority escalation for enterprise rollouts.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </MotionSection>
);

export default function HomePage() {
  return (
    <div className="home-page">
      <HeroSection />
      <StatsSection />
      <HowItWorksSection />
      <MockTestSection />
      <TestimonialsSection />
      <FAQSection />
      <AskQuestionSection />
    </div>
  );
}
