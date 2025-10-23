import React, { useState } from 'react';
import { Card, Typography, Row, Col, Radio, Tag, Tabs, Space, Select, Button, Modal } from 'antd';
import { PlusCircleOutlined, QrcodeOutlined, BankOutlined } from '@ant-design/icons';

export const AddTokenPage = () => {
  const [selectedPack, setSelectedPack] = useState('pro');
  const [isPaying, setIsPaying] = useState(false);

  const packs = {
    starter: { name: 'Starter Pack', tokens: 50, price: '₹499' },
    pro: { name: 'Pro Pack', tokens: 120, price: '₹999', recommended: true },
    power: { name: 'Power User', tokens: 300, price: '₹1999' },
  };

  const handlePayment = () => {
    setIsPaying(true);
    setTimeout(() => {
      setIsPaying(false);
      Modal.success({
        title: 'Payment Successful!',
        content: `You have successfully purchased the ${packs[selectedPack].name}. ${packs[selectedPack].tokens} tokens have been added to your account.`,
      });
    }, 2500); // Simulate payment processing
  };

  return (
    <Card>
      <Typography.Title level={2} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <PlusCircleOutlined /> Add Tokens
      </Typography.Title>
      <Row gutter={[16,16]}>
        <Col xs={24} md={12}>
          <div className="token-selection-container">
            {Object.entries(packs).map(([key, pack]) => (
              <div
                key={key}
                className={`token-pack-option ${selectedPack === key ? 'selected' : ''}`}
                onClick={() => setSelectedPack(key)}
              >
                <Radio checked={selectedPack === key} />
                <div className="token-pack-details">
                  <span className="token-pack-name">{pack.name} {pack.recommended && <Tag color="blue">Recommended</Tag>}</span>
                  <span className="token-pack-info">{pack.tokens} Tokens</span>
                </div>
                <span className="token-pack-price">{pack.price}</span>
              </div>
            ))}
          </div>
        </Col>
        <Col xs={24} md={12}>
          <div className="payment-details-container">
            <Typography.Title level={4}>Choose Payment Method</Typography.Title>
            <Tabs defaultActiveKey="upi">
              <Tabs.TabPane key="upi" tab={<Space><QrcodeOutlined /> UPI / QR Code</Space>}>
                <div className="payment-method-content">
                  <img src="https://www.investopedia.com/thmb/hJr0_y_S23wU4s3-j4w-hY_N8yA=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/qr-code-bc94057f452f4806977e75e7d478399a.png" alt="QR Code" className="qr-code-img" />
                  <p>Scan the QR code with your UPI app to complete the payment.</p>
                </div>
              </Tabs.TabPane>
              <Tabs.TabPane key="netbanking" tab={<Space><BankOutlined /> Net Banking</Space>}>
                <div className="payment-method-content">
                  <p>You will be redirected to your bank's portal to complete the payment.</p>
                  <Select placeholder="Select your bank" style={{ width: '100%' }}><Select.Option value="sbi">State Bank of India</Select.Option><Select.Option value="hdfc">HDFC Bank</Select.Option><Select.Option value="icici">ICICI Bank</Select.Option><Select.Option value="axis">Axis Bank</Select.Option></Select>
                </div>
              </Tabs.TabPane>
            </Tabs>
            <Button type="primary" size="large" block onClick={handlePayment} loading={isPaying}>{isPaying ? 'Processing...' : `Pay ${packs[selectedPack].price}`}</Button>
          </div>
        </Col>
      </Row>
    </Card>
  );
};
