import React from 'react';
import { Typography, Steps } from 'antd';
import { BulbOutlined, ApartmentOutlined, SaveOutlined, RocketOutlined } from '@ant-design/icons';

const { Title, Paragraph } = Typography;

export default function OnboardingSteps() {
  return (
    <div style={{ padding: '48px 32px', textAlign: 'center' }}>
      <Title level={3} style={{ marginBottom: 8 }}>
        How to Create Your Study Book
      </Title>
      <Paragraph type="secondary" style={{ maxWidth: 500, margin: '0 auto 48px auto' }}>
        Follow these simple steps to transform any topic into a personalized, comprehensive learning guide.
      </Paragraph>
      <Steps direction="vertical" current={-1} style={{ maxWidth: 500, margin: '0 auto', textAlign: 'left' }}>
        <Steps.Step
          status="process"
          title={<Title level={5}>Define Your Topic</Title>}
          icon={<BulbOutlined />}
          description="Use the console on the left to enter your subject and choose the style, level, and language."
        />
        <Steps.Step
          status="process"
          title={<Title level={5}>Architect the Outline</Title>}
          icon={<ApartmentOutlined />}
          description='Click "Create the Chapters" to let our AI generate a detailed, chapter-by-chapter blueprint for your review.'
        />
        <Steps.Step
          status="process"
          title={<Title level={5}>Save Your Blueprint</Title>}
          icon={<SaveOutlined />}
          description='Review the outline. When you are ready, click "Start Creating Book" to save it to your library and unlock content generation.'
        />
        <Steps.Step
          status="process"
          title={<Title level={5}>Generate & Master</Title>}
          icon={<RocketOutlined />}
          description="From your library, open the book and generate content chapter-by-chapter. Download PDFs and take mock tests to master the material."
        />
      </Steps>
    </div>
  );
}