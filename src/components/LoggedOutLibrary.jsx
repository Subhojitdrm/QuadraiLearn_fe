import React, { useEffect, useRef } from 'react';
import { Button, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { animate, stagger } from '@motionone/dom';
import './LoggedOutLibrary.css';

const { Title, Paragraph, Text } = Typography;

const features = [
  {
    icon: <BookOpen />,
    title: 'Save Every AI Book',
    description: 'Keep every generated outline, chapter, and test prep asset in one place that syncs across devices.',
  },
  {
    icon: <ShieldCheck />,
    title: 'Pick Up Where You Left Off',
    description: 'We remember your progress, favourite chapters, and unfinished tests so you can resume instantly.',
  },
  {
    icon: <Sparkles />,
    title: 'Unlock Personalisation',
    description: 'Sign in to tailor learning goals, track streaks, and receive smarter recommendations powered by QuadraiLearn.',
  },
];

function LoggedOutLibrary() {
  const navigate = useNavigate();
  const booksToday = new Intl.NumberFormat('en-US').format(5421);
  const shellRef = useRef(null);
  const heroRef = useRef(null);
  const featureGridRef = useRef(null);

  useEffect(() => {
    const animations = [];

    if (shellRef.current) {
      animations.push(
        animate(
          shellRef.current,
          { opacity: [0, 1], transform: ['scale(0.97)', 'scale(1)'] },
          { duration: 0.7, easing: [0.25, 1, 0.5, 1] }
        )
      );
    }

    if (heroRef.current) {
      animations.push(
        animate(
          heroRef.current,
          { opacity: [0, 1], transform: ['translateY(30px)', 'translateY(0)'] },
          { delay: 0.2, duration: 0.6, easing: [0.25, 0.8, 0.5, 1] }
        )
      );
    }

    if (featureGridRef.current) {
      const cards = featureGridRef.current.querySelectorAll('.logged-out-feature-card');
      if (cards.length) {
        animations.push(
          animate(
            cards,
            { opacity: [0, 1], transform: ['translateY(24px)', 'translateY(0)'], scale: [0.96, 1] },
            { delay: stagger(0.12, { start: 0.3 }), duration: 0.55, easing: [0.22, 1, 0.36, 1] }
          )
        );
      }
    }

    return () => {
      animations.forEach((animation) => {
        if (Array.isArray(animation)) {
          animation.forEach((control) => control?.stop?.());
        } else {
          animation?.stop?.();
        }
      });
    };
  }, []);

  return (
    <section className="logged-out-shell" ref={shellRef}>
      <div className="logged-out-hero" ref={heroRef}>
        <span className="logged-out-pill">Your Personal Library</span>
        <Title level={2} className="logged-out-heading">
          Keep your AI-crafted books safe, synced, and ready.
        </Title>
        <Paragraph className="logged-out-description">
          Sign in to unlock the full QuadraiLearn experience—store every generated guide, sync progress, and build a learning archive that grows with you.
        </Paragraph>

        <div className="logged-out-actions">
          <Button
            type="primary"
            size="large"
            className="logged-out-primary"
            onClick={() => navigate('/auth')}
          >
            Sign in to Library
          </Button>
        </div>

        <div className="logged-out-metric-card">
          <span className="logged-out-metric-glow" aria-hidden="true" />
          <div className="logged-out-metric-icon-wrap">
            <Zap className="logged-out-metric-icon" />
          </div>
          <div className="logged-out-metric-content">
            <Text className="logged-out-metric-eyebrow">Today&apos;s momentum</Text>
            <Text className="logged-out-metric-value">{booksToday}</Text>
            <Text className="logged-out-metric-label">books saved by learners today</Text>
          </div>
        </div>
      </div>

      <div className="logged-out-feature-grid" ref={featureGridRef}>
        {features.map((feature) => (
          <div className="logged-out-feature-card" key={feature.title}>
            <div className="logged-out-feature-icon">{feature.icon}</div>
            <div className="logged-out-feature-content">
              <Text className="logged-out-feature-title">{feature.title}</Text>
              <Paragraph className="logged-out-feature-description">
                {feature.description}
              </Paragraph>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default LoggedOutLibrary;
