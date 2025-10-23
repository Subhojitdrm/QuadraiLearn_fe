import React from 'react';
import { Card, Typography, Divider, Form, Row, Col, Avatar, Upload, Button, Input } from 'antd';
import { EditOutlined, UploadOutlined, UserOutlined, AppstoreOutlined, KeyOutlined } from '@ant-design/icons';

export const EditProfilePage = ({ onMenuSelect }) => (
  <Card>
    <Typography.Title level={2} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
      <EditOutlined /> Edit Profile
    </Typography.Title>
    <div className="token-info-box">
      <span>You have <strong>30</strong> tokens remaining.</span>
      <Button type="primary" onClick={() => onMenuSelect('add-token')}>Add More Tokens</Button>
    </div>
    <Divider />
    <Form
      layout="vertical"
      className="edit-profile-form"
      initialValues={{
        fullName: "Subhojit",
        email: "subhojit@example.com",
        interest: "Technology, AI, History",
        studyNeeds: "Preparing for competitive exams and learning new AI models."
      }}>
      <Row gutter={24}>
        <Col span={24} md={8} style={{ textAlign: 'center' }}>
          <Form.Item label="Profile Picture">
            <Avatar size={120} icon={<UserOutlined />} />
            <Upload>
              <Button icon={<UploadOutlined />} style={{ marginTop: 12 }}>Change Photo</Button>
            </Upload>
          </Form.Item>
        </Col>
        <Col span={24} md={16}>
          <Form.Item label="Full Name" name="fullName">
            <Input size="large" />
          </Form.Item>
          <Form.Item label="Email Address" name="email">
            <Input size="large" disabled />
          </Form.Item>
          <Form.Item label="Interested Area" name="interest">
            <Input size="large" prefix={<AppstoreOutlined />} />
          </Form.Item>
          <Form.Item label="Study Needs" name="studyNeeds">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Col>
      </Row>
      <Divider>Change Password</Divider>
      <Row gutter={24}>
        <Col span={24} md={12}>
          <Form.Item label="New Password">
            <Input.Password size="large" placeholder="Enter new password" prefix={<KeyOutlined />} />
          </Form.Item>
        </Col>
        <Col span={24} md={12}>
          <Form.Item label="Confirm New Password">
            <Input.Password size="large" placeholder="Confirm new password" prefix={<KeyOutlined />} />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item><Button type="primary" size="large">Save Changes</Button></Form.Item>
    </Form>
  </Card>
);