import React, { useState } from 'react';
import { Card, Typography, Row, Col, Radio, Tag, Button, Modal, message } from 'antd';
import { PlusCircleOutlined } from '@ant-design/icons';
import { useUser } from './UserContext';
import './AddTokenPage.css';

export const AddTokenPage = () => {
  const { user, fetchAndUpdateTokenBalance, packs } = useUser();
  const [selectedPackId, setSelectedPackId] = useState('starter');
  const [isProcessing, setIsProcessing] = useState(false);

  const selectedPack = packs.find(p => p.id === selectedPackId);

  const handlePurchase = async () => {
    if (!selectedPack) {
      message.error('Please select a valid token pack.');
      return;
    }

    setIsProcessing(true);
    const token = localStorage.getItem('token');

    if (!token) {
      message.error('Authentication error. Please log in again.');
      setIsProcessing(false);
      return;
    }

    try {
      const response = await fetch('https://quadrailearn.quadravise.com/api/tokens/add.php', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: selectedPack.tokens,
          reason: `purchase_${selectedPack.id}_pack`,
          kind: 'purchase',
        }),
      });

      const result = await response.json();

      if (response.ok && result.ok) {
        await fetchAndUpdateTokenBalance(); // Sync with the latest balance from the server
        Modal.success({
          title: 'Purchase Successful!',
          content: `You have successfully purchased the ${selectedPack.name}. ${selectedPack.tokens} tokens have been added. Your new balance is ${result.balance}.`,
        });
      } else {
        throw new Error(result.message || 'Failed to process purchase.');
      }
    } catch (error) {
      message.error(`Purchase failed: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="add-token-card">
      <Typography.Title level={2} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <PlusCircleOutlined /> Add Tokens
      </Typography.Title>
      <Row gutter={[24, 24]}>
        <Col xs={24} md={14}>
          <Typography.Title level={4}>Select a Pack</Typography.Title>
          <div className="token-selection-container">
            <Radio.Group 
              value={selectedPackId} 
              onChange={(e) => setSelectedPackId(e.target.value)} 
              style={{ width: '100%' }}
            >
              {packs.map((pack) => (
                <div
                  key={pack.id}
                  className={`token-pack-option ${selectedPackId === pack.id ? 'selected' : ''}`}
                  onClick={() => setSelectedPackId(pack.id)}
                >
                  <Radio value={pack.id} />
                  <div className="token-pack-details">
                    <span className="token-pack-name">
                      {pack.name}
                      {pack.id === 'learner' && <Tag color="blue" style={{ marginLeft: 8 }}>Recommended</Tag>}
                    </span>
                    <span className="token-pack-info">{pack.tokens} Tokens</span>
                  </div>
                  <span className="token-pack-price">{pack.priceLabel}</span>
                </div>
              ))}
            </Radio.Group>
          </div>
        </Col>
        <Col xs={24} md={10}>
          <div className="order-summary-container">
            <Typography.Title level={4}>Order Summary</Typography.Title>
            {selectedPack ? (
              <>
                <div className="summary-item">
                  <span>Pack:</span>
                  <strong>{selectedPack.name}</strong>
                </div>
                <div className="summary-item">
                  <span>Tokens to be added:</span>
                  <strong>{selectedPack.tokens}</strong>
                </div>
                <div className="summary-item">
                  <span>Current Balance:</span>
                  <strong>{user?.tokens ?? 0} Tokens</strong>
                </div>
                <div className="summary-item total">
                  <span>Amount Payable:</span>
                  <strong>{selectedPack.priceLabel}</strong>
                </div>
                <Button 
                  type="primary" 
                  size="large" 
                  block 
                  onClick={handlePurchase} 
                  loading={isProcessing}
                >
                  {isProcessing ? 'Processing...' : `Pay ${selectedPack.priceLabel}`}
                </Button>
              </>
            ) : (
              <p>Please select a pack to continue.</p>
            )}
          </div>
        </Col>
      </Row>
    </Card>
  );
};